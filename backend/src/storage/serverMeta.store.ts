import { createJsonStore } from './jsonStore';

interface ServerMetaState {
  orders: Record<string, number>;
}

const defaultState = (): ServerMetaState => ({ orders: {} });

const store = createJsonStore<ServerMetaState>('server-meta.json', defaultState, (parsed) => ({
  orders: parsed.orders ?? {},
}));

export async function getServerOrders(): Promise<Record<string, number>> {
  return (await store.read()).orders;
}

export async function setServerOrder(id: number, order: number): Promise<void> {
  await store.update((state) => ({
    orders: { ...state.orders, [String(id)]: order },
  }));
}

export async function setServerOrders(orders: Array<{ id: number; order: number }>): Promise<void> {
  await store.update((state) => {
    const nextOrders = { ...state.orders };
    orders.forEach((item) => {
      nextOrders[String(item.id)] = item.order;
    });
    return { orders: nextOrders };
  });
}

export async function removeServerOrder(id: number): Promise<void> {
  await store.update((state) => {
    const nextOrders = { ...state.orders };
    delete nextOrders[String(id)];
    return { orders: nextOrders };
  });
}
