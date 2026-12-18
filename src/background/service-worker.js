// Background service worker: decides which site is "being used" right now and
// adds up the seconds per domain.
//
// Time only counts when all of these are true:
//   - a Chrome window has focus,
//   - the active tab in that window is an http(s) page,
//   - the user is not idle and the screen is not locked.
//
// The open segment lives in chrome.storage.session, so it survives the service
// worker being suspended. A one-minute alarm commits it regularly.

import { getDomain, splitByDay, dateKey, formatDuration } from '../shared/utils.js';
import { getSettings, getDay, addSeconds, pruneOldDays } from '../shared/storage.js';

const TICK_ALARM = 'tick';
const PRUNE_ALARM = 'prune';
// One segment never counts for more than this. Every event and the alarm commit
// the segment, so a longer gap means the worker missed something (sleep, crash)
// and we should not credit that time to a site.
const MAX_SEGMENT_MS = 2 * 60 * 1000;
const BLOCK_PAGE = chrome.runtime.getURL('src/blocked/blocked.html');

// ---------- session state ----------

async function getState() {
  const { state } = await chrome.storage.session.get('state');
  return state || { segment: null, idle: 'active', snoozes: {}, notified: {} };
}

async function setState(state) {
  await chrome.storage.session.set({ state });
}

// Run updates one at a time so overlapping events cannot double count.
let queue = Promise.resolve();
function serialized(fn) {
  const run = queue.then(fn, fn);
  queue = run.catch((err) => console.error('[screen-time]', err));
  return run;
}

// ---------- core ----------

async function commitSegment(state, now) {
  const seg = state.segment;
  state.segment = null;
  if (!seg) return;
  const end = Math.min(now, seg.start + MAX_SEGMENT_MS);
  if (end <= seg.start) return;
  const entries = splitByDay(seg.start, end).map((c) => ({ ...c, domain: seg.domain }));
  await addSeconds(entries);
}

async function findActiveTab() {
  let win;
  try {
    win = await chrome.windows.getLastFocused({ windowTypes: ['normal'] });
  } catch {
    return null;
  }
  if (!win || !win.focused) return null;
  const [tab] = await chrome.tabs.query({ active: true, windowId: win.id });
  return tab || null;
}

function refresh() {
  return serialized(async () => {
    const now = Date.now();
    const state = await getState();
    await commitSegment(state, now);

    let tab = null;
    if (state.idle === 'active') tab = await findActiveTab();
    const domain = tab ? getDomain(tab.url) : null;

    if (domain) {
      state.segment = { domain, tabId: tab.id, start: now };
      await enforceLimit(state, tab, domain);
    }
    await setState(state);
    await updateBadge(state.segment ? state.segment.domain : null);
  });
}

// ---------- limits ----------

function blockUrl(domain, originalUrl) {
  const params = new URLSearchParams({ domain, url: originalUrl || '' });
  return `${BLOCK_PAGE}?${params}`;
}

async function enforceLimit(state, tab, domain) {
  const settings = await getSettings();
  const limitMin = settings.limits[domain];
  if (!limitMin) return;

  const today = dateKey();
  const used = (await getDay(today))[domain] || 0;
  if (used < limitMin * 60) return;

  const notifyKey = `${today}|${domain}`;
  if (settings.notifyAtLimit && !state.notified[notifyKey]) {
    state.notified[notifyKey] = true;
    chrome.notifications.create(`limit-${domain}`, {
      type: 'basic',
      iconUrl: chrome.runtime.getURL('assets/icons/icon128.png'),
      title: 'Daily limit reached',
      message: `You've spent ${formatDuration(used, { short: true })} on ${domain} today (limit ${limitMin}m).`,
      priority: 1,
    });
  }

  const snoozedUntil = state.snoozes[domain] || 0;
  if (settings.blockAtLimit && Date.now() >= snoozedUntil) {
    state.segment = null; // the block page itself is not tracked
    await chrome.tabs.update(tab.id, { url: blockUrl(domain, tab.url) });
  }
}

// ---------- badge ----------

async function updateBadge(domain) {
  if (!domain) {
    await chrome.action.setBadgeText({ text: '' });
    return;
  }
  const secs = (await getDay())[domain] || 0;
  const mins = Math.floor(secs / 60);
  const text = mins >= 60 ? `${Math.floor(mins / 60)}h` : mins > 0 ? `${mins}m` : '';
  await chrome.action.setBadgeBackgroundColor({ color: '#3b3f8f' });
  await chrome.action.setBadgeTextColor?.({ color: '#ffffff' });
  await chrome.action.setBadgeText({ text });
}

// ---------- setup ----------

async function applySettings() {
  const settings = await getSettings();
  chrome.idle.setDetectionInterval(Math.max(15, settings.idleSeconds));
}

async function ensureAlarms() {
  if (!(await chrome.alarms.get(TICK_ALARM))) {
    chrome.alarms.create(TICK_ALARM, { periodInMinutes: 1 });
  }
  if (!(await chrome.alarms.get(PRUNE_ALARM))) {
    chrome.alarms.create(PRUNE_ALARM, { periodInMinutes: 60 * 12, delayInMinutes: 1 });
  }
}

applySettings();

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  await ensureAlarms();
  if (reason === 'install') chrome.runtime.openOptionsPage();
  refresh();
});

chrome.runtime.onStartup.addListener(async () => {
  await ensureAlarms();
  refresh();
});

// ---------- events ----------

chrome.tabs.onActivated.addListener(() => refresh());
chrome.windows.onFocusChanged.addListener(() => refresh());
chrome.tabs.onRemoved.addListener(() => refresh());
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (tab.active && (changeInfo.url || changeInfo.status === 'complete')) refresh();
});

chrome.idle.onStateChanged.addListener((idle) =>
  serialized(async () => {
    const state = await getState();
    state.idle = idle;
    await setState(state);
  }).then(refresh),
);

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === TICK_ALARM) refresh();
  if (alarm.name === PRUNE_ALARM) {
    const { retentionDays } = await getSettings();
    await pruneOldDays(retentionDays);
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.settings) {
    applySettings();
    refresh(); // a new or lowered limit takes effect right away
  }
});

chrome.notifications.onClicked.addListener((id) => {
  chrome.notifications.clear(id);
  chrome.runtime.openOptionsPage();
});

// Messages from the popup and the block page.
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'flush') {
    // Commit the open segment so the popup shows up-to-the-second numbers.
    refresh().then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg?.type === 'snooze' && msg.domain) {
    const minutes = Math.min(Math.max(Number(msg.minutes) || 5, 1), 60);
    serialized(async () => {
      const state = await getState();
      state.snoozes[msg.domain] = Date.now() + minutes * 60 * 1000;
      await setState(state);
    }).then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});
