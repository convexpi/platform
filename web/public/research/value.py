# Value (HML) from the six underlying portfolios.
# Fama & French build HML from 6 portfolios sorted on size and book-to-market.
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

# HML = (avg of the two VALUE corners) - (avg of the two GROWTH corners)
HML = 0.5*(p["SMALL HiBM"] + p["BIG HiBM"]) - 0.5*(p["SMALL LoBM"] + p["BIG LoBM"])

# Does our recomputed factor match the published one?
ff = pd.read_csv(open_url("/data/ff_factors_daily.csv"))
ff["date"] = pd.to_datetime(ff["date"], format="%Y%m%d"); ff = ff.set_index("date")/100
print("correlation with published HML:", round(HML.corr(ff["HML"]), 4))

# Compare periods around a chosen year.
returns = HML
split_year = 1993
yrs = HML.index.year
ins, oos = HML[yrs < split_year], HML[yrs >= split_year]
sharpe = lambda x: np.sqrt(252) * x.mean() / x.std()
print(f"Sharpe before {split_year}: {sharpe(ins):.2f}    Sharpe from {split_year}: {sharpe(oos):.2f}")
print(f"decay: {1 - sharpe(oos)/sharpe(ins):.0%}")

(1 + HML).cumprod().plot(logy=True, figsize=(8, 4), title="HML — recomputed from 6 portfolios")
plt.axvline(pd.Timestamp(f"{split_year}-01-01"), color="crimson", ls="--", label=f"Split {split_year}")
plt.legend(); plt.tight_layout(); plt.show()
