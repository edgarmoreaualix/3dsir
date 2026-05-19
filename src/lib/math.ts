export const clamp = (x: number, lo = 0, hi = 1) =>
  Math.min(hi, Math.max(lo, x));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const smoothstep = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};

/** Catmull-Rom interpolation between p1 and p2 (p0/p3 are neighbours). */
export const catmull = (
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  t: number,
) => {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
};

/** Sample a smooth value along a 1-D array at fractional position u ∈ [0,1]. */
export const sampleSpline = (values: number[], u: number) => {
  const n = values.length;
  if (n === 1) return values[0];
  const x = clamp(u) * (n - 1);
  const i = Math.floor(x);
  const f = x - i;
  const p0 = values[Math.max(0, i - 1)];
  const p1 = values[i];
  const p2 = values[Math.min(n - 1, i + 1)];
  const p3 = values[Math.min(n - 1, i + 2)];
  return catmull(p0, p1, p2, p3, f);
};

/** Forward-fill nulls, then back-fill the leading gap. Returns null if empty. */
export const fillSeries = (s: (number | null)[]): number[] | null => {
  const out: number[] = new Array(s.length);
  let last: number | null = null;
  for (let i = 0; i < s.length; i++) {
    if (s[i] != null) last = s[i] as number;
    out[i] = last as number;
  }
  if (last == null) return null;
  let first: number | null = null;
  for (let i = 0; i < s.length; i++) {
    if (s[i] != null) {
      first = s[i] as number;
      break;
    }
  }
  for (let i = 0; i < s.length; i++) {
    if (out[i] == null) out[i] = first as number;
  }
  return out;
};

export const niceNum = (v: number, digits = 2) =>
  v.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

export const pct = (v: number, digits = 1) =>
  `${v >= 0 ? '+' : ''}${(v * 100).toFixed(digits)}%`;

/** 'YYYY-MM' → 'Mon ’YY' */
export const fmtMonth = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  const mon = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ][(m || 1) - 1];
  return `${mon} ’${String(y).slice(2)}`;
};
