<p align="center">
  <img src="assets/icons/icon128.png" width="88" alt="Screen Time Tracker icon" />
</p>

<h1 align="center">Screen Time Tracker</h1>

<p align="center">
  A privacy-friendly Chrome extension that shows where your browsing time goes, plus a Streamlit web app.<br />
  Daily and weekly charts, per-site limits, categories and CSV export. All data stays on your device.
</p>

<p align="center">
  <img src="docs/screenshots/popup-today-dark.png" width="300" alt="Today view in dark mode" />
  &nbsp;
  <img src="docs/screenshots/popup-week-light.png" width="300" alt="Weekly view in light mode" />
</p>

## Features

- **Automatic tracking.** Counts time on the active tab only. It pauses when you're idle, the screen is locked, or Chrome isn't focused.
- **Popup dashboard.** Today's total, a category donut, a productivity score, and your top sites with favicons.
- **Weekly view.** A stacked bar chart of the last 7 days by category, with hover details.
- **30-day history.** A larger chart on the settings page, with a table view.
- **Daily limits.** Set a budget per site, like 30 minutes of YouTube. You get a notification and a calm block page when it's used up, with a "5 more minutes" option.
- **Categories.** Productive, Social, Entertainment and Uncategorized. Common sites come pre-sorted and you can re-sort any site.
- **CSV export.** One row per site per day, ready for a spreadsheet.
- **Light and dark themes.** Follows your system setting.
- **Private by design.** No accounts, no servers, no analytics. Everything lives in `chrome.storage.local`.

## Screenshots

| Settings and history | Daily limits | Block page |
| --- | --- | --- |
| ![History](docs/screenshots/options-history.png) | ![Limits](docs/screenshots/options-limits.png) | ![Blocked](docs/screenshots/blocked.png) |

_Screenshots use sample data._

## Web app (Streamlit)

The repo also includes a Streamlit app ([`app.py`](app.py), with helpers in [`streamlit_app/`](streamlit_app)) with two tabs:

- **Extension:** features, screenshots, install steps and a button that downloads the extension as a zip (built from this repo's files, so it's always current).
- **Dashboard:** upload the CSV you export from the extension and explore it with interactive charts: time per day by category, category split, average by weekday, top sites and plain-language insights. Without an upload it shows sample data. Uploaded files are processed in memory and never saved.

![Streamlit dashboard](docs/screenshots/streamlit-dashboard.png)

### Run it locally

```bash
pip install -r requirements.txt
streamlit run app.py
```

### Deploy to Streamlit Community Cloud

1. Push this repo to GitHub (it can be public or private).
2. Go to [share.streamlit.io](https://share.streamlit.io) and sign in with GitHub.
3. Click **Create app**, then **Deploy a public app from GitHub**.
4. Pick your repo and the `main` branch, and set **Main file path** to `app.py`.
5. Optional: choose a custom subdomain, such as `screen-time-tracker.streamlit.app`.
6. Click **Deploy**. Streamlit installs `requirements.txt` and picks up the theme from `.streamlit/config.toml`.

Every push to `main` redeploys the app automatically. If you rename the repo, update `REPO_URL` at the top of `app.py`.

## Install (developer mode)

1. Clone this repo:
   ```bash
   git clone https://github.com/divanshiplum/screen-time-tracker.git
   ```
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and pick the `screen-time-tracker` folder.
5. Pin the extension from the puzzle-piece menu so the icon is always visible.

Works in Chrome 116+ and other Chromium browsers (Edge, Brave, Arc).

## Project structure

```
screen-time-tracker/
├── manifest.json              # Manifest V3 config and permissions
├── assets/
│   └── icons/                 # Toolbar and store icons (16–512px)
├── src/
│   ├── background/
│   │   └── service-worker.js  # Tracks the active tab, idle state, limits, badge
│   ├── popup/                 # Toolbar popup: Today and This week views
│   ├── options/               # Settings: history, limits, categories, data
│   ├── blocked/               # Page shown when a daily limit is reached
│   ├── shared/
│   │   ├── utils.js           # Pure helpers: domains, dates, durations, CSV
│   │   ├── categories.js      # Default categories and productivity score
│   │   ├── storage.js         # chrome.storage wrapper and settings
│   │   ├── charts.js          # Dependency-free SVG donut and bar charts
│   │   ├── favicon.js         # Local favicons via Chrome's cache
│   │   └── export.js          # CSV download
│   └── styles/
│       └── theme.css          # Shared design tokens (dark and light)
├── app.py                     # Streamlit web app entry point (showcase and CSV dashboard)
├── requirements.txt           # Python packages for the Streamlit app
├── streamlit_app/
│   └── core/                  # Data loading, charts, styling, zip builder
├── .streamlit/config.toml     # Streamlit theme matching the extension
├── tests/                     # Unit tests (node:test for JS, plain Python for the app)
└── docs/screenshots/
```

## How it works

The background service worker keeps one open "segment": the domain in the focused window's active tab and when it started. Any tab switch, URL change, window focus change or idle change closes the segment and adds its seconds to that day's total. A one-minute alarm commits the segment regularly, so nothing is lost when Chrome suspends the worker. Time across midnight is split between the two days.

Data is stored per day under keys like `day:2026-12-18` as `{ "github.com": 5400, ... }` (seconds), which keeps each write small. Days older than your retention setting (90 days by default) are deleted automatically.

Charts are drawn with small hand-written SVG helpers instead of a chart library, because Manifest V3 doesn't allow remote code and this keeps the extension tiny and dependency-free.

### Permissions

| Permission | Why |
| --- | --- |
| `tabs` | Read the active tab's URL to know which site you're on |
| `storage` | Save your time data and settings locally |
| `idle` | Pause tracking when you step away |
| `alarms` | Save progress every minute and clean up old data |
| `notifications` | Tell you when you hit a daily limit |
| `favicon` | Show site icons from Chrome's local cache |

## Development

```bash
npm test                                # extension unit tests (Node 18+)
python tests/test_streamlit_data.py     # Streamlit data helper tests
npm run zip     # build dist/screen-time-tracker.zip for the Chrome Web Store
```

No build step is needed. Edit a file, then click the reload icon on `chrome://extensions`.

## Roadmap

- Focus mode that blocks distracting categories for a set time
- Weekly summary notification
- Sync across devices with `chrome.storage.sync` (opt-in)
- Firefox support

## License

[MIT](LICENSE)
