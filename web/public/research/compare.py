"""Check a ConvexPi matched-month CSV offline with Python 3.10 or later."""
import csv
import math
import statistics as stats
import sys
from pathlib import Path


def sharpe(values):
    sd = stats.stdev(values)
    return math.sqrt(12) * stats.mean(values) / sd if sd else None


def check(path):
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.reader(file)
        date, left, right = next(reader)
        if date != "month" or left == right:
            raise ValueError("Expected two different portfolios")
        labels, a, b = [], [], []
        previous = None
        for label, x, y in reader:
            year, month = map(int, label.split("-"))
            period = year * 12 + month
            if not 1 <= month <= 12 or (previous is not None and period != previous + 1):
                raise ValueError(f"Missing or unordered month at {label}")
            previous = period
            labels.append(label)
            a.append(float(x))
            b.append(float(y))
    if len(labels) < 36 or not all(map(math.isfinite, a + b)):
        raise ValueError("Expected at least 36 complete months of decimal returns")
    print(labels[0], "through", labels[-1], "months", len(labels))
    for name, values in [(left, a), (right, b)]:
        print(name, "gross Sharpe", sharpe(values))
    if stats.stdev(a) and stats.stdev(b):
        print("Pearson correlation", stats.correlation(a, b))
    print("Opposite signs", sum(x * y < 0 for x, y in zip(a, b)))
    print("Ending month, trailing 36-month Sharpe A and B")
    for i in range(36, len(labels) + 1):
        print(labels[i - 1], sharpe(a[i - 36:i]), sharpe(b[i - 36:i]))


if __name__ == "__main__":
    check(Path(sys.argv[1] if len(sys.argv) > 1 else "comparison.csv"))
