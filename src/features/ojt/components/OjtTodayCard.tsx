import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { AppText, Button, Chip, Section } from '@/components';
import { formatHours, OJT_STATUS_LABEL, todayKind } from '@/lib/ojt';
import { showSnack } from '@/store/snackbar';
import { useTheme } from '@/theme';
import { clearOjtDay, setOjtDay, useOjtState } from '../queries';


/** Home: one tap "Worked today, 5 h", or what was logged, or the holiday name. */
export function OjtTodayCard() {
  const { spacing } = useTheme();
  const s = useOjtState();
  if (!s || s.today < s.startDate) return null;

  const kind = todayKind(s.today, s.workdays, s.holidays);
  const log = s.logs.get(s.today);
  const open = () => router.push({ pathname: '/ojt/[date]', params: { date: s.today } });
  const pastUnlogged = s.unlogged.filter((d) => d !== s.today).length;

  let body;
  if (log) {
    body = (
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="heading">{OJT_STATUS_LABEL[log.status]}</AppText>
          {log.hours > 0 ? (
            <AppText variant="caption" tone="secondary">
              {formatHours(log.hours)} logged today
            </AppText>
          ) : null}
        </View>
        <Button label="Edit" variant="ghost" onPress={open} />
      </View>
    );
  } else if (kind === 'workday') {
    body = (
      <View style={{ gap: spacing.sm }}>
        <Button
          label={`Worked today, ${formatHours(s.hoursPerDay)}`}
          onPress={() => {
            setOjtDay(s.userId, s.today, 'worked', s.hoursPerDay);
            showSnack(`Logged ${formatHours(s.hoursPerDay)} for today`, { label: 'Undo', onPress: () => clearOjtDay(s.userId, s.today) });
          }}
        />
        <Button label="WFH, absent or other hours" variant="ghost" onPress={open} />
      </View>
    );
  } else {
    body = (
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
        <AppText tone="secondary" style={{ flex: 1 }}>
          {kind === 'holiday' ? `Holiday: ${s.holidays.get(s.today)}` : 'No OJT today'}
        </AppText>
        <Button label="Log anyway" variant="ghost" onPress={open} />
      </View>
    );
  }

  return (
    <Section
      title="OJT today"
      icon="briefcase-outline"
      action={
        pastUnlogged > 0 ? (
          // Tapping the count opens the OJT log, where the missing days can be filled in.
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${pastUnlogged} past days not logged. Open the OJT log.`}
            hitSlop={14}
            onPress={() => router.push('/ojt')}
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <Chip label={`${pastUnlogged} not logged`} status="outline" />
          </Pressable>
        ) : undefined
      }
    >
      <View style={{ paddingVertical: spacing.lg }}>{body}</View>
    </Section>
  );
}
