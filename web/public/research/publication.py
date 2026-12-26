"""Rebuild a ConvexPi publication comparison offline with Python 3.10+.

Download publication-inputs.csv from https://www.convexpi.ai/research/publication
Run python3 publication.py --years 10 > results.csv
Add --fixed to keep only strategies eligible at all four horizons.
"""
import argparse
import csv
import math
from pathlib import Path
import statistics
import sys

HORIZONS = (5, 10, 15, 20)


def score(monthly, first, years):
    values = [monthly.get(f"{year}-{month:02d}")
              for year in range(first, first + years) for month in range(1, 13)]
    if any(x is None or not math.isfinite(x) for x in values):
        return None
    sigma = statistics.stdev(values)
    if sigma ** 2 * (len(values) - 1) <= 1e-20:
        return None
    return math.sqrt(12) * statistics.mean(values) / sigma


def run(path, years, fixed):
    results = []
    with path.open(encoding="utf-8-sig", newline="") as source:
        reader = csv.reader(source)
        strategy, pub, *dates = next(reader)
        if (strategy, pub) != ("strategy", "publication_year") or len(set(dates)) != len(dates):
            raise ValueError("Expected unique monthly columns in publication-inputs.csv")
        for name, year, *values in reader:
            monthly = dict(zip(dates, [float(v) if v else None for v in values], strict=True))
            p = int(year)
            scores = {h: (score(monthly, p-h, h), score(monthly, p+1, h))
                      for h in (HORIZONS if fixed else [years])}
            if any(None in pair for pair in scores.values()):
                continue
            before, after = scores[years]
            results.append((name, p, p-years, p-1, p+1, p+years, before, after, after-before))
    return sorted(results, key=lambda r: r[-1])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=Path("publication-inputs.csv"))
    parser.add_argument("--years", type=int, default=10, choices=HORIZONS)
    parser.add_argument("--fixed", action="store_true")
    args = parser.parse_args()
    rows = run(args.input, args.years, args.fixed)
    if not rows:
        parser.error("No complete windows with nonzero volatility")
    print("Strategies", len(rows), "lower", sum(r[-1] < 0 for r in rows),
          "positive after", sum(r[-2] > 0 for r in rows),
          "lower but positive", sum(r[-1] < 0 < r[-2] for r in rows),
          "median change", round(statistics.median(r[-1] for r in rows), 3), file=sys.stderr)
    out = csv.writer(sys.stdout, lineterminator="\n")
    out.writerow(["strategy", "publication_year", "before_start", "before_end", "after_start",
                  "after_end", "before_sharpe", "after_sharpe", "change"])
    for row in rows:
        out.writerow([*row[:6], *(f"{n:.9f}" for n in row[6:])])
