import type * as SQLiteTypes from 'expo-sqlite';

let database: SQLiteTypes.SQLiteDatabase | null = null;
let sqliteModule: typeof SQLiteTypes | null = null;

export async function getDatabase() {
  const SQLite = loadSQLite();

  if (!database) {
    database = await SQLite.openDatabaseAsync('expense_management.db');
    await migrate(database);
  }

  return database;
}

function loadSQLite() {
  if (sqliteModule) {
    return sqliteModule;
  }

  try {
    // Load lazily so an old dev client without ExpoSQLite does not crash app startup.
    sqliteModule = require('expo-sqlite') as typeof SQLiteTypes;
    return sqliteModule;
  } catch (error) {
    throw new Error(
      'ExpoSQLite native module is missing. Rebuild the Expo dev client after installing expo-sqlite.',
      { cause: error },
    );
  }
}

async function migrate(db: SQLiteTypes.SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      server_id INTEGER,
      type TEXT CHECK(type IN ('income', 'expense')),
      name TEXT NOT NULL,
      icon TEXT,
      color TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT NOT NULL DEFAULT 'pending',
      last_sync_error TEXT
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      server_id INTEGER,
      category_id TEXT,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      amount INTEGER NOT NULL CHECK(amount > 0),
      currency TEXT NOT NULL DEFAULT 'VND',
      note TEXT,
      source TEXT NOT NULL DEFAULT 'manual',
      detected_confidence REAL,
      occurred_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT NOT NULL DEFAULT 'pending',
      sync_version INTEGER NOT NULL DEFAULT 1,
      last_sync_error TEXT,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE INDEX IF NOT EXISTS transactions_sync_status_index
      ON transactions(sync_status, updated_at);

    CREATE INDEX IF NOT EXISTS transactions_occurred_at_index
      ON transactions(occurred_at);

    CREATE TABLE IF NOT EXISTS sync_state (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT,
      updated_at TEXT NOT NULL
    );
  `);
}
