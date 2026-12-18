// Thin wrapper around chrome.storage.local.
// Each day is stored under its own key ("day:2026-12-18") so writes stay small.

import { dateKey, lastNDays } from './utils.js';

const DAY_PREFIX = 'day:';

export const DEFAULT_SETTINGS = {
  limits: {}, // { domain: minutesPerDay }
  categories: {}, // { domain: categoryKey } user overrides
  idleSeconds: 60, // pause after this much inactivity
  retentionDays: 90, // delete history older than this
  notifyAtLimit: true,
  blockAtLimit: true,
};

export async function getSettings() {
  const { settings } = await chrome.storage.local.get('settings');
  return { ...DEFAULT_SETTINGS, ...(settings || {}) };
}

export async function saveSettings(patch) {
  const current = await getSettings();
  const next = { ...current, ...patch };
  await chrome.storage.local.set({ settings: next });
  return next;
}

export async function getDay(day = dateKey()) {
  const key = DAY_PREFIX + day;
  const result = await chrome.storage.local.get(key);
  return result[key] || {};
}

/** Returns { "YYYY-MM-DD": { domain: seconds } } for the last `count` days. */
export async function getRecentDays(count) {
  const days = lastNDays(count);
  const result = await chrome.storage.local.get(days.map((d) => DAY_PREFIX + d));
  return Object.fromEntries(days.map((d) => [d, result[DAY_PREFIX + d] || {}]));
}

/** Returns every stored day. */
export async function getAllDays() {
  const all = await chrome.storage.local.get(null);
  const out = {};
  for (const [key, value] of Object.entries(all)) {
    if (key.startsWith(DAY_PREFIX)) out[key.slice(DAY_PREFIX.length)] = value;
  }
  return out;
}

/** Adds seconds to several (day, domain) pairs in one read and one write. */
export async function addSeconds(entries) {
  if (!entries.length) return;
  const keys = [...new Set(entries.map((e) => DAY_PREFIX + e.day))];
  const stored = await chrome.storage.local.get(keys);
  for (const { day, domain, seconds } of entries) {
    const key = DAY_PREFIX + day;
    const bucket = stored[key] || (stored[key] = {});
    bucket[domain] = (bucket[domain] || 0) + seconds;
  }
  await chrome.storage.local.set(stored);
}

export async function pruneOldDays(retentionDays) {
  const keep = new Set(lastNDays(retentionDays));
  const all = await chrome.storage.local.get(null);
  const stale = Object.keys(all).filter(
    (k) => k.startsWith(DAY_PREFIX) && !keep.has(k.slice(DAY_PREFIX.length)),
  );
  if (stale.length) await chrome.storage.local.remove(stale);
}

export async function clearHistory() {
  const all = await chrome.storage.local.get(null);
  const keys = Object.keys(all).filter((k) => k.startsWith(DAY_PREFIX));
  if (keys.length) await chrome.storage.local.remove(keys);
}
