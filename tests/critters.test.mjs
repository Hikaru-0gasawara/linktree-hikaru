import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAST } from '../site/critters.js';
import { TRICKS, ART, shakeMeter } from '../site/tricks.js';
import { TOYS } from '../site/toys.js';

const by = (trick) => CAST.find((c) => c.trick === trick); // two of them are called Hana

test('the cast: Hikaru\'s five cats and three dogs, and the eight characters', () => {
  assert.deepEqual(CAST.map((c) => c.name).sort(), ['Bulbasaur', 'Creeper', 'Darkrai', 'Hana', 'Hana', 'Kana', 'Momo', 'Mudkip', 'Piplup', 'Ryo', 'Sakura', 'Sansão', 'Steve', 'Toph', 'Totodile', 'Yuki']);
  assert.deepEqual(CAST.filter((c) => c.feet).map((c) => c.name).sort(), ['Hana', 'Kana', 'Momo', 'Sakura', 'Sansão']); // the cats
});

test('a phone shows the eight pets, Totodile and Darkrai, with a ball and a ball of yarn', () => {
  assert.deepEqual(CAST.filter((c) => !c.pc).map((c) => c.img).sort(), ['darkrai', 'hana', 'kana', 'lab', 'momo', 'ryo', 'sakura', 'sansao', 'totodile', 'yuki']);
  assert.deepEqual(TOYS.filter((t) => !t.pc).map((t) => t.art), ['ball', 'yarn']);
  assert.match(readFileSync(new URL('../site/styles.css', import.meta.url), 'utf8'), /@media \(max-width: 599px\), \(max-height: 499px\) \{ \.critter\.pc \{ display: none; \} \}/);
});

test('every toy is drawn, and everybody has a toy that is there when they are', () => {
  for (const t of TOYS) {
    const [rows, colours] = ART[t.art];
    assert.ok(rows.every((r) => r.length === rows[0].length && [...r].every((k) => k === '.' || colours[k])), t.art);
    assert.ok(t.likes.every((img) => CAST.some((c) => c.img === img)), t.art);
  }
  for (const c of CAST) assert.ok(TOYS.some((t) => t.likes.includes(c.img) && (c.pc || !t.pc)), c.img);
});

test('the pets keep their real order of size', () => {
  const [sakura, kana, hana, momo, sansao, yuki, labrador, ryo] = ['petals', 'letters', 'flowers', 'peaches', 'giant', 'snow', 'splash', 'coins'].map((t) => by(t).h);
  assert.equal(kana, hana); // twins
  assert.ok(sakura < kana && kana < momo && momo < sansao && sansao < yuki && yuki < labrador && yuki < ryo);
});

test('every sheet holds 48 frames of walk and 12 of air, at twice the page size with 10px over the head, whole at .8 on a phone, none taller than its lane', () => {
  assert.equal(new Set(CAST.map((c) => c.img)).size, 16);
  for (const c of CAST) {
    assert.ok(c.h <= 70 && c.stride > 0 && [c.w, c.h, c.side].every((v) => v % 5 === 0), c.img);
    const f = readFileSync(new URL(`../site/img/critters/${c.img}.webp`, import.meta.url)); // WebP VP8X header: 24-bit width and height, minus one
    assert.equal(f.toString('latin1', 12, 16), 'VP8X');
    assert.deepEqual([f.readUIntLE(24, 3) + 1, f.readUIntLE(27, 3) + 1], [(c.w + c.side * 2) * 2 * 12, (c.h + 10) * 2 * 5], c.img);
  }
});

test('every critter has a trick of its own', () => {
  assert.deepEqual(CAST.map((c) => c.trick).sort(), Object.keys(TRICKS).sort());
});

test('shakeMeter: four quick turns are a shake; a carry, a tremble, a slow sway or a whirl is not', () => {
  const feed = (points) => { const m = shakeMeter(); return points.filter(([x, y, t]) => m(x, y, t)).length; };
  const swings = (dx, dy, ms, n) => Array.from({ length: n }, (_, i) => [i % 2 ? dx : 0, i % 2 ? dy : 0, i * ms]);
  const round = (rx, ry, ms) => Array.from({ length: 150 }, (_, i) => [rx * Math.cos(i * 16 / ms * 2 * Math.PI), ry * Math.sin(i * 16 / ms * 2 * Math.PI), i * 16]);
  assert.equal(feed(swings(60, 0, 90, 6)), 1); // the first swing sets the direction, then four turns
  assert.equal(feed(swings(0, 60, 90, 6)), 1);
  assert.equal(feed(swings(45, 45, 90, 6)), 1);
  assert.equal(feed(swings(60, 0, 90, 5)), 0);
  assert.equal(feed(swings(12, 0, 90, 30)), 0);
  assert.equal(feed(swings(60, 0, 400, 30)), 0);
  assert.equal(feed(Array.from({ length: 50 }, (_, i) => [i * 15, 0, i * 16])), 0);
  for (const ms of [200, 300, 400]) {
    assert.equal(feed(round(60, 60, ms)), 0, `a circle in ${ms} ms`);
    assert.equal(feed(round(60, 35, ms)), 0, `an oval in ${ms} ms`);
    assert.ok(feed(round(60, 8, ms)) > 0, `a shake that is not quite straight, ${ms} ms`);
  }
});
