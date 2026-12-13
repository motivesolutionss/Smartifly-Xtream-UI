import { NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { fetchWithRetry } from '@/lib/retry';

const LIVE_CACHE_TTL_MS = 60 * 60 * 1000;
const FALLBACK_CACHE_TTL_MS = 5 * 60 * 1000;

let cachedRates: { rates: Record<string, number>; expiresAt: number; isFallback: boolean } | null = null;
let inFlightRates: Promise<Record<string, number>> | null = null;

const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.91,
  GBP: 0.79,
  PKR: 278.5,
  INR: 83.2,
  AED: 3.67,
  CAD: 1.34,
  AUD: 1.49,
  CNY: 7.12,
  JPY: 151.4,
  TRY: 32.1,
  SAR: 3.75,
};

async function fetchUpstreamRates(): Promise<Record<string, number>> {
  const response = await fetchWithRetry(
    'https://api.exchangerate-api.com/v4/latest/USD',
    {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      next: { revalidate: 3600 },
    } as RequestInit,
    {
      maxRetries: 2,
      timeout: 8000,
      retryableStatuses: [408, 429, 500, 502, 503, 504],
    }
  );
  const data = await response.json();
  return { USD: 1, ...data.rates };
}

/**
 * GET /api/exchange-rates
 * Returns cached USD-base exchange rates without hammering upstream on every page view.
 */
export async function GET() {
  const now = Date.now();
  if (cachedRates && cachedRates.expiresAt > now) {
    return NextResponse.json(
      { rates: cachedRates.rates },
      {
        headers: {
          'Cache-Control': cachedRates.isFallback
            ? 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600'
            : 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    );
  }

  try {
    if (!inFlightRates) {
      inFlightRates = fetchUpstreamRates().finally(() => {
        inFlightRates = null;
      });
    }
    const rates = await inFlightRates;
    cachedRates = { rates, expiresAt: Date.now() + LIVE_CACHE_TTL_MS, isFallback: false };
    logger.log('Exchange rates fetched successfully');

    return NextResponse.json(
      { rates },
      {
        headers: {
          'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    );
  } catch (error) {
    logger.error('Error fetching exchange rates in API route:', error);
    cachedRates = { rates: FALLBACK_RATES, expiresAt: Date.now() + FALLBACK_CACHE_TTL_MS, isFallback: true };

    return NextResponse.json(
      { rates: FALLBACK_RATES },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600',
        },
      }
    );
  }
}
