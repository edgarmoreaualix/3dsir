import { create } from 'zustand';
import type { SceneId } from './types';

export const SCENE_ORDER: SceneId[] = ['yield', 'galaxy', 'city', 'mountain'];

interface AppState {
  /** index into SCENE_ORDER */
  active: number;
  scene: SceneId;
  /** timeline position 0..1 for time-based scenes */
  t: number;
  playing: boolean;
  /** guided auto-tour: cycles scenes + auto-rotates the camera */
  tour: boolean;
  /** highlighted market code (galaxy / city / mountain) */
  selected: string | null;
  /** which yield curve is on stage */
  curve: 'CH' | 'US';
  /** bump on every scene change so the camera rig re-frames */
  framing: number;

  go: (i: number) => void;
  next: () => void;
  prev: () => void;
  setT: (t: number) => void;
  togglePlay: () => void;
  toggleTour: () => void;
  select: (code: string | null) => void;
  setCurve: (c: 'CH' | 'US') => void;
}

export const useApp = create<AppState>((set, get) => ({
  active: 0,
  scene: SCENE_ORDER[0],
  t: 1,
  playing: false,
  tour: false,
  selected: null,
  curve: 'CH',
  framing: 0,

  go: (i) => {
    const active = (i + SCENE_ORDER.length) % SCENE_ORDER.length;
    set((s) => ({
      active,
      scene: SCENE_ORDER[active],
      selected: null,
      framing: s.framing + 1,
    }));
  },
  next: () => get().go(get().active + 1),
  prev: () => get().go(get().active - 1),
  setT: (t) => set({ t: Math.min(1, Math.max(0, t)) }),
  togglePlay: () => set((s) => ({ playing: !s.playing })),
  toggleTour: () =>
    set((s) => ({ tour: !s.tour, playing: !s.tour ? true : s.playing })),
  select: (selected) => set({ selected }),
  setCurve: (curve) => set((s) => ({ curve, framing: s.framing + 1 })),
}));
