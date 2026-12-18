"""Plotly figures styled to match the extension."""

from __future__ import annotations

import pandas as pd
import plotly.graph_objects as go

from .data import CATEGORY_ORDER, format_hours

# Same category colors as the extension's dark theme (checked for color-vision deficiency).
CATEGORY_COLORS = {
    "Productive": "#00a888",
    "Social": "#338ced",
    "Entertainment": "#e76624",
    "Uncategorized": "#7b8194",
}
ACCENT = "#8b90ff"
TEXT = "#e8eaf0"
TEXT_2 = "#9aa1b2"
GRID = "#2a2f3d"
SURFACE = "#171a23"


def _layout(fig: go.Figure, height: int = 320, legend: bool = True) -> go.Figure:
    fig.update_layout(
        height=height,
        margin=dict(l=8, r=8, t=8, b=8),
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        font=dict(color=TEXT_2, size=12),
        showlegend=legend,
        legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="left", x=0, traceorder="normal", font=dict(color=TEXT_2)),
        hoverlabel=dict(bgcolor="#282d3c", bordercolor=GRID, font=dict(color=TEXT)),
        bargap=0.35,
    )
    fig.update_xaxes(showgrid=False, linecolor=GRID, tickfont=dict(color=TEXT_2), automargin=True)
    fig.update_yaxes(gridcolor=GRID, zeroline=False, tickfont=dict(color=TEXT_2), automargin=True)
    return fig


def daily_stacked(daily: pd.DataFrame) -> go.Figure:
    fig = go.Figure()
    for cat in CATEGORY_ORDER:
        if cat not in daily or daily[cat].sum() == 0:
            continue
        fig.add_bar(
            x=daily.index,
            y=daily[cat],
            name=cat,
            width=86_400_000 * 0.6,  # 60% of a day, so a few days still look like bars
            marker=dict(color=CATEGORY_COLORS[cat], line=dict(color=SURFACE, width=1)),
            customdata=[format_hours(v) for v in daily[cat]],
            hovertemplate="%{x|%a, %b %d}<br>" + cat + ": %{customdata}<extra></extra>",
        )
    fig.update_layout(barmode="stack", barcornerradius=4)
    fig.update_yaxes(title=dict(text="Hours", font=dict(color=TEXT_2)))
    fig = _layout(fig)
    fig.update_layout(legend_traceorder="normal")
    return fig


def category_donut(df: pd.DataFrame) -> go.Figure:
    by_cat = df.groupby("category")["hours"].sum().reindex(CATEGORY_ORDER).dropna()
    by_cat = by_cat[by_cat > 0]
    total = by_cat.sum()
    fig = go.Figure(
        go.Pie(
            labels=by_cat.index,
            values=by_cat.values,
            hole=0.68,
            sort=False,
            direction="clockwise",
            marker=dict(colors=[CATEGORY_COLORS[c] for c in by_cat.index], line=dict(color=SURFACE, width=2)),
            customdata=[format_hours(v) for v in by_cat.values],
            texttemplate="%{percent:.0%}",
            textfont=dict(color="#ffffff", size=12),
            hovertemplate="%{label}: %{customdata} (%{percent:.0%})<extra></extra>",
        )
    )
    fig.add_annotation(text=f"<b>{format_hours(total)}</b><br><span style='font-size:12px;color:{TEXT_2}'>total</span>",
                       showarrow=False, font=dict(size=20, color=TEXT))
    fig = _layout(fig, legend=True)
    fig.update_layout(legend=dict(orientation="v", y=0.5, yanchor="middle", x=1.02, xanchor="left"))
    return fig


def top_sites_bar(sites: pd.DataFrame) -> go.Figure:
    sites = sites.iloc[::-1]  # largest at the top
    fig = go.Figure(
        go.Bar(
            x=sites["hours"],
            y=sites["domain"],
            orientation="h",
            marker=dict(color=[CATEGORY_COLORS.get(c, CATEGORY_COLORS["Uncategorized"]) for c in sites["category"]]),
            customdata=list(zip(sites["category"], [format_hours(v) for v in sites["hours"]])),
            text=[format_hours(v) for v in sites["hours"]],
            textposition="outside",
            textfont=dict(color=TEXT_2),
            cliponaxis=False,
            hovertemplate="%{y}<br>%{customdata[0]} · %{customdata[1]}<extra></extra>",
        )
    )
    fig.update_layout(barcornerradius=4)
    fig = _layout(fig, height=max(240, 34 * len(sites)), legend=False)
    fig.update_xaxes(showticklabels=False, showgrid=False)
    fig.update_yaxes(showgrid=False, tickfont=dict(color=TEXT))
    fig.update_layout(margin=dict(l=8, r=56, t=8, b=8))
    return fig


def weekday_bar(avg: pd.Series) -> go.Figure:
    fig = go.Figure(
        go.Bar(
            x=avg.index,
            y=avg.values,
            marker=dict(color=ACCENT),
            customdata=[format_hours(v) for v in avg.values],
            hovertemplate="%{x}: %{customdata} on average<extra></extra>",
        )
    )
    fig.update_layout(barcornerradius=4)
    fig = _layout(fig, height=260, legend=False)
    fig.update_yaxes(title=dict(text="Avg hours", font=dict(color=TEXT_2)))
    return fig
