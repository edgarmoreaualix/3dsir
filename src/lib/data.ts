import marketsRaw from '../data/markets.json';
import yieldsRaw from '../data/yields.json';
import manifestRaw from '../data/manifest.json';
import type { MarketData, YieldData, Market } from '../types';
import { fillSeries } from './math';

export const marketData = marketsRaw as unknown as MarketData;
export const yieldData = yieldsRaw as unknown as YieldData;
export const manifest = manifestRaw as {
  asOf: string;
  months: number;
  span: string;
};

export const isPlaceholder =
  Boolean(marketData._placeholder) || Boolean(yieldData._placeholder);

/** Market with a clean (gap-free) series rebased to 100 at the first point. */
export interface MarketView extends Market {
  series: number[]; // filled, raw level
  rebased: number[]; // = series / series[0] * 100
}

export const markets: MarketView[] = marketData.markets.map((m) => {
  const series = fillSeries(m.close) ?? [1];
  const base = series[0] || 1;
  return { ...m, series, rebased: series.map((v) => (v / base) * 100) };
});

export const dates = marketData.dates;
export const hero = markets.find((m) => m.hero) ?? markets[0];

/** Galaxy axis bounds, derived once. */
export const galaxyBounds = {
  vol: extent(markets.map((m) => m.volAnn)),
  ret: extent(markets.map((m) => m.retAnn)),
  dd: extent(markets.map((m) => m.maxDD)),
  ret0: extent(markets.map((m) => m.retTotal)),
};

function extent(xs: number[]): [number, number] {
  return [Math.min(...xs), Math.max(...xs)];
}

/** Min/max yield across a curve's whole surface (for colour + scale). */
export function curveExtent(key: string): [number, number] {
  const s = yieldData.curves[key].surface;
  let lo = Infinity;
  let hi = -Infinity;
  for (const row of s)
    for (const v of row) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  return [lo, hi];
}
