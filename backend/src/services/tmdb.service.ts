import axios from 'axios';

import { prisma } from '../config/prisma';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_API_KEY = process.env.TMDB_API_KEY || '';
const TMDB_TIMEOUT_MS = 5_000;
const NEGATIVE_CACHE_TTL_MS = 5 * 60_000;

interface TmdbReleaseItem {
    iso_3166_1?: string;
    release_dates?: Array<{ certification?: string }>;
}

interface TmdbContentRatingItem {
    iso_3166_1?: string;
    rating?: string;
}

interface TmdbVideoItem {
    type?: string;
    site?: string;
    key?: string;
}

interface TmdbCastItem {
    name?: string;
    character?: string;
}

interface TmdbGenreItem {
    name?: string;
}

interface TmdbDetailsPayload {
    id: number;
    title?: string;
    name?: string;
    overview?: string;
    poster_path?: string | null;
    backdrop_path?: string | null;
    vote_average?: number;
    release_date?: string;
    first_air_date?: string;
    genres?: TmdbGenreItem[];
    release_dates?: { results?: TmdbReleaseItem[] };
    content_ratings?: { results?: TmdbContentRatingItem[] };
    videos?: { results?: TmdbVideoItem[] };
    credits?: { cast?: TmdbCastItem[] };
}

const inFlightEnrichments = new Map<string, Promise<unknown>>();
const negativeCache = new Map<string, number>();

export class TmdbService {
    /**
     * Enriches movie metadata by searching TMDB and caching the result
     */
    static async enrichContent(contentId: string, title: string, type: 'movie' | 'series') {
        const now = Date.now();
        const negUntil = negativeCache.get(contentId);
        if (negUntil && negUntil > now) return null;

        const existingFlight = inFlightEnrichments.get(contentId);
        if (existingFlight) return existingFlight;

        const work = (async () => {
            try {
                // 1. Check Cache
                const cached = await prisma.tmdbMetadata.findUnique({
                    where: { contentId }
                });
                if (cached) return cached;

                if (!TMDB_API_KEY || TMDB_API_KEY === 'PLACEHOLDER_KEY') {
                    return null;
                }

                // 2. Search TMDB
                const searchType = type === 'movie' ? 'movie' : 'tv';
                const searchResponse = await axios.get<{ results?: Array<{ id: number }> }>(
                    `${TMDB_BASE_URL}/search/${searchType}`,
                    {
                        timeout: TMDB_TIMEOUT_MS,
                        params: {
                            api_key: TMDB_API_KEY,
                            query: title,
                            include_adult: true
                        }
                    }
                );

                const tmdbResult = searchResponse.data?.results?.[0];
                if (!tmdbResult) {
                    if (negativeCache.size > 1_000) negativeCache.clear();
                    negativeCache.set(contentId, Date.now() + NEGATIVE_CACHE_TTL_MS);
                    return null;
                }

                // 3. Get Full Details (for age rating / content ratings)
                const detailsResponse = await axios.get<TmdbDetailsPayload>(
                    `${TMDB_BASE_URL}/${searchType}/${tmdbResult.id}`,
                    {
                        timeout: TMDB_TIMEOUT_MS,
                        params: {
                            api_key: TMDB_API_KEY,
                            append_to_response: 'release_dates,content_ratings,credits,videos'
                        }
                    }
                );

                const details = detailsResponse.data;

                // 4. Extract Age Rating (Certification)
                let ageRating = 'NR';
                if (type === 'movie') {
                    const releases = details.release_dates?.results ?? [];
                    const usRelease = releases.find((r) => r.iso_3166_1 === 'US') || releases[0];
                    ageRating = usRelease?.release_dates?.[0]?.certification || 'NR';
                } else {
                    const ratings = details.content_ratings?.results ?? [];
                    const usRating = ratings.find((r) => r.iso_3166_1 === 'US') || ratings[0];
                    ageRating = usRating?.rating || 'NR';
                }

                // 4.1 Extract Trailer (YouTube)
                const videoResults = details.videos?.results ?? [];
                const trailer = videoResults.find((v) => v.type === 'Trailer' && v.site === 'YouTube') || videoResults[0];
                const trailerUrl = trailer?.key ? `https://www.youtube.com/watch?v=${trailer.key}` : null;

                // 5. Store in Cache (upsert avoids unique constraint race)
                return await prisma.tmdbMetadata.upsert({
                    where: { contentId },
                    update: {},
                    create: {
                        contentId,
                        tmdbId: details.id,
                        title: details.title || details.name || title,
                        overview: details.overview,
                        posterPath: details.poster_path ? `https://image.tmdb.org/t/p/w500${details.poster_path}` : null,
                        backdropPath: details.backdrop_path ? `https://image.tmdb.org/t/p/original${details.backdrop_path}` : null,
                        trailerUrl,
                        rating: details.vote_average,
                        ageRating,
                        releaseDate: details.release_date || details.first_air_date,
                        genres: details.genres?.map((g) => g.name).filter(Boolean).join(', '),
                        cast: JSON.stringify(
                            details.credits?.cast?.slice(0, 5).map((c) => ({ name: c.name, character: c.character }))
                        )
                    }
                });
            } catch (error) {
                console.error(`[TMDB] Enrichment error for ${title}:`, error);
                return null;
            } finally {
                inFlightEnrichments.delete(contentId);
            }
        })();

        inFlightEnrichments.set(contentId, work);
        return work;
    }
}
