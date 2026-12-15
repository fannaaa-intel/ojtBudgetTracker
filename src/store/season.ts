import { create } from 'zustand';
import { expoDb } from '@/db/client';
import { parseChristmasPref, type ChristmasPref } from '@/lib/season';

function readSaved(): ChristmasPref {
  try {
    return parseChristmasPref(expoDb.getFirstSync<{ value: string }>(`SELECT value FROM app_settings WHERE key = 'christmas'`)?.value);
  } catch {
    return 'on';
  }
}

type Store = { pref: ChristmasPref; setPref: (p: ChristmasPref) => void; reload: () => void };

/** Settings → Appearance → Christmas look. Read once at start; saved in app_settings. */
export const useChristmasPref = create<Store>((set) => ({
  pref: readSaved(),
  setPref: (pref) => set({ pref }),
  reload: () => set({ pref: readSaved() }),
}));
