"""Tests for the Streamlit app's data helpers. Run: python -m pytest tests/ (or python tests/test_streamlit_data.py)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "streamlit_app"))

from core.data import CsvError, daily_by_category, format_hours, load_csv, productivity_share  # noqa: E402

EXPORT = (
    b"date,domain,category,seconds,minutes\n"
    b"2026-12-16,github.com,Productive,3600,60.0\n"
    b"2026-12-18,youtube.com,Entertainment,1800,30.0\n"
    b"2026-12-18,x.com,Social,1800,30.0\n"
)


def test_load_and_summarise():
    df = load_csv(EXPORT)
    assert len(df) == 3
    assert productivity_share(df) == 0.5
    daily = daily_by_category(df)
    assert len(daily) == 3  # the missing day is filled with zeros
    assert daily.loc["2026-12-17"].sum() == 0


def test_rejects_other_csv():
    try:
        load_csv(b"name,age\nA,1\n")
    except CsvError:
        return
    raise AssertionError("expected CsvError")


def test_format_hours():
    assert format_hours(1.5) == "1h 30m"
    assert format_hours(2) == "2h"
    assert format_hours(0.25) == "15m"


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
    print("ok")
