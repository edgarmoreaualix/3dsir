import type { SceneId } from '../types';

export interface SceneMeta {
  id: SceneId;
  no: string;
  title: string;
  subtitle: string;
  blurb: string;
  /** uses the timeline scrubber */
  timeline: boolean;
  camera: { position: [number, number, number]; target: [number, number, number] };
}

export const SCENE_META: Record<SceneId, SceneMeta> = {
  yield: {
    id: 'yield',
    no: '01',
    title: 'The Yield Surface',
    subtitle: 'Sovereign term structure · 2006 → today',
    blurb:
      'Every government borrows at a price that depends on how long it borrows for. Stretch that curve across two decades and it becomes a landscape — the dive into negative Swiss rates, the 2022 cliff.',
    timeline: false,
    camera: { position: [18, 12, 20], target: [0, 1.5, 0] },
  },
  galaxy: {
    id: 'galaxy',
    no: '02',
    title: 'The Risk–Return Galaxy',
    subtitle: 'Every market as a body in space',
    blurb:
      'Each national market is an orb: volatility pulls it wide, annualised return lifts it high, the deepest drawdown pushes it back. Switzerland glows at the calm, high core.',
    timeline: false,
    camera: { position: [13, 9, 24], target: [0, 1, 0] },
  },
  city: {
    id: 'city',
    no: '03',
    title: 'The Index Cityscape',
    subtitle: 'Relative performance, rebased to 100',
    blurb:
      'A skyline of the world’s equity markets, every tower rebased to the same starting height. Press play and watch two decades of capital build the city — Switzerland in Swiss red.',
    timeline: true,
    camera: { position: [16, 11, 17], target: [0, 3, 0] },
  },
  mountain: {
    id: 'mountain',
    no: '04',
    title: 'The Price Mountain Range',
    subtitle: 'Two decades of equity trajectories',
    blurb:
      'Each market is a luminous ridge receding into depth — the 2008 chasm, the COVID notch, the long climb. Fly along the range and read the century in relief.',
    timeline: false,
    camera: { position: [-15, 9, 21], target: [0, 3, -1] },
  },
};
