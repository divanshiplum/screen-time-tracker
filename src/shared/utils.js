// Pure helpers shared by the service worker and the UI pages.
// No chrome.* calls here, so these can be unit tested in Node.

/** Returns the trackable domain for a URL, or null for pages we ignore. */
export function getDomain(url) {
  if (!url) return null;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  return host || null;
}

/** Normalises user input like "https://www.YouTube.com/watch" to "youtube.com". */
export function normalizeDomainInput(input) {
  const raw = String(input || '').trim().toLowerCase();
  if (!raw) return null;
  const withScheme = /^[a-z]+:\/\//.test(raw) ? raw : `https://${raw}`;
  const domain = getDomain(withScheme);
  if (!domain || !/^[a-z0-9.-]+\.[a-z0-9-]{2,}$/.test(domain)) return null;
  return domain;
}

/** Local-time date key, e.g. "2026-12-18". */
export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local midnight that starts the day after `date`. */
export function nextMidnight(date) {
  const next = new Date(date);
  next.setHours(24, 0, 0, 0);
  return next;
}

/**
 * Splits the span [startMs, endMs) into per-day chunks of whole seconds,
 * so time spent across midnight lands on the right day.
 * Returns [{ day, seconds }].
 */
export function splitByDay(startMs, endMs) {
  const chunks = [];
  let cursor = startMs;
  while (cursor < endMs) {
    const boundary = Math.min(nextMidnight(new Date(cursor)).getTime(), endMs);
    const seconds = Math.round((boundary - cursor) / 1000);
    if (seconds > 0) chunks.push({ day: dateKey(new Date(cursor)), seconds });
    cursor = boundary;
  }
  return chunks;
}

/** The last `count` date keys ending today, oldest first. */
export function lastNDays(count, today = new Date()) {
  const keys = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    keys.push(dateKey(d));
  }
  return keys;
}

/** 3725 -> "1h 2m", 95 -> "1m 35s", 40 -> "40s". */
export function formatDuration(totalSeconds, { short = false } = {}) {
  const s = Math.max(0, Math.round(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  if (m > 0) return short || sec === 0 ? `${m}m` : `${m}m ${sec}s`;
  return `${sec}s`;
}

/** Sums a { domain: seconds } map. */
export function totalSeconds(dayData) {
  return Object.values(dayData || {}).reduce((a, b) => a + b, 0);
}

/** Merges several { domain: seconds } maps into one. */
export function mergeDays(days) {
  const out = {};
  for (const day of days) {
    for (const [domain, secs] of Object.entries(day || {})) {
      out[domain] = (out[domain] || 0) + secs;
    }
  }
  return out;
}

/** Sorted [[domain, seconds]] pairs, largest first. */
export function rankSites(dayData) {
  return Object.entries(dayData || {}).sort((a, b) => b[1] - a[1]);
}

/** Escapes a value for a CSV cell. */
export function csvCell(value) {
  const str = String(value ?? '');
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

/**
 * Builds CSV text from { "YYYY-MM-DD": { domain: seconds } }.
 * `categoryOf(domain)` supplies the category label.
 */
export function buildCsv(history, categoryOf) {
  const rows = [['date', 'domain', 'category', 'seconds', 'minutes']];
  for (const day of Object.keys(history).sort()) {
    for (const [domain, secs] of rankSites(history[day])) {
      rows.push([day, domain, categoryOf(domain), secs, (secs / 60).toFixed(1)]);
    }
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
}
