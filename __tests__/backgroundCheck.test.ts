/** The 0.2.0 APK has no background packages: importing them there throws, and index.js runs this first. */
let mockHasNative = false;
const mockDefineTask = jest.fn();

jest.mock('expo', () => ({ requireOptionalNativeModule: () => (mockHasNative ? {} : null) }));
jest.mock('expo-background-task', () => {
  if (!mockHasNative) throw new Error("Cannot find native module 'ExpoBackgroundTask'");
  return { BackgroundTaskResult: { Success: 1, Failed: 2 }, registerTaskAsync: jest.fn() };
});
jest.mock('expo-task-manager', () => {
  if (!mockHasNative) throw new Error("Cannot find native module 'ExpoTaskManager'");
  return { defineTask: mockDefineTask, isTaskRegisteredAsync: jest.fn() };
});
jest.mock('../src/features/notifications/scheduler', () => ({ getPrefs: () => ({ updates: true }) }));
jest.mock('../src/features/updates/appUpdate', () => ({ checkForAppUpdate: jest.fn(), lastUpdateCheck: () => null, updatesAvailable: () => true }));

const load = (): typeof import('../src/features/updates/backgroundCheck') => {
  jest.resetModules();
  return require('../src/features/updates/backgroundCheck');
};

describe('background update check on different installed apps', () => {
  beforeEach(() => mockDefineTask.mockClear());

  it('starts safely, and does nothing, on an APK without the native packages', async () => {
    mockHasNative = false;
    const m = load();
    expect(m.backgroundCheckSupported).toBe(false);
    await expect(m.registerBackgroundCheck()).resolves.toBeUndefined();
    expect(mockDefineTask).not.toHaveBeenCalled();
  });

  it('defines the task at import time on an APK that has them', () => {
    mockHasNative = true;
    expect(load().backgroundCheckSupported).toBe(true);
    expect(mockDefineTask).toHaveBeenCalledWith('app-update-check', expect.any(Function));
  });
});
