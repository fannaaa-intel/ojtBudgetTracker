import { useEffect } from 'react';
import { AppState } from 'react-native';
import { shouldAutoCheck } from '@/lib/updates';
import { checkForAppUpdate, lastUpdateCheck, offerRestart, restartIntoUpdate, updateReady, updatesAvailable } from './appUpdate';
import { registerBackgroundCheck } from './backgroundCheck';

/**
 * Mounted once in the root layout. When the app is opened (or comes back to the front) between
 * 8 PM and 12 AM Manila time, quietly checks for an app update — at most every 30 minutes.
 * Also keeps the background check registered (phone notification when the app is closed).
 */
export function UpdateSync() {
  useEffect(() => {
    if (!updatesAvailable()) return;
    // The background check downloaded an update before any screen existed: open the new version right
    // away, while the launch screen is still up and nothing can be lost.
    if (updateReady()) {
      restartIntoUpdate();
      return;
    }
    void registerBackgroundCheck();
    const maybeCheck = () => {
      if (shouldAutoCheck(new Date(), lastUpdateCheck())) void checkForAppUpdate(false);
    };
    maybeCheck();
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      offerRestart();
      maybeCheck();
    });
    return () => sub.remove();
  }, []);
  return null;
}
