import test from 'node:test';
import assert from 'node:assert/strict';
import { letterVars } from '../site/split.js';
import { scatter, driftY } from '../site/gutter.js';
import { STRINGS } from '../site/i18n.js';
import { follow } from '../site/glide.js';
import { enterAt, pictureAt } from '../site/reveal.js';
import { waypoints } from '../site/ribbon.js';

test('letterVars: index, distance from the middle letter, and its size', () => {
  assert.deepEqual(letterVars(3).map(({ d }) => d), [-1, 0, 1]);
  assert.deepEqual(letterVars(4).map(({ d, a }) => [d, a]), [[-1.5, 1.5], [-0.5, 0.5], [0.5, 0.5], [1.5, 1.5]]);
  assert.deepEqual(letterVars(5).map(({ k }) => k), [0, 1, 2, 3, 4]);
});

test('scatter: same field every visit, each bit once per side, every spot inside its band', () => {
  const counts = [4, 4, 3];
  assert.deepEqual(scatter(7, counts), scatter(7, counts));
  const flat = scatter(7, counts).flat();
  assert.equal(flat.length, 11);
  assert.equal(new Set(flat.map((b) => b.bit)).size, flat.length);
  for (const { x, y, bit } of flat) assert.ok(bit && x >= 0 && x < 1 && y >= 0 && y < 1, JSON.stringify({ x, y, bit }));
});

test('driftY: moves up with the scroll at its speed and wraps at the band height', () => {
  assert.equal(driftY(0, 0.5, 800), -0);
  assert.equal(driftY(400, 0.5, 800), -200);
  assert.equal(driftY(2000, 0.5, 800), -200); // 1000 wraps to 200
  assert.equal(driftY(500, 0.5, 0), 0); // not measured yet
});

test('the index and its hint are translated', () => {
  for (const l of Object.keys(STRINGS)) for (const k of ['railLabel', 'scrollHint', 'railMtg']) assert.ok(STRINGS[l][k], `${l}.${k}`);
});

test('follow: eases to its place without passing it, along the same path at any frame rate', () => {
  let at60 = 0, at120 = 0;
  for (let i = 0; i < 30; i++) at60 = follow(at60, 100, 1000 / 60, 120);
  for (let i = 0; i < 60; i++) at120 = follow(at120, 100, 1000 / 120, 120);
  assert.ok(Math.abs(at60 - at120) < 1e-9 && at60 > 95 && at60 < 100, `${at60} ${at120}`);
});

test('enterAt: shut at the bottom edge, open once it has come up its share of the screen', () => {
  assert.equal(enterAt(800, 800, 0.25), 0);
  assert.equal(enterAt(700, 800, 0.25), 0.5);
  assert.equal(enterAt(600, 800, 0.25), 1);
  assert.equal(enterAt(-300, 800, 0.25), 1); // passed: it stays open
});

test('pictureAt: the corners are always on one picture, and the next takes over 60% of the way to it', () => {
  const centers = [200, 1200, 2200];
  assert.equal(pictureAt(centers, 0), 0);
  assert.equal(pictureAt(centers, 790), 0);
  assert.equal(pictureAt(centers, 810), 1);
  assert.equal(pictureAt(centers, 1790), 1);
  assert.equal(pictureAt(centers, 9999), 2); // the last one keeps them
});

test('the ribbon passes behind each picture, and down alternate edges on a phone', () => {
  const boxes = [[100, 200, 600, 400], [700, 1200, 600, 400]];
  assert.deepEqual(waypoints(boxes, 1440).map(([x, y]) => [x, y]), [[400, 400], [1000, 1400]]);
  const [a, b] = waypoints(boxes, 400);
  assert.ok(a[0] < 40 && b[0] > 360 && a[1] === 400 && b[1] === 1400);
});
