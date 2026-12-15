import { useDbQuery } from '@/db/useDbQuery';
import { getCategoryTree, listTransactions, listWallets, TX_TABLES, type TxListOptions } from './queries';

export function useTransactions(opts: TxListOptions = {}) {
  return useDbQuery(() => listTransactions(opts), TX_TABLES, [opts.limit, opts.date, opts.kind, opts.search]);
}

export function useCategoryTree() {
  return useDbQuery(getCategoryTree, ['categories']);
}

export function useWallets() {
  return useDbQuery(listWallets, ['wallets']);
}
