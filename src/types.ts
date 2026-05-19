/** One national equity market (OECD share-price index, monthly, 2015=100). */
export interface Market {
  code: string; // ISO-2 (FRED), e.g. "CH"
  name: string; // "Switzerland"
  region: string; // "Europe" | "North America" | "Asia-Pacific"
  hero?: boolean; // Switzerland — the protagonist
  /** Monthly index level aligned to the master date axis; null before start. */
  close: (number | null)[];
  retAnn: number;
  volAnn: number;
  retTotal: number;
  maxDD: number;
  last: number;
}

export interface MarketData {
  dates: string[]; // master monthly axis 'YYYY-MM'
  markets: Market[];
  asOf: string;
  source: string;
  _placeholder?: boolean;
}

/** A sovereign yield surface: dates × maturities × yield(%). */
export interface YieldCurve {
  label: string;
  source: string;
  maturities: number[]; // years
  maturityLabels: string[];
  dates: string[]; // 'YYYY-MM'
  surface: number[][]; // surface[dateIdx][matIdx] = yield %
}

export interface YieldData {
  curves: Record<string, YieldCurve>;
  order: string[]; // curve keys, display order
  asOf: string;
  _placeholder?: boolean;
}

export type SceneId = 'yield' | 'city' | 'galaxy' | 'mountain';
