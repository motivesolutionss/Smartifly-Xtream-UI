import { createJsonStore } from './jsonStore';

export type LedgerEntryType =
  | 'SUBSCRIPTION_CREATED'
  | 'SUBSCRIPTION_RENEWED'
  | 'SUBSCRIPTION_CANCELED'
  | 'PLAN_CHANGED'
  | 'REFUND'
  | 'ADJUSTMENT';

export interface LedgerEntry {
  id: string;
  type: LedgerEntryType;
  userId?: number | null;
  licenseId?: number | null;
  amount: number;
  currency: string;
  status: 'POSTED' | 'VOID';
  note?: string | null;
  meta?: Record<string, unknown> | null;
  createdAt: string;
}

interface LedgerState {
  entries: LedgerEntry[];
}

const defaultState = (): LedgerState => ({ entries: [] });
const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const store = createJsonStore<LedgerState>('finance-ledger.json', defaultState, (parsed) => ({
  entries: Array.isArray(parsed.entries) ? parsed.entries : [],
}));

export async function listLedgerEntries(): Promise<LedgerEntry[]> {
  const state = await store.read();
  return [...state.entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function appendLedgerEntry(input: Omit<LedgerEntry, 'id' | 'createdAt'>): Promise<LedgerEntry> {
  const entry: LedgerEntry = {
    id: makeId(),
    createdAt: new Date().toISOString(),
    ...input,
  };
  await store.update((state) => ({
    entries: [entry, ...state.entries],
  }));
  return entry;
}
