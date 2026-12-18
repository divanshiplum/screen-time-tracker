import { getRecentDays, getSettings } from '../shared/storage.js';
import { formatDuration, totalSeconds, mergeDays, rankSites, lastNDays } from '../shared/utils.js';
import { CATEGORIES, CATEGORY_KEYS, categoryOf, totalsByCategory, productivityScore } from '../shared/categories.js';
import { donut, stackedBars } from '../shared/charts.js';
import { faviconImg } from '../shared/favicon.js';
import { exportCsv } from '../shared/export.js';

const $ = (id) => document.getElementById(id);
const MAX_SITES = 25;

let data = null;

async function load() {
  // Ask the worker to commit the open segment first, so numbers are current.
  try {
    await chrome.runtime.sendMessage({ type: 'flush' });
  } catch {
    /* worker starting up; stored data is still fine */
  }
  const [days, settings] = await Promise.all([getRecentDays(7), getSettings()]);
  data = { days, settings };
  render();
}

function render() {
  const { days, settings } = data;
  const keys = lastNDays(7);
  const todayKey = keys[keys.length - 1];
  const yesterdayKey = keys[keys.length - 2];
  const today = days[todayKey];

  $('date-label').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  renderToday(today, days[yesterdayKey], settings);
  renderWeek(days, keys, todayKey, settings);
}

function legendItems(list, totals, { withValues = true } = {}) {
  list.replaceChildren(
    ...CATEGORY_KEYS.filter((k) => !withValues || totals[k] > 0).map((k) => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="dot" style="background:${CATEGORIES[k].color}"></span><span class="name">${CATEGORIES[k].label}</span>`;
      if (withValues) {
        const v = document.createElement('span');
        v.className = 'val';
        v.textContent = formatDuration(totals[k], { short: true });
        li.appendChild(v);
      }
      return li;
    }),
  );
}

function renderToday(today, yesterday, settings) {
  const total = totalSeconds(today);
  const totals = totalsByCategory(today, settings.categories);

  donut(
    $('today-donut'),
    CATEGORY_KEYS.map((k) => ({ label: CATEGORIES[k].label, value: totals[k], color: CATEGORIES[k].color })),
    { centerLabel: 'Today', centerValue: formatDuration(total, { short: true }) },
  );

  legendItems($('today-legend'), totals);
  if (total === 0) {
    $('today-legend').innerHTML = '<li class="muted">No browsing tracked yet today.</li>';
  }

  const score = productivityScore(totals);
  $('today-score').innerHTML =
    score === null
      ? '<span class="muted">Productivity score</span><strong>–</strong>'
      : `<span class="muted">Productivity score</span><strong>${score}%</strong>`;

  const prev = totalSeconds(yesterday);
  const compare = $('today-compare');
  if (total > 0 && prev > 0) {
    const diff = total - prev;
    const cls = diff > 0 ? 'up' : 'down';
    const word = diff > 0 ? 'more' : 'less';
    compare.innerHTML = `<span class="${cls}">${formatDuration(Math.abs(diff), { short: true })} ${word}</span> than all of yesterday (${formatDuration(prev, { short: true })}).`;
    compare.hidden = false;
  } else {
    compare.hidden = true;
  }

  const ranked = rankSites(today);
  $('today-count').textContent = ranked.length ? `${ranked.length} site${ranked.length === 1 ? '' : 's'}` : '';
  renderSites($('today-sites'), ranked, settings, { showLimits: true });
}

function renderWeek(days, keys, todayKey, settings) {
  const week = mergeDays(keys.map((k) => days[k]));
  const total = totalSeconds(week);
  const activeDays = keys.filter((k) => totalSeconds(days[k]) > 0).length || 1;
  const totals = totalsByCategory(week, settings.categories);
  const score = productivityScore(totals);

  $('week-total').textContent = formatDuration(total, { short: true });
  $('week-avg').textContent = formatDuration(total / activeDays, { short: true });
  $('week-score').textContent = score === null ? '–' : `${score}%`;

  const bars = keys.map((k) => {
    const date = new Date(`${k}T12:00:00`);
    const catTotals = totalsByCategory(days[k], settings.categories);
    return {
      label: date.toLocaleDateString(undefined, { weekday: 'narrow' }),
      sublabel: date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }),
      highlight: k === todayKey,
      segments: CATEGORY_KEYS.map((c) => ({ key: c, label: CATEGORIES[c].label, value: catTotals[c], color: CATEGORIES[c].color })),
    };
  });
  // Render after layout so the chart can read its width.
  requestAnimationFrame(() => stackedBars($('week-chart'), bars, { height: 140 }));
  legendItems($('week-legend'), totals, { withValues: false });

  renderSites($('week-sites'), rankSites(week), settings, { showLimits: false });
}

function renderSites(list, ranked, settings, { showLimits }) {
  if (!ranked.length) {
    list.innerHTML = '<li class="empty">Nothing here yet. Browse a little and check back.</li>';
    return;
  }
  const max = ranked[0][1];
  list.replaceChildren(
    ...ranked.slice(0, MAX_SITES).map(([domain, secs]) => {
      const cat = categoryOf(domain, settings.categories);
      const li = document.createElement('li');
      li.className = 'site';
      li.title = `${domain} · ${formatDuration(secs)}`;

      const main = document.createElement('div');
      main.className = 'site-main';
      const name = document.createElement('div');
      name.className = 'site-name';
      const label = document.createElement('span');
      label.textContent = domain;
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = CATEGORIES[cat].label;
      name.append(label, tag);
      const bar = document.createElement('div');
      bar.className = 'site-bar';
      const fill = document.createElement('i');
      fill.style.width = `${Math.max(2, (secs / max) * 100)}%`;
      fill.style.background = CATEGORIES[cat].color;
      bar.appendChild(fill);
      main.append(name, bar);

      const time = document.createElement('div');
      time.className = 'site-time';
      time.textContent = formatDuration(secs, { short: true });
      const limit = settings.limits[domain];
      if (showLimits && limit) {
        const l = document.createElement('span');
        l.className = secs >= limit * 60 ? 'site-limit over' : 'site-limit';
        l.textContent = `of ${limit}m limit`;
        time.appendChild(l);
      }

      li.append(faviconImg(domain), main, time);
      return li;
    }),
  );
}

// ---------- events ----------

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => {
      const on = t === tab;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
      $(`view-${t.dataset.view}`).hidden = !on;
    });
    if (tab.dataset.view === 'week' && data) render();
  });
});

$('open-options').addEventListener('click', () => chrome.runtime.openOptionsPage());
$('export-csv').addEventListener('click', exportCsv);

load();
