# Helvetica Capital

**A cinematic 3D visualization of the Swiss market in the world economy.**

Most financial data dies in a 2D line chart. This is the opposite: four
real datasets — sovereign yield curves and two decades of national equity
indices — rebuilt as manipulable 3D scenes you can orbit, scrub and fly
through. Dark, neon, bloom-lit. Built to be looked at.

> Switzerland is the protagonist throughout — always in Swiss red.

![scene](docs/cover.png)
<!-- Drop a screenshot at docs/cover.png — press the camera in any scene. -->

## The four scenes

| # | Scene | What it shows |
|---|-------|----------------|
| 01 | **The Yield Surface** | The sovereign term structure as a landscape — date × maturity × yield. Toggle 🇨🇭 Switzerland (SNB Confederation bonds) and 🇺🇸 US Treasury. Watch Swiss yields dive *below zero* (2015–2021) and the 2022 cliff. |
| 02 | **The Risk–Return Galaxy** | Every market is an orb: volatility spreads it wide, annualised return lifts it, the deepest drawdown pushes it back. Faint lines measure each market against Switzerland. |
| 03 | **The Index Cityscape** | A skyline rebased to 100. Press play and scrub two decades of capital building the city. |
| 04 | **The Price Mountain Range** | Each market is a luminous ridge receding into depth — the 2008 chasm, the COVID notch, the long climb. |

## Data — real, key-free, reproducible

All data is **real** and fetched from authoritative public sources that need
no API key. It is pre-aggregated to monthly JSON and committed to the repo so
the app runs offline and on GitHub Pages.

- **Equity indices** — OECD Main Economic Indicators *share-price indices*
  (monthly, 2015 = 100) for 13 markets, via **FRED** (Federal Reserve Bank
  of St. Louis).
- **US Treasury yield surface** — FRED constant-maturity series
  (`DGS3MO … DGS30`), monthly average.
- **Swiss yield surface** — **Swiss National Bank** data portal, cube
  `rendoblid` (Confederation bond yields across the maturity spectrum).

Refresh anytime:

```bash
npm run data      # rewrites src/data/*.json from FRED + SNB
```

> Per-stock SMI constituents (Nestlé, Roche, UBS…) were the original plan but
> the only free intraday source rate-limits aggressively. Authoritative
> index- and curve-level data tells a cleaner, fully reproducible story.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
```

Build / preview:

```bash
npm run build
npm run preview
```

### Deploy to GitHub Pages

`vite.config.ts` already uses a relative `base`, so the production build runs
from any sub-path:

```bash
npm run build
npx gh-pages -d dist          # or push dist/ via a Pages action
```

## Controls

`drag` orbit · `scroll` zoom · `← →` switch scene · `1–4` jump ·
`space` play/pause timeline · `T` guided tour · click an orb / tower / ridge
to pin it.

## Stack

React 18 · TypeScript · Three.js · React Three Fiber · drei ·
postprocessing (bloom / vignette / grain / chromatic aberration) ·
Zustand · Vite. Data fetcher: Python 3, standard library only.

## Structure

```
scripts/fetch_data.py     real data → src/data/*.json
src/lib/                   palette, math, data layer
src/scenes/                the four 3D scenes + registry
src/components/            Stage (canvas/camera/FX) · Hud (overlay)
src/store.ts               app state (Zustand)
```

## Notes

Data is provided for visualization and education, not investment advice.
Sources: FRED (St. Louis Fed) and the Swiss National Bank.
