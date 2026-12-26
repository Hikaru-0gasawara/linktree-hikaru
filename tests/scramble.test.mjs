import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kind, randomChar, formTime, readingAt, columnAt } from '../site/scramble.js';

test('scramble: a character runs through its own kind; spaces and punctuation stand still', () => {
  for (const c of [...'AÇzé7ア・専'].filter(kind)) for (let t = 0; t < 40; t++) assert.equal(kind(randomChar(kind(c), 3, t)), kind(c), c);
  for (const c of ' ·—.,:×+') assert.equal(kind(c), null, `"${c}"`);
});

test('scramble: Portuguese and English settle strictly left to right, the last letter on time', () => {
  for (const n of [1, 2, 9, 180]) {
    for (let i = 1; i < n; i++) assert.ok(readingAt(i, n) > readingAt(i - 1, n), `${i} of ${n}`);
    assert.ok(readingAt(n - 1, n) <= 60 + formTime(n));
  }
  assert.ok(formTime(5) < formTime(60) && formTime(1e4) === 1100);
});

test('scramble: Japanese settles from the right edge to the left, with some chance in it', () => {
  const mean = (x) => { let s = 0; for (let i = 0; i < 200; i++) s += columnAt(x, 0.5, i); return s / 200; };
  assert.ok(mean(1) < mean(0.5) && mean(0.5) < mean(0));
  assert.ok(columnAt(0.5, 0, 1) < columnAt(0.5, 1, 1)); // a column from its top
  assert.ok(new Set(Array.from({ length: 20 }, (_, i) => Math.round(columnAt(0.5, 0.5, i)))).size > 10);
  for (let i = 0; i < 200; i++) assert.ok(columnAt(0, 1, i) <= 1360);
});
