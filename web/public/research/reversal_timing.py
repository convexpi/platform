"""Count formation/holding pairs in Asymmetric Reversals (22 September 2026).
Appendix C, equations C.7 to C.9, and the 21-day example on pages 35–36.
https://www.kentdaniel.net/papers/unpublished/BCD_20260922.pdf#page=74

Run python3 reversal_timing.py > weights.csv
Use --window adjacent or --window symmetric for the two comparisons.
"""
import argparse
from collections import Counter
import csv
import sys

WINDOWS = {"paper": (20, 1), "adjacent": (20, 0), "symmetric": (21, 0)}


def weights(window):
    length, gap = WINDOWS[window]
    start = length + gap + 1
    counts = Counter(t - d for d in range(1, length + 1) for t in range(start, start + 21))
    for lag in range(1, 42):
        n = counts[lag]
        if window == "paper":
            expected = lag - 1 if lag <= 21 else 42 - lag
            if n != expected:
                raise ValueError(f"Lag {lag} disagrees with equation C.9")
        yield [lag, n, f"{n / length:.6f}", f"{100 * n / (length * 21):.6f}"]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--window", choices=WINDOWS, default="paper")
    args = parser.parse_args()
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(["lag_days", "pairs", "coefficient_weight", "share_percent"])
    writer.writerows(weights(args.window))
