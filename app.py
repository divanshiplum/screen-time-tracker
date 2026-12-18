"""Screen Time Tracker on Streamlit.

Two tabs:
  - Extension: what the Chrome extension does, screenshots, install steps and a download.
  - Dashboard: upload the extension's CSV export and explore it with interactive charts.

Run locally:  streamlit run app.py
"""

from __future__ import annotations

import base64
from pathlib import Path

import pandas as pd
import streamlit as st

from streamlit_app.core import charts
from streamlit_app.core.data import (
    CATEGORY_ORDER,
    CsvError,
    daily_by_category,
    format_hours,
    insights,
    load_csv,
    productivity_share,
    sample_data,
    top_sites,
    weekday_average,
)
from streamlit_app.core.package import ROOT, build_extension_zip, extension_version
from streamlit_app.core.style import CSS

REPO_URL = "https://github.com/divanshiplum/screen-time-tracker"
ICON = ROOT / "assets" / "icons" / "icon128.png"
SHOTS = ROOT / "docs" / "screenshots"

st.set_page_config(
    page_title="Screen Time Tracker",
    page_icon=str(ICON),
    layout="wide",
    initial_sidebar_state="collapsed",
)
st.markdown(CSS, unsafe_allow_html=True)


@st.cache_data
def icon_data_uri() -> str:
    return "data:image/png;base64," + base64.b64encode(ICON.read_bytes()).decode()


@st.cache_data
def extension_zip() -> bytes:
    return build_extension_zip()


def hero() -> None:
    st.markdown(
        f"""
        <div class="hero">
          <img src="{icon_data_uri()}" alt="" />
          <div>
            <h1>Screen Time Tracker</h1>
            <p>See where your browsing time goes. Private, on-device, and free.</p>
          </div>
        </div>
        <span class="pill">Chrome extension</span><span class="pill">Manifest V3</span>
        <span class="pill">No accounts, no servers</span><span class="pill">v{extension_version()}</span>
        """,
        unsafe_allow_html=True,
    )


# ---------------------------------------------------------------- showcase tab

FEATURES = [
    ("⏱️", "Automatic tracking", "Counts time on the active tab only, and pauses when you're idle or Chrome isn't focused."),
    ("📊", "Daily and weekly charts", "A category donut, top sites and a 7-day stacked chart, right in the toolbar popup."),
    ("🚦", "Daily limits", "Give a site a budget, like 30 minutes of YouTube, and get a calm block page when it's used up."),
    ("🗂️", "Categories", "Productive, Social and Entertainment, with a productivity score. Common sites come pre-sorted."),
    ("📁", "CSV export", "Download every day as a spreadsheet, then explore it in the Dashboard tab here."),
    ("🔒", "Private by design", "Everything stays in your browser's local storage. Nothing is ever sent anywhere."),
]


def showcase_tab() -> None:
    left, right = st.columns([3, 2], gap="large")
    with left:
        st.markdown(
            '<div class="feature-grid" style="grid-template-columns:repeat(2,1fr)">'
            + "".join(
                f'<div class="feature"><div class="icon">{i}</div><h4>{t}</h4><p>{d}</p></div>'
                for i, t, d in FEATURES
            )
            + "</div>",
            unsafe_allow_html=True,
        )
    with right:
        st.image(str(SHOTS / "popup-today-dark.png"), caption="The toolbar popup (sample data)", width=320)

    st.markdown("### Get the extension")
    dl, gh, _ = st.columns([1, 1, 2])
    with dl:
        st.download_button(
            "⬇  Download extension (.zip)",
            data=extension_zip(),
            file_name=f"screen-time-tracker-v{extension_version()}.zip",
            mime="application/zip",
            type="primary",
            use_container_width=True,
        )
    with gh:
        st.link_button("View source on GitHub", REPO_URL, use_container_width=True)

    st.markdown(
        """
        <ol class="steps">
          <li>Download the zip above and unzip it.</li>
          <li>Open <code>chrome://extensions</code> in Chrome, Edge, Brave or Arc.</li>
          <li>Turn on <b>Developer mode</b> in the top right corner.</li>
          <li>Click <b>Load unpacked</b> and choose the <code>screen-time-tracker</code> folder.</li>
          <li>Pin it from the puzzle-piece menu. Your time starts counting right away.</li>
        </ol>
        """,
        unsafe_allow_html=True,
    )

    st.markdown("### Screenshots")
    st.caption("All screenshots use sample data.")
    a, b = st.columns(2, gap="medium")
    a.image(str(SHOTS / "options-history.png"), caption="30-day history on the settings page")
    b.image(str(SHOTS / "options-limits.png"), caption="Daily limits per site")
    c, d = st.columns(2, gap="medium")
    c.image(str(SHOTS / "blocked.png"), caption="The block page when a limit is reached")
    d.image(str(SHOTS / "popup-week-light.png"), caption="Weekly view in light mode", width=300)

    st.markdown("### Permissions, and why")
    st.dataframe(
        pd.DataFrame(
            [
                ("tabs", "Read the active tab's URL to know which site you're on"),
                ("storage", "Save your time data and settings locally"),
                ("idle", "Pause tracking when you step away"),
                ("alarms", "Save progress every minute and clean up old data"),
                ("notifications", "Tell you when you hit a daily limit"),
                ("favicon", "Show site icons from Chrome's local cache"),
            ],
            columns=["Permission", "Why it's needed"],
        ),
        hide_index=True,
        use_container_width=True,
    )


# ---------------------------------------------------------------- dashboard tab


def dashboard_tab() -> None:
    st.markdown("Upload the CSV from the extension (**Settings → Your data → Download CSV**, or **Export CSV** in the popup). "
                "The file is processed in this session only and isn't saved.")

    uploaded = st.file_uploader("Screen time CSV", type=["csv"], label_visibility="collapsed")
    if uploaded is not None:
        try:
            df = load_csv(uploaded.getvalue())
        except CsvError as exc:
            st.error(str(exc))
            return
    else:
        df = sample_data()
        st.markdown(
            '<div class="sample-note">You are looking at generated sample data. '
            "Upload your own export above to see yours.</div>",
            unsafe_allow_html=True,
        )

    # Filters in one row above the charts.
    min_d, max_d = df["date"].min().date(), df["date"].max().date()
    f1, f2 = st.columns([2, 3])
    with f1:
        picked = st.date_input("Date range", value=(min_d, max_d), min_value=min_d, max_value=max_d)
    with f2:
        cats = st.multiselect("Categories", CATEGORY_ORDER, default=[c for c in CATEGORY_ORDER if c in set(df["category"])])
    if isinstance(picked, tuple) and len(picked) == 2:
        start, end = pd.Timestamp(picked[0]), pd.Timestamp(picked[1])
    else:
        start, end = pd.Timestamp(min_d), pd.Timestamp(max_d)
    view = df[(df["date"] >= start) & (df["date"] <= end) & (df["category"].isin(cats))]
    if view.empty:
        st.warning("Nothing matches these filters.")
        return

    n_days = (view["date"].max() - view["date"].min()).days + 1
    total = view["hours"].sum()
    daily_totals = view.groupby("date")["hours"].sum()
    share = productivity_share(view)

    m1, m2, m3, m4 = st.columns(4)
    m1.metric("Total time", format_hours(total))
    m2.metric("Daily average", format_hours(total / n_days))
    m3.metric("Productive share", "–" if share is None else f"{share:.0%}",
              help="Productive time as a share of categorized time, the same score the extension shows.")
    m4.metric(f"Busiest day ({format_hours(daily_totals.max())})", daily_totals.idxmax().strftime("%b %d"))

    st.markdown("#### Time per day")
    st.plotly_chart(charts.daily_stacked(daily_by_category(view)), use_container_width=True,
                    config={"displayModeBar": False}, theme=None)

    c1, c2 = st.columns([1, 1], gap="large")
    with c1:
        st.markdown("#### By category")
        st.plotly_chart(charts.category_donut(view), use_container_width=True, config={"displayModeBar": False}, theme=None)
    with c2:
        st.markdown("#### Average by weekday")
        st.plotly_chart(charts.weekday_bar(weekday_average(view)), use_container_width=True,
                        config={"displayModeBar": False}, theme=None)

    c3, c4 = st.columns([3, 2], gap="large")
    with c3:
        st.markdown("#### Top sites")
        st.plotly_chart(charts.top_sites_bar(top_sites(view, 10)), use_container_width=True,
                        config={"displayModeBar": False}, theme=None)
    with c4:
        st.markdown("#### Insights")
        for note in insights(view):
            st.markdown(f'<div class="insight">{note}</div>', unsafe_allow_html=True)

    with st.expander("Show all sites as a table"):
        table = (
            view.groupby(["domain", "category"], as_index=False)
            .agg(hours=("hours", "sum"), days=("date", "nunique"))
            .sort_values("hours", ascending=False)
        )
        table["time"] = table["hours"].map(format_hours)
        table["avg per active day"] = (table["hours"] / table["days"]).map(format_hours)
        st.dataframe(
            table[["domain", "category", "time", "days", "avg per active day"]],
            hide_index=True,
            use_container_width=True,
        )


# ---------------------------------------------------------------- page

hero()
tab_ext, tab_dash = st.tabs(["🧩  Extension", "📊  Dashboard"])
with tab_ext:
    showcase_tab()
with tab_dash:
    dashboard_tab()

st.divider()
st.caption(f"Screen Time Tracker · MIT licensed · [Source on GitHub]({REPO_URL})")
