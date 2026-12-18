<p align="center">
  <img src="assets/icons/icon128.png" width="104" alt="Screen Time Tracker logo" />
</p>
 
<h1 align="center">Screen Time Tracker</h1>
 
<p align="center">
  <b>Know where your browsing time goes.</b><br />
  A private Chrome extension that tracks time per website, with charts, daily limits and categories. It comes with a Streamlit web app for downloads and deeper insights.
</p>
 
<p align="center">
  <a href="#-install-the-extension"><img src="https://img.shields.io/badge/Chrome-Extension-4285F4?style=for-the-badge&amp;logo=googlechrome&amp;logoColor=white" alt="Chrome extension" /></a>
  <a href="manifest.json"><img src="https://img.shields.io/badge/Manifest-V3-6d72f5?style=for-the-badge" alt="Manifest V3" /></a>
  <a href="#-streamlit-web-app"><img src="https://img.shields.io/badge/Streamlit-Web_App-FF4B4B?style=for-the-badge&amp;logo=streamlit&amp;logoColor=white" alt="Streamlit web app" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-00a888?style=for-the-badge" alt="License: MIT" /></a>
</p>
 
<p align="center">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&amp;logo=javascript&amp;logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Python-3776AB?style=flat-square&amp;logo=python&amp;logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/extension_dependencies-0-8b90ff?style=flat-square" alt="No dependencies" />
  <img src="https://img.shields.io/badge/data-stays_on_your_device-00a888?style=flat-square" alt="Data stays on your device" />
</p>
 
<p align="center">
  <img src="docs/screenshots/popup-today-dark.png" width="300" alt="Today view in dark mode" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/popup-week-light.png" width="300" alt="Weekly view in light mode" />
  <br />
  <sub>Screenshots use sample data.</sub>
</p>
 
---
 
## ✨ Features
 
<table>
  <tr>
    <td width="50%" valign="top">
      <h3>⏱️ Automatic tracking</h3>
      Counts time on the active tab only. It pauses when you're idle, the screen is locked, or Chrome isn't focused.
    </td>
    <td width="50%" valign="top">
      <h3>📊 Beautiful dashboard</h3>
      Today's total in a category donut, a productivity score, your top sites, and a 7-day stacked chart.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>🚦 Daily limits</h3>
      Give any site a budget, like 30 minutes of YouTube. You get a notification and a calm block page, with a "5 more minutes" option.
    </td>
    <td valign="top">
      <h3>🗂️ Categories</h3>
      Productive, Social, Entertainment and Uncategorized. Popular sites come pre-sorted, and you can re-sort any site.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>📅 30-day history</h3>
      A full history chart on the settings page, with a table view for exact numbers.
    </td>
    <td valign="top">
      <h3>📁 CSV export</h3>
      Download every day as a spreadsheet, or explore it in the Streamlit dashboard.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>🌗 Light and dark themes</h3>
      A calm indigo design that follows your system setting.
    </td>
    <td valign="top">
      <h3>🔒 Private by design</h3>
      No accounts, no servers, no analytics. Everything stays in your browser.
    </td>
  </tr>
</table>
 
---
 
## 📸 Screenshots
 
<table align="center">
  <tr>
    <th>30-day history</th>
    <th>Daily limits</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/options-history.png" width="420" alt="History chart" /></td>
    <td><img src="docs/screenshots/options-limits.png" width="420" alt="Daily limits" /></td>
  </tr>
  <tr>
    <th>Block page</th>
    <th>Streamlit dashboard</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/blocked.png" width="420" alt="Block page" /></td>
    <td><img src="docs/screenshots/streamlit-dashboard.png" width="420" alt="Streamlit dashboard" /></td>
  </tr>
</table>
 
---
 
## 🚀 Install the extension
 
### Option 1: Download from the web app (no GitHub needed)
 
1. Open the **Screen Time Tracker web app** and go to the **Extension** tab.
2. Click **Download extension (.zip)** and unzip the file.
3. Open `chrome://extensions` in Chrome.
4. Turn on **Developer mode** in the top right corner.
5. Click **Load unpacked** and choose the unzipped `screen-time-tracker` folder.
6. Pin it from the 🧩 puzzle-piece menu. Your time starts counting right away.
 
### Option 2: Clone from GitHub
 
```bash
git clone https://github.com/divanshiplum/screen-time-tracker.git
```
 
Then follow steps 3 to 6 above, choosing the cloned folder.
 
> **Works in** Chrome 116+, Microsoft Edge, Brave, Arc and other Chromium browsers.
 
---
 
## 🌐 Streamlit web app
 
The repo includes a Streamlit app ([`app.py`](app.py), with helpers in [`streamlit_app/`](streamlit_app)) with two tabs:
 
| Tab | What it does |
| --- | --- |
| 🧩 **Extension** | Features, screenshots, install steps and a one-click download of the extension, built from this repo's files so it's always current. |
| 📊 **Dashboard** | Upload the CSV you export from the extension to see time per day, category split, weekday averages, top sites and plain-language insights. Without an upload it shows sample data. Files are processed in memory and never saved. |
 
### Run it locally
 
```bash
pip install -r requirements.txt
streamlit run app.py
```
 
### Deploy to Streamlit Community Cloud
 
1. Push this repo to GitHub.
2. Go to [share.streamlit.io](https://share.streamlit.io) and sign in with GitHub.
3. Click **Create app**, then **Deploy a public app from GitHub**.
4. Pick this repo and the `main` branch, and set **Main file path** to `app.py`.
5. Optional: choose a custom subdomain, such as `screen-time-tracker.streamlit.app`.
6. Click **Deploy**. Streamlit installs `requirements.txt` and uses the theme in `.streamlit/config.toml`.
 
Every push to `main` redeploys the app automatically. If you rename the repo, update `REPO_URL` at the top of `app.py`.
 
---
 
## ⚙️ How it works
 
<p align="center">
  <img src="docs/how-it-works.svg" width="100%" alt="Diagram: tab, focus and idle events and a one-minute alarm feed the service worker, which saves time to chrome.storage on your device. Storage feeds the popup, the settings page and, through CSV export, the Streamlit dashboard. When a limit is reached, the worker shows a notification and the block page." />
</p>
 
- The background **service worker** keeps one open segment: the site in the focused window's active tab, and when you started.
- Any tab switch, URL change, focus change or idle change closes the segment and adds its seconds to that day's total. A one-minute alarm saves progress, so nothing is lost when Chrome suspends the worker.
- Time that crosses midnight is split between the two days.
- Each day is stored under its own key, like `day:2026-12-18` → `{ "github.com": 5400 }`. Days older than your retention setting (90 days by default) are deleted automatically.
- Charts are small hand-written SVG helpers, because Manifest V3 doesn't allow remote code. That keeps the extension tiny, with zero dependencies.
 
### 🔐 Permissions
 
| Permission | Why it's needed |
| --- | --- |
| `tabs` | Read the active tab's URL to know which site you're on |
| `storage` | Save your time data and settings locally |
| `idle` | Pause tracking when you step away |
| `alarms` | Save progress every minute and clean up old data |
| `notifications` | Tell you when you hit a daily limit |
| `favicon` | Show site icons from Chrome's local cache |
 
---
 
## 🗂️ Project structure
 
```
screen-time-tracker/
├── app.py                     # Streamlit web app entry point (showcase and CSV dashboard)
├── requirements.txt           # Python packages for the Streamlit app
├── manifest.json              # Manifest V3 config and permissions
├── .streamlit/config.toml     # Streamlit theme matching the extension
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
├── streamlit_app/
│   └── core/                  # Data loading, charts, styling, zip builder
├── tests/                     # Unit tests (node:test for JS, plain Python for the app)
└── docs/screenshots/
```
 
---
 
## 🛠️ Development
 
```bash
npm test                                # extension unit tests (Node 18+)
python tests/test_streamlit_data.py     # Streamlit data helper tests
npm run zip                             # build dist/screen-time-tracker.zip for the Chrome Web Store
```
 
No build step is needed. Edit a file, then click the reload icon on `chrome://extensions`.
 
---
 
## 🗺️ Roadmap
 
- [ ] Focus mode that blocks distracting categories for a set time
- [ ] Weekly summary notification
- [ ] Opt-in sync across devices with `chrome.storage.sync`
- [ ] Publish on the Chrome Web Store
- [ ] Firefox support
 
---
 
<p align="center">
  <b>Made by <a href="https://github.com/divanshiplum">divanshiplum</a></b> · Released under the <a href="LICENSE">MIT License</a>
  <br /><br />
  If you find this useful, consider giving it a ⭐
</p>