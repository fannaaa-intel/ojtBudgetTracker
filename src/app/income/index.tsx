import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { AmountPrompt, Appear, AppText, Button, EmptyState, IconBadge, ListRow, Screen, Section } from '@/components';
import { useNextAllowanceLabel } from '@/features/income/components/NextAllowance';
import { logReceived, useIncomeSources, useNextAllowance, useReceivedToday } from '@/features/income/queries';
import { requireUserId } from '@/features/profile/queries';
import { softDeleteTransaction } from '@/features/transactions/queries';
import { formatDateLabel, todayManila } from '@/lib/dates';
import { formatPeso } from '@/lib/money';
import { nextPayDate, PAY_FREQUENCY_LABEL } from '@/lib/paySchedule';
import { showSnack } from '@/store/snackbar';
import { useTheme } from '@/theme';

/** Allowance / stipend sources and their pay schedules. */
export default function IncomeSources() {
  const { colors, radius, spacing } = useTheme();
  const sources = useIncomeSources();
  const next = useNextAllowanceLabel();
  const upcoming = useNextAllowance();
  const received = useReceivedToday(upcoming?.source.id);
  const [askAmount, setAskAmount] = useState(false);
  const today = todayManila();

  function receive(amount?: number) {
    if (!upcoming) return;
    const id = logReceived(requireUserId(), upcoming.source, amount);
    showSnack(`${upcoming.source.name} ${formatPeso(amount ?? upcoming.source.amount)} logged`, { label: 'Undo', onPress: () => softDeleteTransaction(id) });
  }

  return (
    <Screen
      insetTop={false}
      title="Income & allowance"
      subtitle="When each one arrives."
      footer={<Button label="Add income source" onPress={() => router.push({ pathname: '/income/[id]', params: { id: 'new' } })} />}
    >
      {next && upcoming ? (
        <Appear grow>
          <View style={{ gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <IconBadge name="calendar-outline" />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="heading">{next.title}</AppText>
                <AppText variant="caption" tone="secondary">
                  {next.detail}
                </AppText>
              </View>
              <AppText variant="amount">{next.amount}</AppText>
            </View>
            {received ? (
              <AppText variant="caption" tone="secondary">
                Logged as received today.
              </AppText>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                <Button label="Received" variant="secondary" accessibilityLabel={`Log ${upcoming.source.name}, ${next.amount}, as received today`} onPress={() => receive()} style={{ flexGrow: 1, minWidth: 140 }} />
                <Button label="Other amount" variant="ghost" onPress={() => setAskAmount(true)} style={{ flexGrow: 1, minWidth: 120 }} />
              </View>
            )}
          </View>
        </Appear>
      ) : null}
      {sources.length === 0 ? (
        <EmptyState icon="wallet-outline" message="Add your weekly baon or monthly stipend." />
      ) : (
        <Section title="Sources" icon="wallet-outline">
          {sources.map((s, i) => {
            const d = nextPayDate(s.frequency, s.nextDate, today);
            return (
              <Appear key={s.id} index={i} rise={6}>
                <ListRow
                  title={s.name}
                  subtitle={d ? `${PAY_FREQUENCY_LABEL[s.frequency]}, next ${formatDateLabel(d)}` : PAY_FREQUENCY_LABEL[s.frequency]}
                  value={formatPeso(s.amount)}
                  onPress={() => router.push({ pathname: '/income/[id]', params: { id: String(s.id) } })}
                  last={i === sources.length - 1}
                />
              </Appear>
            );
          })}
        </Section>
      )}
      <AmountPrompt
        visible={askAmount}
        title={`How much came in from ${upcoming?.source.name ?? ''}?`}
        message="Logged as income today, into Cash."
        initial={upcoming?.source.amount}
        confirmLabel="Log it"
        onCancel={() => setAskAmount(false)}
        onSubmit={(amount) => {
          receive(amount);
          setAskAmount(false);
        }}
      />
    </Screen>
  );
}
