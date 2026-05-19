#!/usr/bin/env python3
"""Fetch real market data for Helvetica Capital.

Sources are authoritative, key-free, and stable:

  * FRED (Federal Reserve Bank of St. Louis) — US Treasury constant-maturity
    yields and OECD national share-price indices.
  * SNB (Swiss National Bank) data portal — Swiss Confederation bond yields
    across the full maturity spectrum.

Everything is pre-aggregated to monthly here so the front-end only ever
reads plain JSON. No API key, no scraping. Re-run with:  npm run data
"""

from __future__ import annotations

import json
import math
import statistics
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "src" / "data"
HEADERS = {"User-Agent": "helvetica-capital/1.0 (+github project; data fetch)"}

# ── Equity universe: OECD monthly share-price indices via FRED ───────────────
# series id = SPASTT01 + <iso2> + M661N. Switzerland is the protagonist.
MARKETS = [
    ("CH", "Switzerland", "Europe", True),
    ("US", "United States", "North America", False),
    ("DE", "Germany", "Europe", False),
    ("FR", "France", "Europe", False),
    ("GB", "United Kingdom", "Europe", False),
    ("IT", "Italy", "Europe", False),
    ("ES", "Spain", "Europe", False),
    ("NL", "Netherlands", "Europe", False),
    ("SE", "Sweden", "Europe", False),
    ("JP", "Japan", "Asia-Pacific", False),
    ("KR", "Korea", "Asia-Pacific", False),
    ("AU", "Australia", "Asia-Pacific", False),
    ("CA", "Canada", "North America", False),
]

# ── US Treasury yield surface: FRED constant-maturity, monthly average ───────
US_TENORS = [
    ("DGS3MO", 0.25, "3M"),
    ("DGS1", 1.0, "1Y"),
    ("DGS2", 2.0, "2Y"),
    ("DGS5", 5.0, "5Y"),
    ("DGS7", 7.0, "7Y"),
    ("DGS10", 10.0, "10Y"),
    ("DGS30", 30.0, "30Y"),
]

# ── Swiss yield surface: SNB cube 'rendoblid', D0 = maturity in years ────────
CH_TENORS = [
    ("1J", 1.0, "1Y"),
    ("2J", 2.0, "2Y"),
    ("3J", 3.0, "3Y"),
    ("5J", 5.0, "5Y"),
    ("7J", 7.0, "7Y"),
    ("10J0", 10.0, "10Y"),
    ("20J", 20.0, "20Y"),
    ("30J", 30.0, "30Y"),
]

YIELD_START = "2006-01"  # where every US tenor is continuously available


def get(url: str, retries: int = 5) -> str:
    """GET with retry — public stat servers occasionally drop the TLS handshake."""
    import time

    last: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=45) as resp:
                return resp.read().decode("utf-8-sig")
        except (urllib.error.URLError, TimeoutError, OSError) as err:
            last = err
            wait = 2.0 * (attempt + 1)
            print(f"  retry ({type(err).__name__}) in {wait:.0f}s")
            time.sleep(wait)
    raise RuntimeError(f"GET failed after {retries} tries: {url} ({last})")


def fred_monthly(series: str, monthly_avg: bool = False) -> dict[str, float]:
    """Return {'YYYY-MM': value} for a FRED series."""
    url = (
        f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={series}"
        f"&cosd=1990-01-01"
    )
    if monthly_avg:
        url += "&fq=Monthly&fam=avg"
    out: dict[str, float] = {}
    for line in get(url).splitlines()[1:]:
        date, _, raw = line.partition(",")
        raw = raw.strip()
        if not raw or raw == ".":
            continue
        try:
            out[date[:7]] = float(raw)
        except ValueError:
            continue
    return out


def snb_rendoblid() -> dict[str, dict[str, float]]:
    """Return {'YYYY-MM': {D0 code: yield}} from the SNB cube."""
    text = get("https://data.snb.ch/api/cube/rendoblid/data/csv/en")
    rows = text.splitlines()
    start = next(i for i, ln in enumerate(rows) if ln.startswith('"Date"')) + 1
    out: dict[str, dict[str, float]] = {}
    for ln in rows[start:]:
        parts = [p.strip().strip('"') for p in ln.split(";")]
        if len(parts) != 3 or not parts[2]:
            continue
        ym = parts[0][:7]
        try:
            out.setdefault(ym, {})[parts[1]] = float(parts[2])
        except ValueError:
            continue
    return out


def stats(prices: list[float]) -> dict:
    first, last = prices[0], prices[-1]
    months = len(prices) - 1
    rets = [
        math.log(prices[i] / prices[i - 1])
        for i in range(1, len(prices))
        if prices[i - 1] > 0
    ]
    peak = prices[0]
    max_dd = 0.0
    for v in prices:
        peak = max(peak, v)
        max_dd = min(max_dd, v / peak - 1.0)
    return {
        "retAnn": round((last / first) ** (12.0 / months) - 1.0, 4)
        if months
        else 0.0,
        "volAnn": round(
            statistics.pstdev(rets) * math.sqrt(12.0) if len(rets) > 1 else 0.0,
            4,
        ),
        "retTotal": round(last / first - 1.0, 4),
        "maxDD": round(max_dd, 4),
        "last": round(last, 2),
    }


def build_curve(label: str, source: str, series: dict[str, list[float]],
                 tenors: list, start: str) -> dict:
    """series: {'YYYY-MM': [v per tenor]} already aligned. Trim & package."""
    dates = sorted(d for d in series if d >= start)
    surface = [series[d] for d in dates]
    return {
        "label": label,
        "source": source,
        "maturities": [t[1] for t in tenors],
        "maturityLabels": [t[2] for t in tenors],
        "dates": dates,
        "surface": [[round(v, 3) for v in row] for row in surface],
    }


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    as_of = datetime.now(tz=timezone.utc).strftime("%Y-%m-%d")

    # ── Equity markets ──────────────────────────────────────────────────────
    raw: dict[str, dict[str, float]] = {}
    meta = []
    for iso, name, region, hero in MARKETS:
        sid = f"SPASTT01{iso}M661N"
        print(f"FRED  {sid:18} {name}")
        try:
            s = fred_monthly(sid)
        except (urllib.error.URLError, StopIteration) as err:
            print(f"  !! skipped ({err})")
            continue
        if len(s) < 60:
            print("  !! skipped (thin history)")
            continue
        raw[iso] = s
        meta.append((iso, name, region, hero))

    common = sorted(set.intersection(*[set(s) for s in raw.values()]))
    common = [d for d in common if d >= "2005-01"]  # last ~20y, aligned
    dates = common

    markets = []
    for iso, name, region, hero in meta:
        prices = [raw[iso][d] for d in dates]
        markets.append(
            {
                "code": iso,
                "name": name,
                "region": region,
                **({"hero": True} if hero else {}),
                "close": prices,
                **stats(prices),
            }
        )
    markets.sort(key=lambda m: (not m.get("hero"), -m["retTotal"]))

    (OUT_DIR / "markets.json").write_text(
        json.dumps(
            {
                "dates": dates,
                "markets": markets,
                "asOf": as_of,
                "source": "OECD Main Economic Indicators — share prices, "
                "monthly (2015=100), via FRED",
            },
            ensure_ascii=False,
        )
    )
    print(f"  → {len(markets)} markets, {len(dates)} months")

    # ── US Treasury surface ─────────────────────────────────────────────────
    print("FRED  US Treasury constant-maturity")
    us_raw = {sid: fred_monthly(sid, monthly_avg=True) for sid, _m, _l in US_TENORS}
    us_dates = sorted(
        set.intersection(*[set(s) for s in us_raw.values()])
    )
    us_series = {
        d: [us_raw[sid][d] for sid, _m, _l in US_TENORS]
        for d in us_dates
        if d >= YIELD_START
    }
    us_curve = build_curve(
        "United States — US Treasury",
        "FRED constant-maturity (DGS3MO…DGS30), monthly avg",
        us_series,
        US_TENORS,
        YIELD_START,
    )
    print(f"  → {len(us_curve['dates'])} months × {len(US_TENORS)} tenors")

    # ── Swiss Confederation surface ─────────────────────────────────────────
    print("SNB   Confederation bond yields (rendoblid)")
    snb = snb_rendoblid()
    ch_series = {}
    for ym, byMat in snb.items():
        if all(code in byMat for code, _m, _l in CH_TENORS):
            ch_series[ym] = [byMat[code] for code, _m, _l in CH_TENORS]
    ch_start = max(YIELD_START, min(ch_series) if ch_series else YIELD_START)
    ch_curve = build_curve(
        "Switzerland — Confederation bonds",
        "Swiss National Bank, cube 'rendoblid'",
        ch_series,
        CH_TENORS,
        ch_start,
    )
    print(f"  → {len(ch_curve['dates'])} months × {len(CH_TENORS)} tenors")

    (OUT_DIR / "yields.json").write_text(
        json.dumps(
            {
                "curves": {"CH": ch_curve, "US": us_curve},
                "order": ["CH", "US"],
                "asOf": as_of,
            }
        )
    )

    (OUT_DIR / "manifest.json").write_text(
        json.dumps(
            {
                "asOf": as_of,
                "markets": len(markets),
                "months": len(dates),
                "span": f"{dates[0]} → {dates[-1]}",
                "swissYieldMonths": len(ch_curve["dates"]),
                "usYieldMonths": len(us_curve["dates"]),
            },
            indent=2,
        )
    )
    print(f"\nDone — wrote {OUT_DIR}")


if __name__ == "__main__":
    main()
