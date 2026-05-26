import { getDatabase } from './schema';
import { notifyTransactionChanged } from './transactionEvents';

export type TransactionType = 'income' | 'expense';
export type TransactionSource = 'camera' | 'quick_action' | 'manual' | 'sync';

export interface LocalTransaction {
  id: string;
  server_id: number | null;
  category_id: string | null;
  type: TransactionType;
  amount: number;
  currency: string;
  note: string | null;
  source: TransactionSource;
  detected_confidence: number | null;
  occurred_at: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  sync_status: 'pending' | 'synced' | 'failed' | 'conflict';
  sync_version: number;
  last_sync_error: string | null;
}

export interface LocalTransactionWithCategory extends LocalTransaction {
  category_name: string | null;
  category_icon: string | null;
  category_color: string | null;
}

export interface RemoteTransaction {
  id: number;
  category_id: number | null;
  client_id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  note: string | null;
  source: TransactionSource;
  detected_confidence: number | null;
  occurred_at: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateTransactionInput {
  type: TransactionType;
  amount: number;
  categoryId?: string | null;
  note?: string | null;
  source?: TransactionSource;
  detectedConfidence?: number | null;
  occurredAt?: Date;
}

export interface UpdateTransactionInput {
  type: TransactionType;
  amount: number;
  categoryId?: string | null;
  note?: string | null;
  occurredAt: Date;
}

export async function createTransaction(input: CreateTransactionInput) {
  const db = await getDatabase();
  const now = new Date().toISOString();
  const id = createId();

  await db.runAsync(
    `INSERT INTO transactions (
      id,
      server_id,
      category_id,
      type,
      amount,
      currency,
      note,
      source,
      detected_confidence,
      occurred_at,
      created_at,
      updated_at,
      deleted_at,
      sync_status,
      sync_version,
      last_sync_error
    ) VALUES (?, NULL, ?, ?, ?, 'VND', ?, ?, ?, ?, ?, ?, NULL, 'pending', 1, NULL)`,
    [
      id,
      input.categoryId ?? null,
      input.type,
      input.amount,
      input.note ?? null,
      input.source ?? 'manual',
      input.detectedConfidence ?? null,
      (input.occurredAt ?? new Date()).toISOString(),
      now,
      now,
    ],
  );

  notifyTransactionChanged();

  return getTransaction(id);
}

export async function getTransaction(id: string) {
  const db = await getDatabase();

  return db.getFirstAsync<LocalTransaction>(
    'SELECT * FROM transactions WHERE id = ? LIMIT 1',
    [id],
  );
}

export async function listRecentTransactions(limit = 20) {
  const db = await getDatabase();

  return db.getAllAsync<LocalTransaction>(
    `SELECT * FROM transactions
     WHERE deleted_at IS NULL
     ORDER BY occurred_at DESC
     LIMIT ?`,
    [limit],
  );
}

export async function listTransactions(limit = 100) {
  const db = await getDatabase();

  return db.getAllAsync<LocalTransactionWithCategory>(
    `SELECT
       transactions.*,
       categories.name as category_name,
       categories.icon as category_icon,
       categories.color as category_color
     FROM transactions
     LEFT JOIN categories ON categories.id = transactions.category_id
     WHERE transactions.deleted_at IS NULL
     ORDER BY transactions.occurred_at DESC
     LIMIT ?`,
    [limit],
  );
}

export async function listPendingTransactions() {
  const db = await getDatabase();

  return db.getAllAsync<LocalTransaction>(
    `SELECT * FROM transactions
     WHERE sync_status IN ('pending', 'failed')
     ORDER BY updated_at ASC`,
  );
}

export async function markTransactionSynced(id: string, serverId: number, updatedAt: string) {
  const db = await getDatabase();

  await db.runAsync(
    `UPDATE transactions
     SET server_id = ?,
         sync_status = 'synced',
         updated_at = ?,
         last_sync_error = NULL
     WHERE id = ?`,
    [serverId, updatedAt, id],
  );

  notifyTransactionChanged();
}

export async function markTransactionSyncFailed(id: string, message: string) {
  const db = await getDatabase();

  await db.runAsync(
    `UPDATE transactions
     SET sync_status = 'failed',
         last_sync_error = ?
     WHERE id = ?`,
    [message, id],
  );

  notifyTransactionChanged();
}

export async function updateTransaction(id: string, input: UpdateTransactionInput) {
  const db = await getDatabase();
  const now = new Date().toISOString();

  await db.runAsync(
    `UPDATE transactions
     SET category_id = ?,
         type = ?,
         amount = ?,
         note = ?,
         occurred_at = ?,
         updated_at = ?,
         sync_status = 'pending',
         sync_version = sync_version + 1,
         last_sync_error = NULL
     WHERE id = ?`,
    [
      input.categoryId ?? null,
      input.type,
      input.amount,
      input.note ?? null,
      input.occurredAt.toISOString(),
      now,
      id,
    ],
  );

  notifyTransactionChanged();
}

export async function deleteTransaction(id: string) {
  const db = await getDatabase();
  const now = new Date().toISOString();

  await db.runAsync(
    `UPDATE transactions
     SET deleted_at = ?,
         updated_at = ?,
         sync_status = 'pending',
         sync_version = sync_version + 1,
         last_sync_error = NULL
     WHERE id = ?`,
    [now, now, id],
  );

  notifyTransactionChanged();
}

export async function upsertRemoteTransaction(
  transaction: RemoteTransaction,
  categoryClientId: string | null = null,
) {
  const db = await getDatabase();

  await db.runAsync(
    `INSERT INTO transactions (
      id,
      server_id,
      category_id,
      type,
      amount,
      currency,
      note,
      source,
      detected_confidence,
      occurred_at,
      created_at,
      updated_at,
      deleted_at,
      sync_status,
      sync_version,
      last_sync_error
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', 1, NULL)
     ON CONFLICT(id) DO UPDATE SET
       server_id = excluded.server_id,
       category_id = excluded.category_id,
       type = excluded.type,
       amount = excluded.amount,
       currency = excluded.currency,
       note = excluded.note,
       source = excluded.source,
       detected_confidence = excluded.detected_confidence,
       occurred_at = excluded.occurred_at,
       updated_at = excluded.updated_at,
       deleted_at = CASE
         WHEN transactions.sync_status = 'pending' THEN transactions.deleted_at
         ELSE excluded.deleted_at
       END,
       sync_status = CASE
         WHEN transactions.sync_status = 'pending' THEN transactions.sync_status
         ELSE 'synced'
       END,
       last_sync_error = NULL`,
    [
      transaction.client_id,
      transaction.id,
      categoryClientId,
      transaction.type,
      transaction.amount,
      transaction.currency,
      transaction.note,
      transaction.source,
      transaction.detected_confidence,
      transaction.occurred_at,
      transaction.created_at,
      transaction.updated_at,
      transaction.deleted_at,
    ],
  );

  notifyTransactionChanged();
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
