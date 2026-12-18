// Site categories and the productivity score.

export const CATEGORIES = {
  productive: { label: 'Productive', color: 'var(--cat-productive)' },
  social: { label: 'Social', color: 'var(--cat-social)' },
  entertainment: { label: 'Entertainment', color: 'var(--cat-entertainment)' },
  other: { label: 'Uncategorized', color: 'var(--cat-other)' },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES);

/** Sensible starting categories. Users can override any of these. */
export const DEFAULT_CATEGORIES = {
  'github.com': 'productive',
  'gitlab.com': 'productive',
  'stackoverflow.com': 'productive',
  'developer.mozilla.org': 'productive',
  'docs.google.com': 'productive',
  'drive.google.com': 'productive',
  'notion.so': 'productive',
  'figma.com': 'productive',
  'linear.app': 'productive',
  'trello.com': 'productive',
  'mail.google.com': 'productive',
  'outlook.live.com': 'productive',
  'calendar.google.com': 'productive',
  'coursera.org': 'productive',
  'khanacademy.org': 'productive',
  'leetcode.com': 'productive',
  'wikipedia.org': 'productive',
  'en.wikipedia.org': 'productive',
  'claude.ai': 'productive',
  'facebook.com': 'social',
  'instagram.com': 'social',
  'x.com': 'social',
  'twitter.com': 'social',
  'linkedin.com': 'social',
  'reddit.com': 'social',
  'discord.com': 'social',
  'web.whatsapp.com': 'social',
  'snapchat.com': 'social',
  'threads.net': 'social',
  'pinterest.com': 'social',
  'youtube.com': 'entertainment',
  'netflix.com': 'entertainment',
  'twitch.tv': 'entertainment',
  'primevideo.com': 'entertainment',
  'disneyplus.com': 'entertainment',
  'hulu.com': 'entertainment',
  'spotify.com': 'entertainment',
  'open.spotify.com': 'entertainment',
  'tiktok.com': 'entertainment',
  '9gag.com': 'entertainment',
};

/**
 * Looks up a domain's category. Matches exact domains first, then parent
 * domains, so "m.youtube.com" inherits "youtube.com".
 */
export function categoryOf(domain, userCategories = {}) {
  const map = { ...DEFAULT_CATEGORIES, ...userCategories };
  let d = domain;
  while (d) {
    if (map[d]) return map[d];
    const dot = d.indexOf('.');
    if (dot === -1) break;
    d = d.slice(dot + 1);
    if (!d.includes('.')) break;
  }
  return 'other';
}

/** Seconds per category for a { domain: seconds } map. */
export function totalsByCategory(dayData, userCategories = {}) {
  const totals = { productive: 0, social: 0, entertainment: 0, other: 0 };
  for (const [domain, secs] of Object.entries(dayData || {})) {
    totals[categoryOf(domain, userCategories)] += secs;
  }
  return totals;
}

/**
 * Share of categorised time that was productive, 0-100.
 * Uncategorized time is left out. Returns null when there is nothing to score.
 */
export function productivityScore(totals) {
  const scored = totals.productive + totals.social + totals.entertainment;
  if (scored === 0) return null;
  return Math.round((totals.productive / scored) * 100);
}
