import { createJsonStore } from './jsonStore';

type JsonObject = Record<string, unknown>;

export interface AppSettingsRecord extends JsonObject {
  id: string;
  updatedAt: string;
}

export interface FeatureFlagRecord extends JsonObject {
  id: string;
  updatedAt?: string;
}

export interface MaintenanceWindowRecord extends JsonObject {
  id: string;
  updatedAt?: string;
}

export interface BackupRecord extends JsonObject {
  id: string;
}

export interface NotificationRecord extends JsonObject {
  id: string;
}

interface OpsStoreState {
  settings: AppSettingsRecord;
  featureFlags: FeatureFlagRecord[];
  maintenanceWindows: MaintenanceWindowRecord[];
  backups: BackupRecord[];
  notificationHistory: NotificationRecord[];
  notificationTemplates: NotificationRecord[];
  notificationSegments: NotificationRecord[];
  notificationABTests: NotificationRecord[];
}

const nowIso = () => new Date().toISOString();

const defaultState = (): OpsStoreState => ({
  settings: {
    id: 'default',
    maintenanceMode: false,
    maintenanceMsg: null,
    latestVersion: '1.0.0',
    minVersion: '1.0.0',
    updateUrl: null,
    forceUpdate: false,
    contactEmail: null,
    contactPhone: null,
    aboutText: null,
    termsUrl: null,
    privacyUrl: null,
    bankName: null,
    accountTitle: null,
    accountNumber: null,
    iban: null,
    paymentInstructions: null,
    updatedAt: nowIso(),
  },
  featureFlags: [],
  maintenanceWindows: [],
  backups: [],
  notificationHistory: [],
  notificationTemplates: [],
  notificationSegments: [],
  notificationABTests: [],
});

const store = createJsonStore<OpsStoreState>('admin-ops.json', defaultState, (parsed) => ({
  settings: (parsed.settings as AppSettingsRecord) ?? defaultState().settings,
  featureFlags: Array.isArray(parsed.featureFlags) ? (parsed.featureFlags as FeatureFlagRecord[]) : [],
  maintenanceWindows: Array.isArray(parsed.maintenanceWindows) ? (parsed.maintenanceWindows as MaintenanceWindowRecord[]) : [],
  backups: Array.isArray(parsed.backups) ? (parsed.backups as BackupRecord[]) : [],
  notificationHistory: Array.isArray(parsed.notificationHistory) ? (parsed.notificationHistory as NotificationRecord[]) : [],
  notificationTemplates: Array.isArray(parsed.notificationTemplates) ? (parsed.notificationTemplates as NotificationRecord[]) : [],
  notificationSegments: Array.isArray(parsed.notificationSegments) ? (parsed.notificationSegments as NotificationRecord[]) : [],
  notificationABTests: Array.isArray(parsed.notificationABTests) ? (parsed.notificationABTests as NotificationRecord[]) : [],
}));

export async function getOpsState(): Promise<OpsStoreState> {
  return store.read();
}

export async function patchSettings(data: Partial<AppSettingsRecord>): Promise<AppSettingsRecord> {
  const next = await store.update((state) => ({
    ...state,
    settings: { ...state.settings, ...data, updatedAt: nowIso() },
  }));
  return next.settings;
}

export async function replaceFeatureFlags(items: FeatureFlagRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, featureFlags: items }));
}

export async function replaceMaintenanceWindows(items: MaintenanceWindowRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, maintenanceWindows: items }));
}

export async function replaceBackups(items: BackupRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, backups: items }));
}

export async function replaceNotificationHistory(items: NotificationRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, notificationHistory: items }));
}

export async function replaceNotificationTemplates(items: NotificationRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, notificationTemplates: items }));
}

export async function replaceNotificationSegments(items: NotificationRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, notificationSegments: items }));
}

export async function replaceNotificationABTests(items: NotificationRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, notificationABTests: items }));
}
