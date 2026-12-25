"""Compare Koijen and Levy's Table 7 regressions and a separate fictional trade.
https://bfi.uchicago.edu/wp-content/uploads/2026/07/BFI_WP_2026-100.pdf#page=37
Run python3 earnings_clock.py --entry 106
"""
import argparse
from decimal import Decimal

# R-squared, in column order. These summarize 817 observations in the late sample.
FIT = [Decimal(x) for x in ("0.103", "0.141", "0.137", "0.171")]


def compare(start, end):
    change = 100 * (FIT[end - 1] - FIT[start - 1])
    print(f"Columns {start} to {end}: {change:.1f} percentage points")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--entry", type=Decimal, default=Decimal(106))
    args = parser.parse_args()
    if not args.entry.is_finite() or args.entry <= 0:
        parser.error("Entry must be a positive, finite price")
    for pair in [(1, 3), (2, 4), (1, 2), (3, 4), (1, 4)]:
        compare(*pair)
    # Illustrative prices, no market adjustment or fees.
    close = Decimal(105)
    print(f"Close to close: {(close / 100 - 1) * 100:.2f}%")
    print(f"Entry to close: {(close / args.entry - 1) * 100:.2f}%")
