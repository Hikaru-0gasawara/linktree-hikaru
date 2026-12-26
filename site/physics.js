// how a critter hangs from the hand and flies when it is let go. Pixels, seconds, degrees; y grows downward; (x, y) is the
// body's centre and `a` its turn, clockwise. No DOM here: critters.js draws what these return
const G = 2600, DT = 1 / 60, DEG = 180 / Math.PI;
const STRING = 45, DRAG = 0.95; // chosen so a straight pull never turns it over, and circles of the hand do
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));

// a weight on a string from the hand (Verlet: its speed is where it was a step ago, so it swings, trails and whirls by itself).
// step(hand x, hand y, seconds) → the turn, which keeps counting past 360 when it is whirled round
export function pendulum(hx, hy) {
  let x = hx, y = hy + STRING, ox = x, oy = y, a = 0;
  return (nx, ny, dt) => {
    const n = clamp(Math.round(dt * 120), 1, 12), fx = (nx - hx) / n, fy = (ny - hy) / n;
    for (let i = 0; i < n; i++) {
      hx += fx; hy += fy;
      const vx = (x - ox) * DRAG, vy = (y - oy) * DRAG;
      ox = x; oy = y;
      const dx = x + vx - hx, dy = y + vy + G / 14400 - hy, d = Math.hypot(dx, dy) || 1;
      x = hx + dx / d * STRING; y = hy + dy / d * STRING;
      const turn = -Math.atan2(dx, dy) * DEG;
      a += ((turn - a) % 360 + 540) % 360 - 180; // the short way round
    }
    return a;
  };
}

// the whole flight, one frame every 1/60 s, until the critter is on its feet: gravity, the window's edges, bounces that cost speed
// and turn some of it into roll, then a slide while it gets up. `feet`: a cat, which rights itself on the way down. `float`: it
// hardly weighs anything, so the air slows the throw, turns it upright and lets it sink gently. `round`: a ball, which rolls to a stop.
// q: how flat the body is, on a spring: over 0 squashed by a knock, under 0 drawn out by speed or by a wall; ry: half its height as it is turned
export function flight({ x, y, a, w, h, feet = false, float = false, round = false }, { vx, vy, va }, { width, floor }) {
  const frames = [{ x, y, a }], upright = () => Math.round(a / 360) * 360;
  let down = false, q = 0, qv = 0;
  for (let i = 0; i < 900; i++) {
    if (down) {
      vx -= Math.sign(vx) * Math.min(Math.abs(vx), (float || round ? 300 : 1500) * DT);
      if (round) va = vx / (h / 2) * DEG; else va += ((upright() - a) * 150 - va * 20) * DT;
    } else if (float) {
      vx -= vx * 1.6 * DT;
      vy += (300 - vy * 2) * DT; // it never sinks faster than 150
      va += ((upright() - a) * 12 - va * 4) * DT;
    } else {
      vy += G * DT;
      if (feet && vy > 0) va += ((upright() - a) * 130 - va * 14) * DT;
    }
    x += vx * DT; a += va * DT;
    const s = Math.abs(Math.sin(a / DEG)), c = Math.abs(Math.cos(a / DEG)), rx = round ? w / 2 : (w * c + h * s) / 2, ry = round ? h / 2 : (w * s + h * c) / 2; // half the turned body
    if ((x < rx && vx < 0) || (x > width - rx && vx > 0)) { qv -= Math.min(Math.abs(vx), 1500) * 0.003; vx *= -0.6; va *= -0.6; }
    x = clamp(x, rx, width - rx);
    if (down) {
      y = floor - ry;
      if (!vx && (round || (Math.abs(upright() - a) < 0.5 && Math.abs(va) < 10)) && Math.abs(q) < 0.01) break;
    } else {
      y += vy * DT;
      if (y < ry && vy < 0) { y = ry; vy *= -0.4; }
      if (y > floor - ry) {
        y = floor - ry;
        qv += Math.min(vy, 2000) * 0.006;
        if (vy < 240) down = true;
        else { vy *= -0.4; vx *= 0.8; va = va * 0.5 + vx / ry * DEG * 0.3; }
      }
    }
    qv += ((down ? 0 : -Math.min(Math.abs(vy) / 2400, 1) * 0.1) - q) * 600 * DT - qv * 18 * DT;
    q = clamp(q + qv * DT, -0.15, 0.3);
    frames.push({ x, y, a, q, ry });
  }
  frames.push({ x: clamp(x, w / 2, width - w / 2), y: floor - h / 2, a: round ? a : upright() });
  return frames;
}
