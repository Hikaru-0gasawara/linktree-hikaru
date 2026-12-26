import test from 'node:test';
import assert from 'node:assert/strict';
import { pendulum, flight } from '../site/physics.js';

const room = { width: 1000, floor: 700 }, dog = { x: 500, y: 300, a: 0, w: 90, h: 65 }, rest = { vx: 0, vy: 0, va: 0 };
const end = (v, body = dog) => flight(body, v, room).at(-1);

test('pendulum: hangs straight, trails a moving hand, and winds round with a whirling one', () => {
  const still = pendulum(100, 100);
  for (let i = 0; i < 60; i++) assert.ok(Math.abs(still(100, 100, 1 / 60)) < 1e-6);
  const moved = pendulum(0, 100);
  let a = 0;
  for (let i = 1; i <= 6; i++) a = moved(i * 25, 100, 1 / 60);
  assert.ok(a > 20 && a < 150, a); // to the right: the feet stay behind, on the left
  for (let i = 0; i < 300; i++) a = moved(150, 100, 1 / 60);
  assert.ok(Math.abs(a - Math.round(a / 360) * 360) < 2, a);
  const whirled = pendulum(60, 0);
  for (let i = 1; i <= 90; i++) a = whirled(60 * Math.cos(i / 5), 60 * Math.sin(i / 5), 1 / 60); // almost 3 turns, clockwise
  assert.ok(a > 600, a);
});

test('flight: let go at rest, it comes straight down', () => {
  assert.deepEqual(end(rest), { x: 500, y: 700 - 65 / 2, a: 0 });
});

test('flight: a harder throw goes farther, the way it was thrown', () => {
  const [soft, hard, left] = [200, 500, -500].map((vx) => end({ vx, vy: -300, va: 0 }).x);
  assert.ok(500 < soft && soft < hard && left < 500, [soft, hard, left]);
});

test('flight: any throw stays in the window, ends on its feet, and ends', () => {
  for (const feet of [false, true]) for (let i = 0; i < 400; i++) {
    const v = { vx: Math.sin(i) * 3500, vy: Math.cos(i * 1.7) * 3500, va: Math.sin(i * 2.3) * 1800 };
    const f = flight({ ...dog, a: i * 13, feet }, v, room), last = f.at(-1);
    assert.ok(f.length < 480, `${f.length} frames`);
    assert.equal(Math.abs(last.a % 360), 0);
    assert.equal(last.y, 700 - 65 / 2);
    for (const p of f.slice(1)) assert.ok(p.x >= 32 && p.x <= 968 && p.y >= 32 && p.y <= 668, JSON.stringify(p));
    const q = f.at(-2);
    assert.ok(Math.hypot(last.x - q.x, last.y - q.y) < 2 && Math.abs(last.a - q.a) < 2, 'no jump at the end');
  }
});

test('flight: a cat lands on its feet, a dog may not', () => {
  const touch = (feet) => { // how far from upright at the first touch of the ground
    const f = flight({ x: 500, y: 150, a: 120, w: 60, h: 55, feet }, { vx: 100, vy: 0, va: 200 }, room), i = f.findIndex((p, k) => k && p.y < f[k - 1].y);
    const a = f[i - 1].a;
    return Math.abs(a - Math.round(a / 360) * 360);
  };
  assert.ok(touch(true) < 25, touch(true));
  assert.ok(touch(false) > 40, touch(false));
});

test('flight: what floats sinks slowly, turns upright in the air and still ends on the ground', () => {
  const heavy = flight(dog, rest, room), light = flight({ ...dog, float: true }, rest, room);
  assert.ok(light.length > 2.5 * heavy.length, [heavy.length, light.length]);
  for (let i = 0; i < 100; i++) {
    const f = flight({ ...dog, a: i * 29, float: true }, { vx: Math.sin(i) * 3500, vy: Math.cos(i * 1.7) * 3500, va: Math.sin(i * 2.3) * 1800 }, { width: 1000, floor: 1400 }), [q, last] = f.slice(-2);
    assert.ok(f.length < 900, `${f.length} frames`);
    assert.ok(last.y === 1400 - 65 / 2 && Math.abs(last.a % 360) === 0 && Math.hypot(last.x - q.x, last.y - q.y) < 2, JSON.stringify([q, last]));
  }
});

test('flight: the body gives way to a knock, harder to a harder one, draws out in a fall, and ends in its own shape', () => {
  const most = (y) => Math.max(...flight({ ...dog, y }, rest, room).map((p) => p.q ?? 0));
  assert.ok(most(650) < most(300) && most(300) > 0.08 && most(-2000) <= 0.3, [most(650), most(300), most(-2000)]);
  const f = flight({ ...dog, y: 100 }, rest, room);
  assert.ok(Math.min(...f.map((p) => p.q ?? 0)) < -0.03);
  assert.ok(Math.abs(f.at(-2).q) < 0.01 && f.at(-1).q === undefined);
});

test('flight: a ball rolls on where a dog has stopped, turning as far as it goes, and lies as it stopped', () => {
  const v = { vx: 400, vy: 0, va: 0 }, ball = { x: 100, y: 690, a: 0, w: 20, h: 20, round: true }, f = flight(ball, v, room), last = f.at(-1);
  assert.ok(last.x > flight({ ...ball, round: false }, v, room).at(-1).x + 100, last.x);
  assert.ok(last.y === 690 && f.length < 900 && last.a === f.at(-2).a);
  const [p, q] = f.slice(30, 32);
  assert.ok(Math.abs((q.a - p.a) * Math.PI / 180 * 10 - (q.x - p.x)) < 0.01);
});
