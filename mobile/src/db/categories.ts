import { getDatabase } from './schema';
import { notifyTransactionChanged } from './transactionEvents';

export interface RemoteCategory {
  id: number;
  client_id: string;
  type: 'income' | 'expense' | null;
  name: string;
  icon: string | null;
  color: string | null;
  sort_order: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface LocalCategory {
  id: string;
  server_id: number | null;
  type: 'income' | 'expense' | null;
  name: string;
  icon: string | null;
  color: string | null;
  sort_order: number;
}

export async function listCategories() {
  const db = await getDatabase();

  return db.getAllAsync<LocalCategory>(
    `SELECT id, server_id, type, name, icon, color, sort_order
     FROM categories
     WHERE deleted_at IS NULL
     ORDER BY sort_order ASC, name ASC`,
  );
}

export async function upsertRemoteCategory(category: RemoteCategory) {
  const db = await getDatabase();

  await db.runAsync(
    `INSERT INTO categories (
      id,
      server_id,
      type,
      name,
      icon,
      color,
      sort_order,
      created_at,
      updated_at,
      deleted_at,
      sync_status,
      last_sync_error
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', NULL)
     ON CONFLICT(id) DO UPDATE SET
       server_id = excluded.server_id,
       type = excluded.type,
       name = excluded.name,
       icon = excluded.icon,
       color = excluded.color,
       sort_order = excluded.sort_order,
       updated_at = excluded.updated_at,
       deleted_at = excluded.deleted_at,
       sync_status = 'synced',
       last_sync_error = NULL`,
    [
      category.client_id,
      category.id,
      category.type,
      category.name,
      category.icon,
      category.color,
      category.sort_order ?? 0,
      category.created_at,
      category.updated_at,
      category.deleted_at,
    ],
  );

  notifyTransactionChanged();
}
