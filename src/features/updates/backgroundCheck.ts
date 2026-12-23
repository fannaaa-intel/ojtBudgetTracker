/**
 * Looks for an app update while the app is closed or in the background, and shows a phone
 * notification when one has been downloaded. Same rules as the in-app check (CLAUDE.md rule 4):
 * 8 PM – 12 AM Manila only, never sends user data. Android picks the exact minute (battery saving).
 * Imported by index.js, because the task has to exist before any screen loads.
 *
 * The 0.2.0 APK was built without the two background packages, and they throw when imported there.
 * So they are only loaded when the installed app has them; older installs simply skip this.
 */
import { requireOptionalNativeModule } from 'expo';
import { CHECK_EVERY_MS, shouldAutoCheck } from '@/lib/updates';
import { getPrefs } from '../notifications/scheduler';
import { checkForAppUpdate, lastUpdateCheck, updatesAvailable } from './appUpdate';

const TASK = 'app-update-check';

/** The installed app can check in the background (needs an APK newer than 0.2.0). */
export const backgroundCheckSupported =
  requireOptionalNativeModule('ExpoBackgroundTask') != null && requireOptionalNativeModule('ExpoTaskManager') != null;

const loadPackages = () => ({
  BackgroundTask: require('expo-background-task') as typeof import('expo-background-task'),
  TaskManager: require('expo-task-manager') as typeof import('expo-task-manager'),
});
const native = backgroundCheckSupported ? loadPackages() : null;

if (native) {
  const { BackgroundTaskResult } = native.BackgroundTask;
  native.TaskManager.defineTask(TASK, async () => {
    try {
      if (getPrefs().updates && shouldAutoCheck(new Date(), lastUpdateCheck())) await checkForAppUpdate(false);
      return BackgroundTaskResult.Success;
    } catch {
      return BackgroundTaskResult.Failed;
    }
  });
}

/** Ask Android to run the check about every 30 minutes. Installed app only; safe to call on every start. */
export async function registerBackgroundCheck(): Promise<void> {
  if (!native || !updatesAvailable()) return;
  try {
    if (await native.TaskManager.isTaskRegisteredAsync(TASK)) return;
    await native.BackgroundTask.registerTaskAsync(TASK, { minimumInterval: CHECK_EVERY_MS / 60_000 });
  } catch {
    // Without it, updates are still found when the app is opened in the evening.
  }
}
