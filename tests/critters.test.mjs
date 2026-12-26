import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHEET, CAST } from '../site/critters.js';

test('the cast: Hikaru\'s five cats and three dogs, then the older pixel characters', () => {
  assert.deepEqual(CAST.map((c) => c.name), ['Sakura', 'Kana', 'Hana', 'Momo', 'Sansão', 'Yuki', 'Hana', 'Ryo', 'Toph', 'Bulbasaur', 'Steve', 'Creeper']);
});

test('the pets keep their real order of size', () => {
  const [sakura, kana, hana, momo, sansao, yuki, labrador, ryo] = CAST.map((c) => c.h);
  assert.equal(kana, hana); // twins
  assert.ok(sakura < kana && kana < momo && momo < sansao && sansao < yuki && yuki < labrador && yuki < ryo);
});

test('the sheet holds every critter, at twice the page size, whole at .8 on a phone, none taller than its lane', () => {
  let y = 0;
  for (const c of [...CAST].sort((a, b) => a.y - b.y)) {
    assert.equal(c.y, y, c.name);
    assert.ok(c.w * 2 <= SHEET.w && c.h <= 70 && [c.w, c.h, c.y].every((v) => v % 5 === 0), c.name);
    y += c.h;
  }
  assert.equal(y, SHEET.h);
  const f = readFileSync(new URL(`../site${SHEET.src}`, import.meta.url)); // WebP VP8X header: 24-bit width and height, minus one
  assert.equal(f.toString('latin1', 12, 16), 'VP8X');
  assert.deepEqual([f.readUIntLE(24, 3) + 1, f.readUIntLE(27, 3) + 1], [SHEET.w * 2, SHEET.h * 2]);
});
