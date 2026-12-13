import { createJsonStore } from './jsonStore';

type JsonObject = Record<string, unknown>;

export interface TicketRecord extends JsonObject {
  id: string;
  status: string;
  tags?: string[];
  replies?: JsonObject[];
  updatedAt?: string;
}

export interface TicketTemplateRecord extends JsonObject {
  id: string;
  updatedAt?: string;
}

interface TicketStoreState {
  tickets: TicketRecord[];
  templates: TicketTemplateRecord[];
}

const defaultState = (): TicketStoreState => ({ tickets: [], templates: [] });

const store = createJsonStore<TicketStoreState>('admin-tickets.json', defaultState, (parsed) => ({
  tickets: Array.isArray(parsed.tickets) ? (parsed.tickets as TicketRecord[]) : [],
  templates: Array.isArray(parsed.templates) ? (parsed.templates as TicketTemplateRecord[]) : [],
}));

export async function listTickets(): Promise<TicketRecord[]> {
  return (await store.read()).tickets;
}

export async function saveTickets(tickets: TicketRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, tickets }));
}

export async function listTicketTemplates(): Promise<TicketTemplateRecord[]> {
  return (await store.read()).templates;
}

export async function saveTicketTemplates(templates: TicketTemplateRecord[]): Promise<void> {
  await store.update((state) => ({ ...state, templates }));
}
