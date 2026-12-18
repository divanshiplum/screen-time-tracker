import { getSettings, saveSettings, getRecentDays, clearHistory } from '../shared/storage.js';
import { formatDuration, totalSeconds, mergeDays, rankSites, lastNDays, normalizeDomainInput } from '../shared/utils.js';
import { CATEGORIES, CATEGORY_KEYS, categoryOf, totalsByCategory, productivityScore } from '../shared/categories.js';
import { stackedBars } from '../shared/charts.js';
import { faviconImg } from '../shared/favicon.js';
import { exportCsv } from '../shared/export.js';

const $ = (id) => document.getElementById(id);
const HISTORY_DAYS = 30;

let settings;
let days;

// ---------- helpers ----------

let toastTimer;
function toast(message) {
  const t = $('toast');
  t.textContent = message;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

function showError(id, message) {
  const el = $(id);
  el.textContent = message || '';
  el.hidden = !message;
}

async function update(patch, message = 'Saved') {
  settings = await saveSettings(patch);
  toast(message);
}

function siteCell(domain) {
  const wrap = document.createElement('div');
  const site = document.createElement('div');
  site.className = 'site';
  const name = document.createElement('strong');
  name.className = 'site-name';
  name.textContent = domain;
  site.append(faviconImg(domain), name);
  wrap.appendChild(site);
  return wrap;
}

function categorySelect(value) {
  const select = document.createElement('select');
  for (const key of CATEGORY_KEYS) {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = CATEGORIES[key].label;
    select.appendChild(opt);
  }
  select.value = value;
  return select;
}

// ---------- history ----------

function renderHistory() {
  const keys = lastNDays(HISTORY_DAYS);
  const totals = keys.map((k) => totalSeconds(days[k]));
  const sum = totals.reduce((a, b) => a + b, 0);
  const active = totals.filter((t) => t > 0).length || 1;
  const maxIdx = totals.indexOf(Math.max(...totals));
  const catTotals = totalsByCategory(mergeDays(keys.map((k) => days[k])), settings.categories);
  const score = productivityScore(catTotals);

  $('h-total').textContent = formatDuration(sum, { short: true });
  $('h-avg').textContent = formatDuration(sum / active, { short: true });
  $('h-max').textContent = sum > 0
    ? new Date(`${keys[maxIdx]}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    : '–';
  $('h-score').textContent = score === null ? '–' : `${score}%`;

  const todayKey = keys[keys.length - 1];
  const bars = keys.map((k, i) => {
    const date = new Date(`${k}T12:00:00`);
    const t = totalsByCategory(days[k], settings.categories);
    const showLabel = i % 5 === 4 || k === todayKey;
    return {
      label: showLabel ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '',
      sublabel: date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }),
      highlight: k === todayKey,
      segments: CATEGORY_KEYS.map((c) => ({ key: c, label: CATEGORIES[c].label, value: t[c], color: CATEGORIES[c].color })),
    };
  });
  stackedBars($('history-chart'), bars, { height: 200 });

  $('history-legend').innerHTML = CATEGORY_KEYS.map(
    (k) => `<li><span class="dot" style="background:${CATEGORIES[k].color}"></span>${CATEGORIES[k].label}</li>`,
  ).join('');

  const tbody = $('history-table').querySelector('tbody');
  tbody.replaceChildren(
    ...keys
      .slice()
      .reverse()
      .filter((k) => totalSeconds(days[k]) > 0)
      .map((k) => {
        const t = totalsByCategory(days[k], settings.categories);
        const tr = document.createElement('tr');
        const cells = [
          new Date(`${k}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
          ...CATEGORY_KEYS.map((c) => formatDuration(t[c], { short: true })),
          formatDuration(totalSeconds(days[k]), { short: true }),
        ];
        for (const c of cells) {
          const td = document.createElement('td');
          td.textContent = c;
          tr.appendChild(td);
        }
        return tr;
      }),
  );
  if (!tbody.children.length) tbody.innerHTML = '<tr><td colspan="6" class="muted">No history yet.</td></tr>';
}

// ---------- limits ----------

function renderLimits() {
  const list = $('limit-list');
  const today = days[lastNDays(1)[0]] || {};
  const entries = Object.entries(settings.limits).sort((a, b) => a[0].localeCompare(b[0]));

  if (!entries.length) {
    list.innerHTML = '<div class="empty">No limits yet. Add a site above to set a daily budget.</div>';
  } else {
    list.replaceChildren(
      ...entries.map(([domain, minutes]) => {
        const used = today[domain] || 0;
        const ratio = Math.min(used / (minutes * 60), 1);
        const row = document.createElement('div');
        row.className = 'list-row';

        const progress = document.createElement('div');
        progress.className = used >= minutes * 60 ? 'progress over' : 'progress';
        progress.innerHTML = `<span>${formatDuration(used, { short: true })} used today</span><div class="progress-track"><i style="width:${ratio * 100}%"></i></div>`;

        const input = document.createElement('input');
        input.type = 'number';
        input.min = '1';
        input.max = '1440';
        input.value = String(minutes);
        input.className = 'input mini-input';
        input.setAttribute('aria-label', `Minutes per day for ${domain}`);
        input.addEventListener('change', async () => {
          const v = Math.round(Number(input.value));
          if (!(v >= 1 && v <= 1440)) {
            input.value = String(settings.limits[domain]);
            return;
          }
          await update({ limits: { ...settings.limits, [domain]: v } }, `Limit for ${domain} set to ${v} min`);
          renderLimits();
        });

        const suffix = document.createElement('span');
        suffix.className = 'muted';
        suffix.textContent = 'min';

        const remove = document.createElement('button');
        remove.className = 'btn btn-danger btn-icon';
        remove.title = `Remove limit for ${domain}`;
        remove.setAttribute('aria-label', remove.title);
        remove.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
        remove.addEventListener('click', async () => {
          const { [domain]: _, ...rest } = settings.limits;
          await update({ limits: rest }, `Removed limit for ${domain}`);
          renderLimits();
        });

        row.append(siteCell(domain), progress, input, suffix, remove);
        return row;
      }),
    );
  }

  $('notify-at-limit').checked = settings.notifyAtLimit;
  $('block-at-limit').checked = settings.blockAtLimit;
}

$('limit-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const domain = normalizeDomainInput($('limit-domain').value);
  const minutes = Math.round(Number($('limit-minutes').value));
  if (!domain) return showError('limit-error', 'Enter a website like youtube.com.');
  if (!(minutes >= 1 && minutes <= 1440)) return showError('limit-error', 'Minutes must be between 1 and 1440.');
  showError('limit-error', '');
  await update({ limits: { ...settings.limits, [domain]: minutes } }, `Limit set: ${domain}, ${minutes} min/day`);
  $('limit-domain').value = '';
  renderLimits();
});

$('notify-at-limit').addEventListener('change', (e) => update({ notifyAtLimit: e.target.checked }));
$('block-at-limit').addEventListener('change', (e) => update({ blockAtLimit: e.target.checked }));

// ---------- categories ----------

function renderCategories() {
  const recent = rankSites(mergeDays(Object.values(days)));
  // Sites the user categorised by hand but hasn't visited lately still show up.
  const seen = new Set(recent.map(([d]) => d));
  for (const d of Object.keys(settings.categories)) if (!seen.has(d)) recent.push([d, 0]);

  const list = $('cat-list');
  if (!recent.length) {
    list.innerHTML = '<div class="empty">Sites you visit will appear here so you can categorize them.</div>';
    return;
  }
  list.replaceChildren(
    ...recent.slice(0, 40).map(([domain, secs]) => {
      const row = document.createElement('div');
      row.className = 'list-row';
      const time = document.createElement('span');
      time.className = 'muted';
      time.textContent = secs ? formatDuration(secs, { short: true }) : '';
      const select = categorySelect(categoryOf(domain, settings.categories));
      select.setAttribute('aria-label', `Category for ${domain}`);
      select.addEventListener('change', async () => {
        await update({ categories: { ...settings.categories, [domain]: select.value } }, `${domain} → ${CATEGORIES[select.value].label}`);
        renderHistory();
      });
      row.append(siteCell(domain), time, select);
      return row;
    }),
  );
}

$('cat-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const domain = normalizeDomainInput($('cat-domain').value);
  if (!domain) return showError('cat-error', 'Enter a website like example.com.');
  showError('cat-error', '');
  const cat = $('cat-select').value;
  await update({ categories: { ...settings.categories, [domain]: cat } }, `${domain} → ${CATEGORIES[cat].label}`);
  $('cat-domain').value = '';
  renderCategories();
  renderHistory();
});

// ---------- general & data ----------

$('idle-seconds').addEventListener('change', (e) => update({ idleSeconds: Number(e.target.value) }));
$('retention-days').addEventListener('change', (e) => update({ retentionDays: Number(e.target.value) }));
$('export-csv').addEventListener('click', exportCsv);

// Two-step confirm instead of a blocking dialog.
let clearArmed = null;
$('clear-history').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  if (!clearArmed) {
    btn.textContent = 'Click again to confirm';
    clearArmed = setTimeout(() => {
      btn.textContent = 'Clear history';
      clearArmed = null;
    }, 4000);
    return;
  }
  clearTimeout(clearArmed);
  clearArmed = null;
  btn.textContent = 'Clear history';
  await clearHistory();
  days = await getRecentDays(HISTORY_DAYS);
  renderAll();
  toast('History cleared');
});

// ---------- nav highlight ----------

const links = [...document.querySelectorAll('.nav a')];
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`));
      }
    }
  },
  { rootMargin: '-20% 0px -70% 0px' },
);
document.querySelectorAll('.section').forEach((s) => observer.observe(s));

// ---------- init ----------

function renderAll() {
  renderHistory();
  renderLimits();
  renderCategories();
}

async function init() {
  [settings, days] = await Promise.all([getSettings(), getRecentDays(HISTORY_DAYS)]);
  const sel = $('cat-select');
  for (const key of CATEGORY_KEYS) sel.add(new Option(CATEGORIES[key].label, key));
  sel.value = 'productive';
  $('idle-seconds').value = String(settings.idleSeconds);
  $('retention-days').value = String(settings.retentionDays);
  renderAll();
}

window.addEventListener('resize', () => days && renderHistory());
init();
