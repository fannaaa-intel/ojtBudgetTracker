import { router } from 'expo-router';
import { useState } from 'react';
import { AppText, Button, DateField, Screen, TextField, WeekdayPicker } from '@/components';
import { getProfile } from '@/features/profile/queries';
import { updateSchedule } from '@/features/settings/queries';
import { parseWorkdays } from '@/lib/ojt';
import { validateSchedule, type ScheduleErrors } from '@/lib/profile';
import { showSnack } from '@/store/snackbar';

export default function EditSchedule() {
  const [p] = useState(() => getProfile());
  const [startDate, setStartDate] = useState(p?.profile.startDate ?? '2026-11-09');
  const [hoursText, setHoursText] = useState(p ? String(p.profile.hoursPerDay) : '5');
  const [requiredText, setRequiredText] = useState(p?.profile.requiredHours != null ? String(p.profile.requiredHours) : '');
  const [workdays, setWorkdays] = useState<number[]>(() => (p ? parseWorkdays(p.profile.workdays) : [1, 2, 3, 4, 5]));
  const [errors, setErrors] = useState<ScheduleErrors>({});
  const [daysError, setDaysError] = useState<string | null>(null);
  if (!p) return null;

  function save() {
    const r = validateSchedule({ startDate, hoursText, requiredText });
    if (workdays.length === 0) setDaysError('Pick at least one duty day');
    if (!r.ok) return setErrors(r.errors);
    if (workdays.length === 0) return;
    updateSchedule(p!.user.id, r.values, workdays);
    router.back();
    showSnack('OJT schedule saved');
  }

  return (
    <Screen insetTop={false} title="OJT schedule" subtitle="For your cost per day and end date." footer={<Button label="Save" onPress={save} />}>
      <DateField label="Start date" value={startDate} onChange={setStartDate} />
      {errors.startDate ? <AppText variant="caption">{errors.startDate}</AppText> : null}
      <TextField label="Hours per day" value={hoursText} onChangeText={setHoursText} keyboardType="decimal-pad" error={errors.hours} />
      <TextField label="Required OJT hours" value={requiredText} onChangeText={setRequiredText} keyboardType="number-pad" placeholder="e.g. 300" hint="Ask your school. Leave blank if you don't know yet." error={errors.required} />
      <WeekdayPicker
        label="Duty days"
        value={workdays}
        onChange={(d) => (setWorkdays(d), setDaysError(null))}
        hint="Holidays are skipped automatically. Duty-day budgets follow these days."
        error={daysError}
      />
    </Screen>
  );
}
