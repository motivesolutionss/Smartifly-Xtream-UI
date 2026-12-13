import { createJsonStore } from './jsonStore';

type JsonObject = Record<string, unknown>;

export interface PackageRecord extends JsonObject {
  id: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FeatureTemplateRecord extends JsonObject {
  id: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AnnouncementRecord extends JsonObject {
  id: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface HeroBannerRecord extends JsonObject {
  id: string;
  isActive?: boolean;
  order?: number;
  createdAt?: string;
  updatedAt?: string;
}

interface ContentStoreState {
  packages: PackageRecord[];
  featureTemplates: FeatureTemplateRecord[];
  announcements: AnnouncementRecord[];
  heroBanners: HeroBannerRecord[];
}

const defaultState = (): ContentStoreState => ({
  packages: [],
  featureTemplates: [],
  announcements: [],
  heroBanners: [],
});

const store = createJsonStore<ContentStoreState>('admin-content.json', defaultState, (parsed) => ({
  packages: Array.isArray(parsed.packages) ? (parsed.packages as PackageRecord[]) : [],
  featureTemplates: Array.isArray(parsed.featureTemplates)
    ? (parsed.featureTemplates as FeatureTemplateRecord[])
    : [],
  announcements: Array.isArray(parsed.announcements)
    ? (parsed.announcements as AnnouncementRecord[])
    : [],
  heroBanners: Array.isArray(parsed.heroBanners)
    ? (parsed.heroBanners as HeroBannerRecord[])
    : [],
}));

export async function listPackages(): Promise<PackageRecord[]> {
  return (await store.read()).packages;
}

export async function savePackages(packages: PackageRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, packages }));
}

export async function listFeatureTemplates(): Promise<FeatureTemplateRecord[]> {
  return (await store.read()).featureTemplates;
}

export async function saveFeatureTemplates(templates: FeatureTemplateRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, featureTemplates: templates }));
}

export async function listAnnouncements(): Promise<AnnouncementRecord[]> {
  return (await store.read()).announcements;
}

export async function saveAnnouncements(announcements: AnnouncementRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, announcements }));
}

export async function listHeroBanners(): Promise<HeroBannerRecord[]> {
  return (await store.read()).heroBanners;
}

export async function saveHeroBanners(heroBanners: HeroBannerRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, heroBanners }));
}
