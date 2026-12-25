"""Recalculate Table 1 in Andrew Y. Chen, https://arxiv.org/pdf/2206.15365v10#page=5.

Run python3 -m pip install openpyxl, then python3 chen_table1.py.
Pass a local copy of ez-table.xlsx to run offline. Use --json for the site data.
"""
import argparse
import hashlib
import io
import json
import math
from pathlib import Path
from urllib.request import urlopen

from openpyxl import load_workbook

REVISION = "c8d8ae080b8bb7835c3ab4454248a255fab27cd4"
URL = f"https://raw.githubusercontent.com/chenandrewy/mostly-true/{REVISION}/ez-table.xlsx"
SHA256 = "1be70049cc3ad39e218560fa3922f17286691d0812d6e3f51e71f7ef4ba9fc98"
SHEET = "ez-combined"

# Workbook row, study, printed input and printed upper bound in percent.
# The last two columns were transcribed from Table 1 of the November 2025 draft.
STUDIES = [
    (5, "Yan and Zheng (2017)", 20, 25),
    (9, "Chordia, Goyal and Saretto (2020)", 23, 22),
    (13, "Chen et al. (2025)", 20, 25),
    (20, "Green, Hand and Zhang (2013)", 5.1, 10),
    (22, "Chen and Zimmermann (2020)", 4.6, 11),
    (24, "Harvey, Liu and Zhu (2016)", 4.2, 12),
    (26, "McLean and Pontiff (2016)", 3.6, 18),
    (28, "Jensen, Kelly and Pedersen (2021)", 3.6, 18),
    (30, "Jacobs and Müller (2020)", 3.1, 32),
]


def bound(panel, value):
    # Equations (7) and (9). Return percentage points on a 0–100 scale.
    passing = value / 100 if panel == "A" else math.exp(-2 / (value - 2))
    return min(100, 5 / passing)


def reproduce(data):
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise ValueError("Workbook differs from the pinned version.")
    sheet = load_workbook(io.BytesIO(data), data_only=True)[SHEET]
    for row, study, printed, target in STUDIES:
        panel = "A" if row < 20 else "B"
        value = sheet[f"E{row}"].value
        expected = sheet[f"F{row}"].value
        result = bound(panel, value)
        if not math.isclose(result, expected, rel_tol=0, abs_tol=1e-10):
            raise ValueError(f"Calculated bound differs from F{row}")
        if round(result) != target:
            raise ValueError(f"Rounded result differs from Table 1 for {study}")
        yield dict(row=row, study=study, panel=panel, workbook=value, printed=printed,
                   target=target, calculated=result, fromPrint=bound(panel, printed))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", nargs="?", type=Path)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    if args.workbook:
        data = args.workbook.read_bytes()
    else:
        with urlopen(URL, timeout=30) as response:
            data = response.read()
    rows = list(reproduce(data))
    if args.json:
        print(json.dumps(dict(source=URL, sha256=SHA256, sheet=SHEET, rows=rows),
                         indent=2, ensure_ascii=False))
        return
    print("Cell   Workbook  Print input  Table 1   Study (bounds in percent)")
    for r in rows:
        print(f"E{r['row']:<3} {r['calculated']:>9.3f} {r['fromPrint']:>12.3f}"
              f" {r['target']:>8}   {r['study']}")
    for key in ("calculated", "fromPrint"):
        matches = sum(round(r[key]) == r["target"] for r in rows)
        print(f"{key} matches {matches} of {len(rows)} rounded bounds")


if __name__ == "__main__":
    main()
