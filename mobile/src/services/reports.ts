import { getLocalFinancialReport } from '../db/reports';

export async function getFinancialReport() {
  return getLocalFinancialReport();
}
