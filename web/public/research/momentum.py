# Momentum (WML) — RECONSTRUCTED from the 6 size×prior-return portfolios.
import pandas as pd, numpy as np, matplotlib.pyplot as plt
# In the browser, use the site files. Locally, run from the downloaded
# research/ directory with the same CSVs in the adjacent data/ directory.
try:
    from pyodide.http import open_url
except ImportError:
    from pathlib import Path
    def open_url(path):
        return Path(__file__).resolve().parents[1] / path.lstrip("/")

p = pd.read_csv(open_url("/data/ff_6_size_mom_daily.csv"))
p["date"] = pd.to_datetime(p["date"], format="%Y%m%d")
p = (p.set_index("date") / 100).dropna()

# WML = (avg of the two WINNER corners) - (avg of the two LOSER corners)
WML = 0.5*(p["SMALL HiPRIOR"] + p["BIG HiPRIOR"]) - 0.5*(p["SMALL LoPRIOR"] + p["BIG LoPRIOR"])

mm = pd.read_csv(open_url("/data/ff_momentum_daily.csv"))
mm["date"] = pd.to_datetime(mm["date"], format="%Y%m%d"); mm = mm.set_index("date")/100
print("correlation with published Mom:", round(WML.corr(mm["Mom"]), 4))

returns = WML
split_year = 1993
yrs = WML.index.year
ins, oos = WML[yrs < split_year], WML[yrs >= split_year]
sharpe = lambda x: np.sqrt(252) * x.mean() / x.std()
print(f"Sharpe before {split_year}: {sharpe(ins):.2f}    Sharpe from {split_year}: {sharpe(oos):.2f}")

(1 + WML).cumprod().plot(logy=True, figsize=(8, 4), title="WML — recomputed from 6 portfolios")
plt.axvline(pd.Timestamp(f"{split_year}-01-01"), color="crimson", ls="--", label=f"Split {split_year}")
plt.legend(); plt.tight_layout(); plt.show()
