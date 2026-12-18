import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getDomain, normalizeDomainInput, dateKey, splitByDay, lastNDays,
  formatDuration, mergeDays, rankSites, buildCsv, csvCell,
} from '../src/shared/utils.js';

test('getDomain keeps http(s) hosts and strips www', () => {
  assert.equal(getDomain('https://www.youtube.com/watch?v=1'), 'youtube.com');
  assert.equal(getDomain('http://Docs.Google.com/a'), 'docs.google.com');
  assert.equal(getDomain('chrome://extensions'), null);
  assert.equal(getDomain('file:///tmp/a.html'), null);
  assert.equal(getDomain('not a url'), null);
  assert.equal(getDomain(undefined), null);
});

test('normalizeDomainInput accepts bare and full URLs', () => {
  assert.equal(normalizeDomainInput(' YouTube.com '), 'youtube.com');
  assert.equal(normalizeDomainInput('https://www.reddit.com/r/all'), 'reddit.com');
  assert.equal(normalizeDomainInput('localhost'), null);
  assert.equal(normalizeDomainInput(''), null);
});

test('dateKey uses local time', () => {
  assert.equal(dateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('splitByDay splits a span across midnight', () => {
  const start = new Date(2026, 11, 18, 23, 59, 30).getTime();
  const end = new Date(2026, 11, 19, 0, 0, 45).getTime();
  assert.deepEqual(splitByDay(start, end), [
    { day: '2026-12-18', seconds: 30 },
    { day: '2026-12-19', seconds: 45 },
  ]);
  assert.deepEqual(splitByDay(end, end), []);
});

test('lastNDays returns oldest first, ending today', () => {
  const days = lastNDays(3, new Date(2026, 2, 1));
  assert.deepEqual(days, ['2026-02-27', '2026-02-28', '2026-03-01']);
});

test('formatDuration', () => {
  assert.equal(formatDuration(40), '40s');
  assert.equal(formatDuration(95), '1m 35s');
  assert.equal(formatDuration(95, { short: true }), '1m');
  assert.equal(formatDuration(3600), '1h');
  assert.equal(formatDuration(3725), '1h 2m');
  assert.equal(formatDuration(-5), '0s');
});

test('mergeDays and rankSites', () => {
  const merged = mergeDays([{ a: 10, b: 5 }, { a: 1, c: 30 }, undefined]);
  assert.deepEqual(merged, { a: 11, b: 5, c: 30 });
  assert.deepEqual(rankSites(merged).map(([d]) => d), ['c', 'a', 'b']);
});

test('buildCsv escapes cells and sorts by date', () => {
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  const csv = buildCsv(
    { '2026-12-18': { 'x.com': 120 }, '2026-12-17': { 'github.com': 90 } },
    (d) => (d === 'x.com' ? 'Social' : 'Productive'),
  );
  assert.equal(
    csv,
    'date,domain,category,seconds,minutes\n2026-12-17,github.com,Productive,90,1.5\n2026-12-18,x.com,Social,120,2.0\n',
  );
});
