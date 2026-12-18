"""Custom CSS so the Streamlit app looks like the extension."""

CSS = """
<style>
  .block-container { padding-top: 2.2rem; max-width: 1100px; }
  h1, h2, h3 { letter-spacing: -0.01em; }

  .hero { display: flex; align-items: center; gap: 18px; margin-bottom: 4px; }
  .hero img { width: 64px; height: 64px; border-radius: 14px; }
  .hero h1 { margin: 0; padding: 0; font-size: 2.1rem; }
  .hero p { margin: 2px 0 0; color: #9aa1b2; font-size: 1.05rem; }

  .pill {
    display: inline-block; padding: 3px 10px; margin: 6px 6px 0 0;
    border-radius: 99px; font-size: 12.5px;
    background: rgba(139,144,255,0.14); color: #8b90ff;
  }

  .feature-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 8px 0 4px; }
  .feature {
    background: #171a23; border: 1px solid #2a2f3d; border-radius: 12px;
    padding: 16px 18px;
  }
  .feature .icon { font-size: 20px; line-height: 1; }
  .feature h4 { margin: 10px 0 4px; font-size: 15px; color: #e8eaf0; padding: 0; }
  .feature p { margin: 0; color: #9aa1b2; font-size: 13.5px; line-height: 1.5; }

  .steps { counter-reset: step; list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .steps li {
    counter-increment: step; position: relative; padding: 12px 16px 12px 52px;
    background: #171a23; border: 1px solid #2a2f3d; border-radius: 12px; color: #e8eaf0;
  }
  .steps li::before {
    content: counter(step); position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
    width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center;
    background: rgba(139,144,255,0.14); color: #8b90ff; font-weight: 600; font-size: 13px;
  }
  .steps code { background: #1f2330; padding: 1px 6px; border-radius: 5px; color: #e8eaf0; }

  .sample-note {
    padding: 8px 12px; border-radius: 8px; font-size: 13px;
    background: rgba(242,180,67,0.12); color: #f2b443; margin-bottom: 8px;
  }
  .insight {
    padding: 10px 14px; border-left: 3px solid #8b90ff; background: #171a23;
    border-radius: 0 8px 8px 0; margin-bottom: 8px; color: #e8eaf0; font-size: 14px;
  }

  [data-testid="stMetric"] {
    background: #171a23; border: 1px solid #2a2f3d; border-radius: 12px; padding: 12px 16px;
  }
  [data-testid="stMetricLabel"] p { color: #9aa1b2; }
  [data-testid="stImage"] img { border-radius: 12px; border: 1px solid #2a2f3d; }
  .stTabs [data-baseweb="tab-list"] { gap: 6px; }
  .stTabs [data-baseweb="tab"] { padding: 8px 16px; }
  footer { visibility: hidden; }

  @media (max-width: 800px) { .feature-grid { grid-template-columns: 1fr; } }
</style>
"""
