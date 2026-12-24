# Industry momentum — actually FORM the portfolio: rank, go long/short, rebalance.
# (Moskowitz & Grinblatt 1999, here on the 12 Ken-French industry portfolios.)
import pandas as pd, numpy as np, matplotlib.pyplot as plt
# In the browser, use the site files. Locally, run from the downloaded
# research/ directory with the same CSVs in the adjacent data/ directory.
try:
    from pyodide.http import open_url
except ImportError:
    from pathlib import Path
    def open_url(path):
        return Path(__file__).resolve().parents[1] / path.lstrip("/")

ind = pd.read_csv(open_url("/data/ff_12industry_daily.csv"))
ind["date"] = pd.to_datetime(ind["date"], format="%Y%m%d")
ind = (ind.set_index("date") / 100).dropna()

# Monthly returns, then a trailing 12-month signal that skips the most recent month.
m = (1 + ind).resample(pd.offsets.MonthEnd()).prod() - 1
sig = (1 + m).rolling(12).apply(np.prod, raw=True) / (1 + m).rolling(1).apply(np.prod, raw=True) - 1

# Each month: long the top-3 industries, short the bottom-3 (equal weight).
w = pd.DataFrame(0.0, index=sig.index, columns=sig.columns)
for dt, row in sig.dropna(how="all").iterrows():
    r = row.dropna()
    if len(r) < 6: continue
    order = r.sort_values()
    w.loc[dt, order.index[-3:]] =  1/3   # winners
    w.loc[dt, order.index[:3]]  = -1/3   # losers
# Use the most recent signal strictly before each trading date, including
# calendar month ends that fell on a weekend. No extra monthly shift.
positions = w.index.searchsorted(ind.index, side="left") - 1
active = positions >= 0
daily = ind.loc[active]
held = pd.DataFrame(w.to_numpy()[positions[active]], index=daily.index, columns=w.columns)
gross = (daily * held).sum(axis=1)
turnover = held.diff().abs().sum(axis=1)
cost_bps = 0  # Try 10. Charge each unit of absolute target-weight change.
strat = gross - turnover * cost_bps / 10000

returns = strat
split_year = 1999
yrs = strat.index.year
ins, oos = strat[yrs < split_year], strat[yrs >= split_year]
sharpe = lambda x: np.sqrt(252) * x.mean() / x.std()
print(f"Sharpe before {split_year}: {sharpe(ins):.2f}    Sharpe from {split_year}: {sharpe(oos):.2f}")

(1 + strat).cumprod().plot(logy=True, figsize=(8, 4), title="Industry momentum — formed from 12 industries")
plt.axvline(pd.Timestamp(f"{split_year}-01-01"), color="crimson", ls="--", label=f"Split {split_year}")
plt.legend(); plt.tight_layout(); plt.show()
