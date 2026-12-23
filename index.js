// Background tasks must be defined before anything renders: when Android wakes the app in the
// background, no screen (and so no expo-router layout) is loaded. Keep this import first.
import './src/features/updates/backgroundCheck';
import 'expo-router/entry';
