import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Appear, AppText, Button, Chip, ChipRow, EmptyState, Screen, Section, TextField } from '@/components';
import { TransactionRow } from '@/features/transactions/components/TransactionRow';
import { useTransactions } from '@/features/transactions/hooks';
import type { TxListItem, TxListOptions } from '@/features/transactions/queries';
import { formatDayHeading, todayManila } from '@/lib/dates';
import { formatPeso } from '@/lib/money';
import { useTheme } from '@/theme';

type Filter = 'all' | NonNullable<TxListOptions['kind']>;
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'expense', label: 'Expenses' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfers' },
];
const LIMIT = 500;

/** All transactions, newest first, grouped by day. Search by note, category, source or amount; filter by kind. */
export default function History() {
  const { spacing } = useTheme();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const items = useTransactions({ limit: LIMIT, kind: filter === 'all' ? undefined : filter, search });
  const today = todayManila();
  const narrowed = search.trim() !== '' || filter !== 'all';

  // Income-only lists total what came in; every other view totals what was spent.
  const counts = (t: TxListItem) => (filter === 'income' ? t.kind === 'income' : filter === 'transfer' ? t.kind === 'transfer' : t.kind === 'expense');
  const days: { date: string; total: number; rows: TxListItem[] }[] = [];
  let grand = 0;
  for (const t of items) {
    let day = days[days.length - 1];
    if (!day || day.date !== t.date) {
      day = { date: t.date, total: 0, rows: [] };
      days.push(day);
    }
    day.rows.push(t);
    if (counts(t)) {
      day.total += t.amount;
      grand += t.amount;
    }
  }
  const totalWord = filter === 'income' ? 'received' : filter === 'transfer' ? 'moved' : 'spent';

  return (
    <Screen
      insetTop={false}
      title="History"
      footer={<Button label="Add expense" onPress={() => router.push({ pathname: '/transactions/new', params: { kind: 'expense' } })} />}
    >
      <View style={{ gap: spacing.md }}>
        <TextField
          label="Search"
          value={search}
          onChangeText={setSearch}
          placeholder="Note, category or amount"
          returnKeyType="search"
          autoCorrect={false}
          accessibilityHint="Filters the list as you type"
        />
        <ChipRow>
          {FILTERS.map((f) => (
            <Chip key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
          ))}
        </ChipRow>
        {items.length > 0 ? (
          <AppText variant="caption" tone="secondary">
            {items.length === LIMIT ? `Latest ${LIMIT} entries` : `${items.length} ${items.length === 1 ? 'entry' : 'entries'}`}
            {narrowed ? `, ${formatPeso(grand)} ${totalWord}` : '. Tap one to edit it.'}
          </AppText>
        ) : null}
      </View>

      {items.length === 0 ? (
        narrowed ? (
          <EmptyState
            icon="search-outline"
            message="Nothing matches."
            actionLabel="Clear search"
            onAction={() => {
              setSearch('');
              setFilter('all');
            }}
          />
        ) : (
          <EmptyState icon="receipt-outline" message="Nothing logged yet." />
        )
      ) : null}

      {days.map((d, i) => (
        <Appear key={d.date} index={i}>
          <Section
            title={formatDayHeading(d.date, today)}
            action={
              d.total > 0 ? (
                <AppText variant="caption" tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>
                  {filter === 'income' ? `+${formatPeso(d.total)}` : `${formatPeso(d.total)} ${totalWord}`}
                </AppText>
              ) : undefined
            }
          >
            {d.rows.map((t, j) => (
              <TransactionRow key={t.id} t={t} last={j === d.rows.length - 1} />
            ))}
          </Section>
        </Appear>
      ))}
    </Screen>
  );
}
