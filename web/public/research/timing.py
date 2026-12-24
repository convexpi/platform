"""Industry timing exercise v1. Save the CSV next to this file and run python timing.py."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path

import numpy as np
import pandas as pd

PANEL = "ff_12industry_daily.csv"
EXPECTED = "61ed6331de237d291fb007e35b8d936dcb84b85fca67f44b35e7b63eaef3c905"


def compare(path):
    raw = path.read_bytes()
    if sha256(raw).hexdigest() != EXPECTED:
        raise ValueError("Input differs from the April 2026 panel for exercise v1.")
    panel = pd.read_csv(BytesIO(raw))
    dates = pd.to_datetime(panel.pop("date").astype(str), format="%Y%m%d")
    panel = panel.set_index(dates) / 100
    # Rank the preceding 11 completed months. The month ending at the signal is skipped.
    months = (1 + panel).resample(pd.offsets.MonthEnd()).prod()
    score = months.shift(1).rolling(11).apply(np.prod, raw=True)
    ranks = score.rank(axis=1, method="first")
    targets = ((ranks > 9).astype(float) - (ranks <= 3).astype(float)) / 3
    daily = panel.loc["1999-01-01":]
    # A moves one monthly row, then carries it forward on the trading calendar.
    # B takes the latest target whose date strictly precedes today's session.
    a = targets.shift(1).reindex(daily.index, method="ffill")
    b = targets.reindex(daily.index - pd.Timedelta(days=1), method="ffill")
    b.index = daily.index
    result = pd.DataFrame({"monthly": (daily * a).sum(axis=1),
                           "session": (daily * b).sum(axis=1)})
    signals = targets.index.to_series()
    result["monthly_signal"] = signals.shift(1).reindex(daily.index, method="ffill")
    result["session_signal"] = signals.reindex(daily.index - pd.Timedelta(days=1), method="ffill").to_numpy()
    result["different_holdings"] = (a != b).any(axis=1)
    result["different_returns"] = ~np.isclose(result.monthly, result.session, atol=1e-8, rtol=1e-5)
    return result, a, b


def main():
    directory = Path(__file__).resolve().parent
    path = directory / PANEL
    if not path.exists():
        path = directory.parent / "data" / PANEL
    result, a, b = compare(path)
    print(f"Exercise v1 | {result.index[0].date()} to {result.index[-1].date()} | {len(result)} days")
    for key in ["monthly", "session"]:
        r = result[key]
        print(f"{key} gross Sharpe = {np.sqrt(252) * r.mean() / r.std():.6f}")
    print("Different returns", result.different_returns.sum())
    print("Different holdings", result.different_holdings.sum())
    for day in ["2000-04-28", "2000-05-01", "2000-05-30", "2000-05-31", "2000-06-01"]:
        print(day)
        for label, book in [("monthly", a), ("session", b)]:
            weights = book.loc[day]
            signal = result.loc[day, label + "_signal"]
            print(label, "signal", signal.date(), "short", *weights[weights < 0].index, f"{result.loc[day, label]:.4%}")


if __name__ == "__main__":
    main()
