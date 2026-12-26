import { pendulum, flight } from './physics.js';
import { TRICKS, shakeMeter } from './tricks.js';
import { initToys } from './toys.js';

// The walkers on the ground, in both modes: Hikaru's three dogs and five cats, in their real order of size, and the characters
// from the pictures he supplied. Side view, facing right. Each has a sheet in img/critters at twice the page size, 12 frames to a row: four
// rows are one full stride, the fifth is for the hand and the throw (design/critters/README.md).
// Sizes are page pixels, all multiples of 5: --crit (styles.css) draws them at .8 on a phone, still in whole pixels.
// side: how much wider each frame is than the body on either side, for legs and tails stretched in the air.
// stride: how far it goes in one round of the walk, so that the paws do not slide
// trick: what a shake sets off (tricks.js); feet: a cat, which lands on them; float: it hovers and sinks slowly (physics.js).
// pc: not on a phone, where sixteen are a crowd (styles.css hides it, so its drawing is never fetched)
// Front to back: the small ones walk in front, so a dog never hides them
export const CAST = [
  { name: 'Sakura', img: 'sakura', w: 45, h: 40, side: 10, stride: 27, trick: 'petals', feet: true }, // the smallest cat: a densely striped tabby
  { name: 'Piplup', img: 'piplup', w: 30, h: 40, side: 5, stride: 13, trick: 'bubbles', pc: true },
  { name: 'Kana', img: 'kana', w: 55, h: 45, side: 10, stride: 24, trick: 'letters', feet: true }, // the tabby; Hana's twin, the same size
  { name: 'Hana', img: 'hana', w: 50, h: 45, side: 10, stride: 26, trick: 'flowers', feet: true }, // the tabby with white patches
  { name: 'Bulbasaur', img: 'bulbasaur', w: 45, h: 40, side: 5, stride: 13, trick: 'vines', pc: true },
  { name: 'Mudkip', img: 'mudkip', w: 50, h: 45, side: 5, stride: 12, trick: 'wave', pc: true },
  { name: 'Momo', img: 'momo', w: 55, h: 50, side: 15, stride: 26, trick: 'peaches', feet: true }, // the female Siamese: four white paws, and white round her neck like a scarf
  { name: 'Totodile', img: 'totodile', w: 45, h: 50, side: 5, stride: 17, trick: 'jet' },
  { name: 'Sansão', img: 'sansao', w: 60, h: 55, side: 15, stride: 30, trick: 'giant', feet: true }, // the male Siamese, the biggest cat: the whole face black
  { name: 'Toph', img: 'toph', w: 35, h: 55, side: 0, stride: 17, trick: 'quake', pc: true },
  { name: 'Steve', img: 'steve', w: 40, h: 55, side: 0, stride: 26, trick: 'blocks', pc: true },
  { name: 'Creeper', img: 'creeper', w: 55, h: 60, side: 0, stride: 11, trick: 'blast', pc: true },
  { name: 'Yuki', img: 'yuki', w: 70, h: 60, side: 5, stride: 32, trick: 'snow' }, // the golden
  { name: 'Darkrai', img: 'darkrai', w: 55, h: 60, side: 0, stride: 40, trick: 'night', float: true },
  { name: 'Hana', img: 'lab', w: 95, h: 65, side: 10, stride: 40, trick: 'splash' }, // the black Labrador, bigger than the golden; she shares the cat's name
  { name: 'Ryo', img: 'ryo', w: 85, h: 65, side: 15, stride: 48, trick: 'coins' }, // the Akita
];
const rand = (a, b) => a + Math.random() * (b - a);

export function initCritters(container) {
  const root = document.documentElement;
  const px = (v) => `calc(${v}px * var(--crit))`;
  // whole screen pixels only: between two pixels the browser blends them, and the drawing shimmers
  const snap = (x) => Math.round(x * devicePixelRatio) / devicePixelRatio;
  const walkers = CAST.map((s) => {
    // px a second: a pixel every 3 or 2 frames of a 60 Hz screen, so the steps are even. Long legs take the quick one, short legs the slow one
    const speed = s.stride > 28 ? 30 : s.stride < 15 ? 20 : Math.random() < 0.5 ? 20 : 30;
    const el = document.createElement('div');
    el.className = `critter${s.float ? ' float' : ''}${s.pc ? ' pc' : ''}`;
    el.style.cssText = `width:${px(s.w)};height:${px(s.h)};--cycle:${(s.stride / speed).toFixed(2)}s`;
    const frame = document.createElement('i'), sheet = document.createElement('s'); // a window, and the frames that pass behind it (styles.css)
    sheet.style.backgroundImage = `url(/img/critters/${s.img}.webp)`;
    frame.style.inset = `${px(-10)} ${px(-s.side)} 0`; // 10: room over the head for flying ears
    frame.append(sheet);
    el.append(frame);
    container.prepend(el); // the first in the cast walks in front
    const w = el.offsetWidth, h = el.offsetHeight;
    return { el, name: s.name, img: s.img, trick: s.trick, feet: s.feet, float: s.float, w, h, speed, x: snap(rand(0, Math.max(0, innerWidth - w))), dir: Math.random() < 0.5 ? 1 : -1, walk: null, timer: 0, held: false, due: false, air: false, busy: false };
  });

  const all = () => walkers.filter((c) => c.w); // the ones on the page

  // each stretch of a walk is one Web Animation of transform, which the compositor runs off the main thread. JS only picks the
  // next stretch when one ends, and a stretch ends only where the critter turns or rests, so the hand-over never shows
  const pose = (x, dir, y = 0, a = 0, q = 0) => `translate(${x.toFixed(3)}px, ${y.toFixed(3)}px) scale(${(1 + q).toFixed(3)}, ${(1 - q).toFixed(3)}) rotate(${a.toFixed(2)}deg) scaleX(${dir})`;
  const xOf = (c) => new DOMMatrix(getComputedStyle(c.el).transform).m41;
  function play(c, frames, duration, iterations = 1) {
    const before = c.walk;
    c.walk = c.el.animate(frames, { duration, iterations, fill: 'forwards' });
    before?.cancel(); // a finished one still holds its last pose, over the inline transform of a drag
  }
  function stretch(c, to, k, then) { // straight on to x, at k times its walk
    const far = Math.abs(to - c.x), steps = Math.max(1, Math.round(far * devicePixelRatio));
    c.el.classList.remove('stop');
    play(c, [{ transform: pose(c.x, c.dir), easing: `steps(${steps})` }, { transform: pose(to, c.dir) }], far / c.speed / k * 1000);
    const walk = c.walk;
    walk.onfinish = () => { if (c.walk === walk) { c.x = to; then(); } }; // it may have been called away in its last moment
  }
  function rest(c, ms) {
    c.el.classList.add('stop');
    c.timer = setTimeout(() => next(c), ms);
  }
  function next(c) {
    if (c.settle) { c.settle(); return; } // a toy
    if (!c.w) return;
    if (c.held) { c.due = true; return; } // under the pointer: it walks on when the pointer leaves
    const max = Math.max(0, innerWidth - c.w);
    c.x = Math.min(Math.max(c.x, 0), max);
    if (!max) { c.walk?.cancel(); c.el.style.transform = pose(0, c.dir); return; } // no room to walk: it just stands
    if (c.x <= 0) c.dir = 1; else if (c.x >= max) c.dir = -1;
    const room = c.dir > 0 ? max - c.x : c.x;
    const to = snap(c.x + c.dir * Math.min(rand(2, 15) * c.speed, room));
    stretch(c, to, 1, () => {
      if (Math.random() < 0.25) rest(c, rand(500, 1500)); // now and then
      else { c.dir = -c.dir; next(c); }
    });
  }
  const toys = initToys(container, { all, floor: () => ground(), pose, snap, xOf, play, stretch, fly, next, rest });
  // they walk under reduced motion too (a small, slow, ambient motion the site's owner chose to keep)
  walkers.forEach(next);

  // the pointer over a critter (or a tap on it) stops it and shows its name. The lane lies under the deck's stage, which takes the
  // pointer events, so the critter is found by position; the front one wins, and a card or a control on top of the lane hides it
  const tag = document.createElement('div');
  tag.className = 'critter-name';
  tag.setAttribute('aria-hidden', 'true');
  container.after(tag);
  let named = null, fade = 0;
  function place(c) {
    const f = c.el.firstChild, r = f.getBoundingClientRect(), half = tag.offsetWidth / 2 + 4; // the frame, not the critter: Sansão grows
    const head = r.top + r.height * (1 - c.h / f.offsetHeight); // the frame has room over the head
    tag.style.transform = `translate(${Math.min(Math.max(r.left + r.width / 2, half), innerWidth - half).toFixed(1)}px, ${Math.max(head - 4, 24).toFixed(1)}px) translate(-50%, -100%)`;
  }
  function show(c) {
    if (c === named) return;
    if (named) {
      named.held = false;
      if (named.walk?.playState === 'paused') { named.el.classList.remove('stop'); named.walk.play(); }
      else if (named.due) { named.due = false; next(named); }
    }
    named = c;
    tag.classList.toggle('on', !!c?.name); // a toy has none
    root.toggleAttribute('data-critter', !!c); // the cursor (styles.css)
    if (!c) return;
    c.held = true;
    if (c.walk?.playState === 'running') { c.walk.pause(); c.el.classList.add('stop'); }
    tag.textContent = c.name ?? '';
    place(c);
  }
  function point(e) {
    clearTimeout(fade);
    const lane = container.getBoundingClientRect(), { clientX: x, clientY: y } = e;
    const near = e.pointerType === 'mouse' ? 2 : 10; // a finger is wider than Sakura
    const free = y >= lane.top && y <= lane.bottom && !e.target.closest?.('.card, button, a');
    show((free && [...toys.toReversed(), ...all()].find((c) => { const r = c.el.getBoundingClientRect(); return c.w && !c.air && x >= r.left - near && x <= r.right + near && y >= r.top - near; })) || null);
  }

  // press and drag picks the critter up, legs paddling: it hangs from the point that was pressed. Let go and it flies off with
  // the speed and the spin of the hand (physics.js)
  let grab = null, dragged = false; // grab: { c, px, py, shaken } from the press; { hx, hy, gx, gy, hang, last, trail } once it is off the ground
  const ground = () => container.getBoundingClientRect().bottom;
  const inAir = (c, { x, y, a, q = 0, ry = 0 }, floor) => pose(x - c.w / 2, c.dir, y - (floor - c.h / 2) + Math.max(q, 0) * ry, a, q); // from the body's centre; a squashed one stays on the floor
  function lift(c) {
    c.x = xOf(c);
    c.walk?.cancel(); clearTimeout(c.timer);
    c.due = false; c.air = true; c.after = null;
    c.el.classList.remove('stop');
    c.el.classList.add('air');
    c.el.style.zIndex = 1;
    container.classList.add('up');
  }
  function land(c) {
    c.air = false;
    c.el.classList.remove('air');
    c.el.style.zIndex = '';
    container.classList.toggle('up', [...walkers, ...toys].some((o) => o.el.classList.contains('air')));
    next(c);
  }
  function fly(c, from, v) {
    if (named === c) show(null);
    const dropped = c.el.classList.contains('air'), floor = ground(), frames = flight({ ...from, w: c.w, h: c.h, feet: c.feet, float: c.float, round: c.round }, v, { width: innerWidth, floor }), last = frames.at(-1);
    c.x = snap(last.x - c.w / 2);
    last.x = c.x + c.w / 2;
    if (c.round) c.a = last.a;
    play(c, frames.map((f) => ({ transform: inAir(c, f, floor) })), (frames.length - 1) * 1000 / 60);
    c.walk.onfinish = () => {
      if (Math.abs(v.vx) > 200) c.dir = Math.sign(v.vx); // it runs on the way it was thrown
      if (dropped) c.fun = 4; // thrown by hand: a game
      land(c);
    };
  }
  function carry(now) { // every frame while one is in hand
    if (!grab?.hang) return;
    const { c, hx, hy, gx, gy, hang, trail } = grab, floor = ground();
    const a = hang(hx, hy, Math.max(now - grab.last, 0) / 1000), sin = Math.sin(a * Math.PI / 180), cos = Math.cos(a * Math.PI / 180);
    grab.last = now;
    const at = { t: now, x: Math.min(Math.max(hx - gx * cos + gy * sin, 0), innerWidth), y: Math.min(Math.max(hy - gx * sin - gy * cos, 0), floor - c.h / 2), a };
    trail.push(at);
    while (trail.length > 2 && now - trail[1].t > 300) trail.shift();
    c.el.style.transform = inAir(c, at, floor);
    place(c);
    requestAnimationFrame(carry);
  }
  function thrown({ trail }) { // the hand's speed over the last 70 ms; the spin over 300, so a whirl spins it and a straight throw only tips it
    const to = trail.at(-1), ago = (ms) => trail.findLast((p) => to.t - p.t >= ms) ?? trail[0];
    const from = ago(70), secs = (to.t - from.t) / 1000 || 1, vx = (to.x - from.x) / secs, vy = (to.y - from.y) / secs;
    const k = Math.min(1, 3500 / (Math.hypot(vx, vy) || 1));
    return { vx: vx * k, vy: vy * k, va: Math.min(Math.max((to.a - ago(300).a) / 0.3, -1800), 1800) };
  }
  // shaken in the hand, each does its own trick, one at a time
  const stage = {
    get all() { return all(); },
    retag(c) { if (named === c) place(c); },
    away(c) {
      if (grab?.c === c) grab = null;
      lift(c);
      if (named === c) show(null);
      c.el.style.visibility = 'hidden';
    },
    back(c) {
      c.el.style.visibility = '';
      fly(c, { x: c.x + c.w / 2, y: -c.h, a: 0 }, { vx: 0, vy: 0, va: 0 });
    },
  };
  function shake(c) {
    if (c.busy || !c.trick) return;
    c.busy = true;
    setTimeout(() => { c.busy = false; }, TRICKS[c.trick](c, { ...stage, floor: ground() }));
  }
  // all in the capture phase: while a critter is in hand, the deck and the pager never see the pointer
  addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    dragged = false;
    point(e);
    if (!named) return;
    e.stopPropagation();
    grab = { c: named, px: e.clientX, py: e.clientY, shaken: shakeMeter() };
  }, true);
  for (const type of ['touchstart', 'mousedown']) { // no native scroll, no text selection
    addEventListener(type, (e) => { if (grab) { e.preventDefault(); e.stopPropagation(); } }, { capture: true, passive: false });
  }
  addEventListener('pointermove', (e) => {
    if (!grab) { if (e.pointerType === 'mouse') point(e); return; }
    if (!e.isPrimary) return;
    if (!e.buttons) { release(e); return; } // let go outside the window
    e.stopPropagation();
    const { c, px: x0, py: y0 } = grab;
    if (!c.air) {
      if (Math.hypot(e.clientX - x0, e.clientY - y0) < 4) return; // still a tap
      const r = c.el.getBoundingClientRect();
      lift(c);
      dragged = true;
      root.setAttribute('data-critter', 'held');
      const now = performance.now(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      Object.assign(grab, { gx: x0 - x, gy: y0 - y, hang: pendulum(x0, y0), last: now, trail: [{ t: now, x, y, a: 0 }] });
      requestAnimationFrame(carry);
    }
    grab.hx = e.clientX;
    grab.hy = e.clientY;
    if (grab.shaken(e.clientX, e.clientY, e.timeStamp)) shake(c);
  }, true);
  function release(e) {
    if (!grab || !e.isPrimary) return;
    const { c, trail } = grab, v = c.air && thrown(grab);
    grab = null;
    if (c.air) fly(c, trail.at(-1), v);
    else if (e.pointerType !== 'mouse') fade = setTimeout(show, 2000, null); // a finger leaves no hover: the name goes by itself
  }
  addEventListener('pointerup', release, true);
  addEventListener('pointercancel', release, true);
  addEventListener('click', (e) => { if (dragged && e.detail) { dragged = false; e.preventDefault(); e.stopPropagation(); } }, true); // a drop is not a click on a card
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !grab) show(null); }); // a lifted finger "leaves" too

  // a shrink must not leave a critter off-screen: each restarts from where it stands now
  addEventListener('resize', () => { grab = null; show(null); [...walkers, ...toys].forEach((c) => {
    if (c.el.parentNode !== container) return; // Steve's sword, in his hand
    const x = c.w ? xOf(c) : Math.random() * innerWidth; // a hidden one has no place yet
    c.w = c.el.offsetWidth;
    c.h = c.el.offsetHeight;
    c.x = snap(Math.min(x, Math.max(0, innerWidth - c.w)));
    c.walk?.cancel(); clearTimeout(c.timer);
    c.after = null;
    land(c);
  }); });
}
