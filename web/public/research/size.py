# Size (SMB) — RECONSTRUCTED from the 6 size×B/M portfolios.
import pandas as pd, numpy as np, matplotlib.pyplot as plt
# In the browser, use the site files. Locally, run from the downloaded
# research/ directory with the same CSVs in the adjacent data/ directory.
try:
    from pyodide.http import open_url
except ImportError:
    from pathlib import Path
    def open_url(path):
        return Path(__file__).resolve().parents[1] / path.lstrip("/")

p = pd.read_csv(open_url("/data/ff_6_size_bm_daily.csv"))
p["date"] = pd.to_datetime(p["date"], format="%Y%m%d")
p = (p.set_index("date") / 100).dropna()

# SMB = (avg of the 3 SMALL portfolios) - (avg of the 3 BIG portfolios)
small = p[["SMALL LoBM", "ME1 BM2", "SMALL HiBM"]].mean(axis=1)
big   = p[["BIG LoBM",   "ME2 BM2", "BIG HiBM"]].mean(axis=1)
SMB = small - big

ff = pd.read_csv(open_url("/data/ff_factors_daily.csv"))
ff["date"] = pd.to_datetime(ff["date"], format="%Y%m%d"); ff = ff.set_index("date")/100
print("correlation with published SMB:", round(SMB.corr(ff["SMB"]), 4))

returns = SMB
split_year = 1981
yrs = SMB.index.year
ins, oos = SMB[yrs < split_year], SMB[yrs >= split_year]
sharpe = lambda x: np.sqrt(252) * x.mean() / x.std()
print(f"Sharpe before {split_year}: {sharpe(ins):.2f}    Sharpe from {split_year}: {sharpe(oos):.2f}")

(1 + SMB).cumprod().plot(logy=True, figsize=(8, 4), title="SMB — recomputed from 6 portfolios")
plt.axvline(pd.Timestamp(f"{split_year}-01-01"), color="crimson", ls="--", label=f"Split {split_year}")
plt.legend(); plt.tight_layout(); plt.show()
