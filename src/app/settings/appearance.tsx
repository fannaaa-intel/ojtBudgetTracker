import { View } from 'react-native';
import { AppText, OptionRow, Screen, ToggleRow, transitionTheme } from '@/components';
import type { ThemePref } from '@/db/schema';
import { useProfile } from '@/features/profile/queries';
import { setSetting } from '@/features/settings/appSettings';
import { updateThemePref } from '@/features/settings/queries';
import { todayManila } from '@/lib/dates';
import { isChristmasSeason } from '@/lib/season';
import { useChristmasPref } from '@/store/season';
import { useThemePref } from '@/store/theme';
import { useTheme } from '@/theme';

const OPTIONS: { value: ThemePref; title: string; subtitle: string }[] = [
  { value: 'system', title: 'Same as phone', subtitle: 'Follows your phone’s light or dark setting' },
  { value: 'light', title: 'Light', subtitle: 'Black on white' },
  { value: 'dark', title: 'Dark', subtitle: 'White on black — easier on the eyes at night' },
];

/** System / Light / Dark. Applies immediately and is saved on this phone. */
export default function Appearance() {
  const profile = useProfile();
  const pref = useThemePref((s) => s.pref);
  const christmas = useChristmasPref();
  const { spacing } = useTheme();
  const inSeason = isChristmasSeason(todayManila());
  if (!profile) return null;
  return (
    <Screen insetTop={false} title="Appearance">
      {OPTIONS.map((o) => (
        <OptionRow
          key={o.value}
          title={o.title}
          subtitle={o.subtitle}
          selected={pref === o.value}
          onPress={() => {
            if (o.value === pref) return;
            transitionTheme(() => updateThemePref(profile.user.id, o.value));
          }}
        />
      ))}
      <AppText variant="caption" tone="muted">The app stays black, white and grey in every mode.</AppText>
      <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
        <AppText variant="label" tone="secondary">
          Season
        </AppText>
        <ToggleRow
          label="Christmas look"
          description={`Coloured lights in dark mode, paper parols in light mode. Dec 1 – Jan 6${inSeason ? '' : ', back next December'}.`}
          value={christmas.pref === 'on'}
          onChange={(on) => {
            setSetting('christmas', on ? 'on' : 'off');
            christmas.setPref(on ? 'on' : 'off');
          }}
        />
      </View>
    </Screen>
  );
}
