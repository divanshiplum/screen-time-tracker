import { getDay, getSettings } from '../shared/storage.js';
import { formatDuration, getDomain } from '../shared/utils.js';

const params = new URLSearchParams(location.search);
const domain = params.get('domain') || '';
const originalUrl = params.get('url') || '';

async function init() {
  document.getElementById('domain').textContent = domain || 'this site';
  const [today, settings] = await Promise.all([getDay(), getSettings()]);
  const used = today[domain] || 0;
  const limit = settings.limits[domain];
  if (limit) {
    document.getElementById('detail').textContent =
      `You've spent ${formatDuration(used, { short: true })} here today. Your limit is ${limit} minutes.`;
  }
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  const left = Math.round((midnight - Date.now()) / 1000);
  document.getElementById('reset').textContent = `Your limit resets in ${formatDuration(left, { short: true })}, at midnight.`;
}

document.getElementById('close-tab').addEventListener('click', async () => {
  const tab = await chrome.tabs.getCurrent();
  if (tab?.id) chrome.tabs.remove(tab.id);
});

document.getElementById('snooze').addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'snooze', domain, minutes: 5 });
  // Only go back to the page we came from, and only if it is the blocked site.
  if (originalUrl && getDomain(originalUrl) === domain) location.replace(originalUrl);
  else history.back();
});

document.getElementById('open-options').addEventListener('click', () => chrome.runtime.openOptionsPage());

init();
