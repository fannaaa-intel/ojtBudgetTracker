import { View } from 'react-native';
import { useTheme } from '@/theme';
import { AppText } from './AppText';
import { Chip, ChipRow } from './Chip';

/** Monday first, the way the week reads on a PH calendar. 0 = Sunday … 6 = Saturday. */
const ORDER = [1, 2, 3, 4, 5, 6, 0] as const;
const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

type Props = {
  label: string;
  value: readonly number[];
  onChange: (days: number[]) => void;
  hint?: string;
  error?: string | null;
};

/** Toggle chips for the days of the week (e.g. OJT duty days). */
export function WeekdayPicker({ label, value, onChange, hint, error }: Props) {
  const { spacing } = useTheme();
  const toggle = (d: number) => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d]);
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="label" tone="secondary">
        {label}
      </AppText>
      <ChipRow>
        {ORDER.map((d) => (
          <Chip key={d} label={NAMES[d]} accessibilityLabel={FULL[d]} selected={value.includes(d)} onPress={() => toggle(d)} />
        ))}
      </ChipRow>
      {error ? (
        <AppText variant="caption">{error}</AppText>
      ) : hint ? (
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}
