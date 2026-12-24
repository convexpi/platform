"""Build small annual summaries from the same Python sources served in the playground.

Run with numpy, pandas >= 2.2 and matplotlib. No downloads or database calls.
"""
from datetime import date, datetime, timezone
from pathlib import Path
import argparse
import hashlib
import json
import runpy

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1] / "web"
PUBLIC = ROOT / "public"


def summarize(returns):
    if not (returns.index.is_unique and returns.index.is_monotonic_increasing
            and np.isfinite(returns).all()):
        raise ValueError("Expected finite returns on distinct dates in increasing order")
    # Sufficient statistics preserve daily sample volatility for arbitrary year splits.
    return [[int(year), len(r), round(float(r.sum()), 12), round(float((r*r).sum()), 12)]
            for year, r in returns.groupby(returns.index.year)]


INPUTS = {
    "industry": ("ff_12industry_daily.csv",),
    "momentum": ("ff_6_size_mom_daily.csv", "ff_momentum_daily.csv"),
    "value": ("ff_6_size_bm_daily.csv", "ff_factors_daily.csv"),
    "size": ("ff_6_size_bm_daily.csv", "ff_factors_daily.csv"),
}


def check_inputs(directory, through):
    """Check every daily panel against the shared French factor calendar."""
    calendar = None
    for name in dict.fromkeys(["ff_factors_daily.csv", *(n for files in INPUTS.values() for n in files)]):
        df = pd.read_csv(directory / name)
        dates = pd.to_datetime(df.pop("date"), format="%Y%m%d")
        if dates.empty or dates.isna().any() or not dates.is_unique or not dates.is_monotonic_increasing:
            raise ValueError(f"{name} needs distinct dates in increasing order")
        if not np.isfinite(df.to_numpy()).all():
            raise ValueError(f"{name} contains missing or nonfinite observations")
        if dates.iloc[-1].date() < through:
            raise ValueError(f"{name} ends on {dates.iloc[-1].date()}, expected through {through}")
        if calendar is None:
            calendar = dates
        # Both momentum series have a later inception than the other panels.
        start = "1926-11-03" if "mom" in name else "1926-07-01"
        expected = calendar[calendar >= start].reset_index(drop=True)
        if dates.iloc[0] != pd.Timestamp(start) or not dates.equals(expected):
            raise ValueError(f"{name} does not match the factor calendar from {start}")
    return calendar.iloc[-1].date()


def snapshot(key):
    script = PUBLIC / "research" / f"{key}.py"
    env = runpy.run_path(str(script))
    plt.close("all")
    series = env["returns"]
    files = [script] + [PUBLIC / "data" / name for name in INPUTS[key]]
    result = dict(first=str(series.index.min().date()), last=str(series.index.max().date()),
                  split=env["split_year"], years=summarize(series),
                  files={str(f.relative_to(PUBLIC)): hashlib.sha256(f.read_bytes()).hexdigest()
                         for f in files})
    if key == "industry":
        result["net"] = summarize(env["gross"] - .001 * env["turnover"])
    return result


def build(through=None):
    target = PUBLIC / "research" / "snapshot.json"
    previous = json.loads(target.read_text()) if target.exists() else {}
    floor = max([through or date.min] + [date.fromisoformat(item["last"]) for item in previous.values()])
    last = check_inputs(PUBLIC / "data", floor)
    results = {key: snapshot(key) for key in INPUTS}
    checked = datetime.now(timezone.utc).date().isoformat()
    for key, result in results.items():
        if result["last"] != last.isoformat():
            raise ValueError(f"{key} ends before the final input date {last}")
        result["checked"] = checked
    # Keep the previous export intact until every study passes.
    tmp = target.with_suffix(".tmp")
    tmp.write_text(json.dumps(results, indent=2) + "\n")
    tmp.replace(target)
    print(f"Checked five bundled inputs through {last} on {checked} UTC")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--through", type=date.fromisoformat, help="Required last trading date, YYYY-MM-DD")
    plt.show = lambda: None
    build(parser.parse_args().through)
