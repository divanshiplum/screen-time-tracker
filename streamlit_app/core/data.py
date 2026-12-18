"""Loading, cleaning and summarising the extension's CSV export."""

from __future__ import annotations

import io

import numpy as np
import pandas as pd

CATEGORY_ORDER = ["Productive", "Social", "Entertainment", "Uncategorized"]
REQUIRED_COLUMNS = {"date", "domain", "seconds"}
WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


class CsvError(ValueError):
    """Raised when an uploaded file is not a Screen Time Tracker export."""


def load_csv(file) -> pd.DataFrame:
    """Reads an export (path, bytes or file-like) into a clean DataFrame."""
    if isinstance(file, (bytes, bytearray)):
        file = io.BytesIO(file)
    try:
        df = pd.read_csv(file)
    except Exception as exc:  # pandas raises several error types
        raise CsvError(f"Could not read the file as CSV ({exc}).") from exc

    df.columns = [str(c).strip().lower() for c in df.columns]
    missing = REQUIRED_COLUMNS - set(df.columns)
    if missing:
        raise CsvError(
            "This doesn't look like a Screen Time Tracker export. "
            f"Missing column(s): {', '.join(sorted(missing))}."
        )

    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    df["seconds"] = pd.to_numeric(df["seconds"], errors="coerce")
    df["domain"] = df["domain"].astype(str).str.strip().str.lower()
    if "category" not in df.columns:
        df["category"] = "Uncategorized"
    df["category"] = df["category"].fillna("Uncategorized").astype(str)
    df.loc[~df["category"].isin(CATEGORY_ORDER), "category"] = "Uncategorized"

    df = df.dropna(subset=["date", "seconds"])
    df = df[df["seconds"] > 0]
    if df.empty:
        raise CsvError("The file has no rows with time in them.")

    df["hours"] = df["seconds"] / 3600
    df["weekday"] = pd.Categorical(df["date"].dt.strftime("%a"), categories=WEEKDAYS, ordered=True)
    return df[["date", "domain", "category", "seconds", "hours", "weekday"]].sort_values("date")


def sample_data(days: int = 30, seed: int = 7) -> pd.DataFrame:
    """Generated example data so people can try the dashboard without an export."""
    rng = np.random.default_rng(seed)
    sites = {
        "github.com": ("Productive", 5400),
        "docs.google.com": ("Productive", 1800),
        "stackoverflow.com": ("Productive", 1500),
        "leetcode.com": ("Productive", 1300),
        "mail.google.com": ("Productive", 1100),
        "youtube.com": ("Entertainment", 2700),
        "netflix.com": ("Entertainment", 1600),
        "reddit.com": ("Social", 1500),
        "x.com": ("Social", 900),
        "news.ycombinator.com": ("Uncategorized", 800),
    }
    end = pd.Timestamp.today().normalize()
    rows = []
    for i in range(days):
        day = end - pd.Timedelta(days=i)
        weekend = day.weekday() >= 5
        for domain, (cat, base) in sites.items():
            if rng.random() < 0.15:
                continue
            f = 0.4 + rng.random() * 0.9
            if weekend and cat == "Productive":
                f *= 0.3
            if weekend and cat in ("Entertainment", "Social"):
                f *= 1.6
            rows.append({"date": day.strftime("%Y-%m-%d"), "domain": domain, "category": cat,
                         "seconds": int(base * f)})
    csv = pd.DataFrame(rows).to_csv(index=False).encode()
    return load_csv(csv)


def daily_by_category(df: pd.DataFrame) -> pd.DataFrame:
    """Hours per day per category, with missing days filled with zero."""
    days = pd.date_range(df["date"].min(), df["date"].max(), freq="D")
    pivot = (
        df.pivot_table(index="date", columns="category", values="hours", aggfunc="sum", observed=True)
        .reindex(days, fill_value=0)
        .reindex(columns=CATEGORY_ORDER, fill_value=0)
        .fillna(0)
    )
    pivot.index.name = "date"
    return pivot


def top_sites(df: pd.DataFrame, n: int = 10) -> pd.DataFrame:
    out = (
        df.groupby(["domain", "category"], as_index=False)["hours"].sum()
        .sort_values("hours", ascending=False)
        .head(n)
    )
    return out


def weekday_average(df: pd.DataFrame) -> pd.Series:
    """Average hours per weekday, counting only days that appear in the data range."""
    daily = df.groupby("date")["hours"].sum()
    days = pd.date_range(df["date"].min(), df["date"].max(), freq="D")
    daily = daily.reindex(days, fill_value=0)
    return daily.groupby(daily.index.strftime("%a")).mean().reindex(WEEKDAYS).fillna(0)


def productivity_share(df: pd.DataFrame) -> float | None:
    """Productive time as a share of categorised time, like the extension's score."""
    by_cat = df.groupby("category")["seconds"].sum()
    scored = sum(by_cat.get(c, 0) for c in ("Productive", "Social", "Entertainment"))
    if scored == 0:
        return None
    return float(by_cat.get("Productive", 0) / scored)


def format_hours(hours: float) -> str:
    minutes = int(round(hours * 60))
    h, m = divmod(minutes, 60)
    if h and m:
        return f"{h}h {m}m"
    if h:
        return f"{h}h"
    return f"{m}m"


def insights(df: pd.DataFrame) -> list[str]:
    """A few plain-language observations about the data."""
    notes: list[str] = []
    daily = df.groupby("date")["hours"].sum()
    days = pd.date_range(df["date"].min(), df["date"].max(), freq="D")
    daily = daily.reindex(days, fill_value=0)

    top = df.groupby("domain")["hours"].sum().sort_values(ascending=False)
    if not top.empty:
        share = top.iloc[0] / top.sum()
        notes.append(f"<b>{top.index[0]}</b> is your most-used site, at {share:.0%} of all tracked time.")

    weekend = daily[daily.index.weekday >= 5]
    weekday = daily[daily.index.weekday < 5]
    if len(weekend) and len(weekday) and weekday.mean() > 0:
        diff = weekend.mean() / weekday.mean() - 1
        word = "more" if diff > 0 else "less"
        notes.append(f"On weekends you browse {abs(diff):.0%} {word} than on weekdays.")

    if len(daily) >= 14:
        last, prev = daily.iloc[-7:].sum(), daily.iloc[-14:-7].sum()
        if prev > 0:
            change = last / prev - 1
            word = "up" if change > 0 else "down"
            notes.append(f"Your last 7 days are {word} {abs(change):.0%} compared with the 7 days before.")

    by_cat = df.groupby("category")["hours"].sum()
    distracting = by_cat.get("Social", 0) + by_cat.get("Entertainment", 0)
    if distracting > 0 and len(daily):
        notes.append(f"Social and entertainment sites take about {format_hours(distracting / len(daily))} a day.")
    return notes
