"""Check study timing on the bundled data. Add the replications checkout to PYTHONPATH for parity."""
from importlib.util import find_spec
import runpy
import unittest
from unittest.mock import patch

import numpy as np
import pandas as pd

from research_snapshot import PUBLIC, plt


class IndustryStudy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with patch.object(plt, "show"):
            cls.study = runpy.run_path(str(PUBLIC / "research" / "industry.py"))
        plt.close("all")

    def test_trade_on_first_session_after_month_end(self):
        held, weights = self.study["held"], self.study["w"]
        # Friday, Sunday and Wednesday closes, respectively.
        for month_end, prior, following in [
            ("1999-12-31", "1999-12-31", "2000-01-03"),
            ("2000-04-30", "2000-04-28", "2000-05-01"),
            ("2000-05-31", "2000-05-31", "2000-06-01"),
        ]:
            with self.subTest(month_end=month_end):
                previous = pd.Timestamp(month_end) - pd.offsets.MonthEnd()
                np.testing.assert_array_equal(held.loc[prior], weights.loc[previous])
                np.testing.assert_array_equal(held.loc[following], weights.loc[month_end])
                delta = (weights.loc[month_end] - weights.loc[previous]).abs().sum()
                self.assertAlmostEqual(self.study["turnover"].loc[following], delta)
                self.assertEqual(self.study["turnover"].loc[prior], 0)

    def test_timing_exercise_against_the_two_execution_rules(self):
        compare = runpy.run_path(str(PUBLIC / "research" / "timing.py"))["compare"]
        result, monthly, session = compare(PUBLIC / "data" / "ff_12industry_daily.csv")
        index = result.index
        prior = self.study["w"].shift(1).reindex(index, method="ffill")
        pd.testing.assert_frame_equal(monthly, prior)
        pd.testing.assert_frame_equal(session, self.study["held"].loc[index])
        pd.testing.assert_series_equal(result.session, self.study["gross"].loc[index], check_names=False)
        self.assertEqual(result.loc["2000-05-01", "monthly_signal"], pd.Timestamp("2000-03-31"))
        self.assertEqual(result.loc["2000-05-01", "session_signal"], pd.Timestamp("2000-04-30"))
        self.assertEqual(len(result), 6873)
        self.assertEqual(result.different_holdings.sum(), 5582)
        self.assertEqual(result.different_returns.sum(), 5562)
        self.assertAlmostEqual(self.study["sharpe"](result.monthly), 0.308564796512)
        self.assertAlmostEqual(self.study["sharpe"](result.session), 0.371812649630)

    @unittest.skipUnless(find_spec("replications"), "add the replications checkout to PYTHONPATH")
    def test_replication_parity_on_same_input(self):
        from replications import all_replications, data

        model = all_replications()["moskowitz_grinblatt_industry_momentum"]
        with patch.object(data, "kenfrench", return_value=self.study["ind"]):
            reference = model.build()
            weights = model.weights()
        pd.testing.assert_frame_equal(weights, self.study["w"], atol=1e-10, rtol=0)
        pd.testing.assert_series_equal(reference, self.study["returns"], atol=1e-10, rtol=0)


class SourceCoverage(unittest.TestCase):
    def test_all_inputs_reach_declared_end(self):
        from datetime import date
        from research_snapshot import check_inputs
        with self.assertRaisesRegex(ValueError, "expected through"):
            check_inputs(PUBLIC / "data", date(2100, 1, 1))

    def test_rejects_a_missing_session_even_when_end_matches(self):
        from datetime import date
        from research_snapshot import check_inputs
        full = pd.DataFrame({"date": [19260701, 19260702, 19260703], "returns": [1, 2, 3]})
        with patch.object(pd, "read_csv", side_effect=[full.copy(), full.drop(index=1)]):
            with self.assertRaisesRegex(ValueError, "ff_12industry_daily.csv does not match"):
                check_inputs(PUBLIC / "data", date(1926, 7, 3))
