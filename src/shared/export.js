import { getAllDays, getSettings } from './storage.js';
import { buildCsv, dateKey } from './utils.js';
import { categoryOf, CATEGORIES } from './categories.js';

/** Downloads every stored day as a CSV file. */
export async function exportCsv() {
  const [history, settings] = await Promise.all([getAllDays(), getSettings()]);
  const csv = buildCsv(history, (d) => CATEGORIES[categoryOf(d, settings.categories)].label);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `screen-time-${dateKey()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
