import { test } from 'node:test';
import assert from 'node:assert/strict';
import { categoryOf, totalsByCategory, productivityScore } from '../src/shared/categories.js';

test('categoryOf uses defaults, parents and user overrides', () => {
  assert.equal(categoryOf('youtube.com'), 'entertainment');
  assert.equal(categoryOf('m.youtube.com'), 'entertainment');
  assert.equal(categoryOf('github.com'), 'productive');
  assert.equal(categoryOf('example.com'), 'other');
  assert.equal(categoryOf('youtube.com', { 'youtube.com': 'productive' }), 'productive');
  assert.equal(categoryOf('co.uk'), 'other');
});

test('totals and productivity score', () => {
  const totals = totalsByCategory({ 'github.com': 300, 'reddit.com': 100, 'example.com': 1000 });
  assert.deepEqual(totals, { productive: 300, social: 100, entertainment: 0, other: 1000 });
  assert.equal(productivityScore(totals), 75);
  assert.equal(productivityScore({ productive: 0, social: 0, entertainment: 0, other: 50 }), null);
});
