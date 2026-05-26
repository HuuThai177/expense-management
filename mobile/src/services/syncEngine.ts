import { upsertRemoteCategory, type RemoteCategory } from '../db/categories';
import { getSyncState, setSyncState } from '../db/syncState';
import {
  listPendingTransactions,
  markTransactionSyncFailed,
  markTransactionSynced,
  upsertRemoteTransaction,
  type LocalTransaction,
  type RemoteTransaction,
} from '../db/transactions';
import { apiRequest } from './api';

interface PushResponse {
  data: {
    categories: Array<SyncMap>;
    transactions: Array<SyncMap>;
  };
  next_cursor: string;
}

interface PullResponse {
  data: {
    categories: RemoteCategory[];
    transactions: Array<RemoteTransaction & { category_client_id?: string | null }>;
  };
  next_cursor: string;
}

interface SyncMap {
  client_id: string;
  server_id: number;
  updated_at: string;
  deleted_at: string | null;
}

export interface SyncResult {
  pushed: number;
  pulledCategories: number;
  pulledTransactions: number;
}

let currentSync: Promise<SyncResult> | null = null;

export async function syncNow() {
  if (currentSync) {
    return currentSync;
  }

  currentSync = runSync().finally(() => {
    currentSync = null;
  });

  return currentSync;
}

export async function pushLocalChanges() {
  const pending = await listPendingTransactions();

  if (pending.length === 0) {
    return { pushed: 0 };
  }

  try {
    const response = await apiRequest<PushResponse>('/sync/push', {
      method: 'POST',
      body: JSON.stringify({
        batch_uuid: createId(),
        transactions: pending.map(toPushPayload),
      }),
    });

    for (const synced of response.data.transactions) {
      await markTransactionSynced(synced.client_id, synced.server_id, synced.updated_at);
    }

    await setSyncState('transactions_cursor', response.next_cursor);

    return { pushed: response.data.transactions.length };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown sync error';

    for (const transaction of pending) {
      await markTransactionSyncFailed(transaction.id, message);
    }

    throw error;
  }
}

export async function pullRemoteChanges() {
  const cursor = await getSyncState('transactions_cursor');
  const query = cursor ? `?since=${encodeURIComponent(cursor)}` : '';
  const response = await apiRequest<PullResponse>(`/sync/pull${query}`);
  const categoryIdMap = new Map<number, string>();

  for (const category of response.data.categories) {
    categoryIdMap.set(category.id, category.client_id);
    await upsertRemoteCategory(category);
  }

  for (const transaction of response.data.transactions) {
    const categoryClientId = transaction.category_client_id
      ?? (transaction.category_id ? categoryIdMap.get(transaction.category_id) ?? null : null);

    await upsertRemoteTransaction(transaction, categoryClientId);
  }

  await setSyncState('transactions_cursor', response.next_cursor);

  return {
    pulledCategories: response.data.categories.length,
    pulledTransactions: response.data.transactions.length,
  };
}

async function runSync(): Promise<SyncResult> {
  const pushed = await pushLocalChanges();
  const pulled = await pullRemoteChanges();

  return {
    pushed: pushed.pushed,
    pulledCategories: pulled.pulledCategories,
    pulledTransactions: pulled.pulledTransactions,
  };
}

function toPushPayload(transaction: LocalTransaction) {
  return {
    client_id: transaction.id,
    category_client_id: transaction.category_id,
    type: transaction.type,
    amount: transaction.amount,
    currency: transaction.currency,
    note: transaction.note,
    source: transaction.source,
    detected_confidence: transaction.detected_confidence,
    occurred_at: transaction.occurred_at,
    deleted_at: transaction.deleted_at,
    client_created_at: transaction.created_at,
    client_updated_at: transaction.updated_at,
  };
}

function createId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;

    return value.toString(16);
  });
}
