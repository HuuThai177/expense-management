import { getDatabase } from './schema';

export interface DailyTrendPoint {
  date: string;
  label: string;
  income: number;
  expense: number;
}

export interface CategoryBreakdownItem {
  name: string;
  icon: string;
  color: string;
  amount: number;
}

export interface RecentReportTransaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  note: string | null;
  source: string;
  syncStatus: string;
  occurredAt: string;
  categoryName: string | null;
}

export interface FinancialReport {
  source: 'sqlite' | 'api';
  generatedAt: string;
  totals: {
    income: number;
    expense: number;
    balance: number;
    monthIncome: number;
    monthExpense: number;
    monthBalance: number;
  };
  dailyTrend: DailyTrendPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  recentTransactions: RecentReportTransaction[];
}

interface SumRow {
  income: number | null;
  expense: number | null;
}

interface DailyRow {
  report_date: string;
  income: number | null;
  expense: number | null;
}

interface CategoryRow {
  name: string | null;
  icon: string | null;
  color: string | null;
  amount: number;
}

interface RecentRow {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  note: string | null;
  source: string;
  sync_status: string;
  occurred_at: string;
  category_name: string | null;
}

export async function getLocalFinancialReport(): Promise<FinancialReport> {
  const db = await getDatabase();
  const now = new Date();
  const weekStart = startOfDay(addDays(now, -6));
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const totalRow = await db.getFirstAsync<SumRow>(
    `SELECT
       SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
       SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
     FROM transactions
     WHERE deleted_at IS NULL`,
  );

  const monthRow = await db.getFirstAsync<SumRow>(
    `SELECT
       SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
       SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
     FROM transactions
     WHERE deleted_at IS NULL AND occurred_at >= ?`,
    [monthStart.toISOString()],
  );

  const dailyRows = await db.getAllAsync<DailyRow>(
    `SELECT
       date(occurred_at) as report_date,
       SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
       SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
     FROM transactions
     WHERE deleted_at IS NULL AND occurred_at >= ?
     GROUP BY date(occurred_at)
     ORDER BY report_date ASC`,
    [weekStart.toISOString()],
  );

  const dailyMap = new Map(dailyRows.map((row) => [row.report_date, row]));
  const dailyTrend = Array.from({ length: 7 }).map((_, index) => {
    const date = addDays(weekStart, index);
    const key = toDateKey(date);
    const row = dailyMap.get(key);

    return {
      date: key,
      label: weekdayLabel(date),
      income: Number(row?.income ?? 0),
      expense: Number(row?.expense ?? 0),
    };
  });

  const categoryRows = await db.getAllAsync<CategoryRow>(
    `SELECT
       COALESCE(categories.name, 'Chưa phân loại') as name,
       COALESCE(categories.icon, '•') as icon,
       COALESCE(categories.color, '#64748B') as color,
       SUM(transactions.amount) as amount
     FROM transactions
     LEFT JOIN categories ON categories.id = transactions.category_id
     WHERE transactions.deleted_at IS NULL AND transactions.type = 'expense'
     GROUP BY name, icon, color
     ORDER BY amount DESC
     LIMIT 5`,
  );

  const recentRows = await db.getAllAsync<RecentRow>(
    `SELECT
       transactions.id,
       transactions.type,
       transactions.amount,
       transactions.note,
       transactions.source,
       transactions.sync_status,
       transactions.occurred_at,
       categories.name as category_name
     FROM transactions
     LEFT JOIN categories ON categories.id = transactions.category_id
     WHERE transactions.deleted_at IS NULL
     ORDER BY transactions.occurred_at DESC
     LIMIT 5`,
  );

  const income = Number(totalRow?.income ?? 0);
  const expense = Number(totalRow?.expense ?? 0);
  const monthIncome = Number(monthRow?.income ?? 0);
  const monthExpense = Number(monthRow?.expense ?? 0);

  return {
    source: 'sqlite',
    generatedAt: now.toISOString(),
    totals: {
      income,
      expense,
      balance: income - expense,
      monthIncome,
      monthExpense,
      monthBalance: monthIncome - monthExpense,
    },
    dailyTrend,
    categoryBreakdown: categoryRows.map((row) => ({
      name: row.name ?? 'Chưa phân loại',
      icon: row.icon ?? '•',
      color: row.color ?? '#64748B',
      amount: Number(row.amount ?? 0),
    })),
    recentTransactions: recentRows.map((row) => ({
      id: row.id,
      type: row.type,
      amount: Number(row.amount),
      note: row.note,
      source: row.source,
      syncStatus: row.sync_status,
      occurredAt: row.occurred_at,
      categoryName: row.category_name,
    })),
  };
}

function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function toDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function weekdayLabel(date: Date) {
  const day = date.getDay();
  return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][day];
}
