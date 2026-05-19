import * as THREE from 'three';
import { clamp } from './math';

/** UI / scene constants. Single source of truth for the cinematic look. */
export const COLORS = {
  bg: '#06070d',
  fog: '#06070d',
  ink: '#e9ecf5',
  dim: '#878da6',
  faint: '#4a4f63',
  cyan: '#3df0ff',
  violet: '#8a6bff',
  magenta: '#ff5fae',
  mint: '#36e6c8',
  amber: '#ffd166',
  swiss: '#ff3b3b',
  grid: '#2b3a66',
} as const;

/** Cinematic value ramp: deep indigo → cyan → mint → amber → Swiss red. */
const RAMP: [number, THREE.Color][] = [
  [0.0, new THREE.Color('#0a1030')],
  [0.18, new THREE.Color('#1b3a8f')],
  [0.4, new THREE.Color('#1f9bd1')],
  [0.58, new THREE.Color('#36e6c8')],
  [0.74, new THREE.Color('#ffd166')],
  [0.88, new THREE.Color('#ff5fae')],
  [1.0, new THREE.Color('#ff3b3b')],
];

const _c = new THREE.Color();

/** Sample the ramp at t ∈ [0,1] into `target` (allocation-free). */
export function ramp(t: number, target = _c): THREE.Color {
  const x = clamp(t);
  for (let i = 1; i < RAMP.length; i++) {
    if (x <= RAMP[i][0]) {
      const [a, ca] = RAMP[i - 1];
      const [b, cb] = RAMP[i];
      const f = (x - a) / (b - a || 1);
      return target.copy(ca).lerp(cb, f);
    }
  }
  return target.copy(RAMP[RAMP.length - 1][1]);
}

export const rampHex = (t: number) => `#${ramp(t).getHexString()}`;

/** Stable colour per GICS-style sector. */
export const SECTOR_COLOR: Record<string, string> = {
  'Health Care': '#3df0ff',
  Financials: '#8a6bff',
  'Consumer Staples': '#36e6c8',
  Materials: '#ffd166',
  Industrials: '#ff8a5f',
  'Consumer Discretionary': '#ff5fae',
  'Information Technology': '#6be585',
  'Communication Services': '#b48cff',
};

export const sectorColor = (s: string) => SECTOR_COLOR[s] ?? '#9aa0bd';

/** Colour per world region (equity-market scenes). */
export const REGION_COLOR: Record<string, string> = {
  Europe: '#3df0ff',
  'North America': '#8a6bff',
  'Asia-Pacific': '#ffd166',
};

export const regionColor = (r: string) => REGION_COLOR[r] ?? '#9aa0bd';

