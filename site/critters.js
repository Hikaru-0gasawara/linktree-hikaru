// The walkers on the ground, in both modes: Hikaru's three dogs and five cats, in their real order of size, then the page's older
// pixel characters. Side view, facing right, 2 walk frames side by side in one image at twice the page size
// (design/critters/README.md). Sizes are page pixels, all multiples of 5: --crit (styles.css) draws them at .8 on a phone,
// still in whole pixels
export const SHEET = { src: '/img/critters.webp', w: 190, h: 635 };
// front to back: the small cats walk in front, so a dog never hides them
export const CAST = [
  { name: 'Sakura', w: 50, h: 40, y: 385 }, // the smallest: a densely striped tabby
  { name: 'Kana', w: 50, h: 45, y: 110 }, // the tabby; Hana's twin, the same size
  { name: 'Hana', w: 50, h: 45, y: 155 }, // the tabby with white patches
  { name: 'Momo', w: 55, h: 50, y: 60 }, // the female Siamese: four white paws, and white round her neck like a scarf
  { name: 'Sansão', w: 60, h: 55, y: 200 }, // the male Siamese, the biggest cat: the whole face black
  { name: 'Yuki', w: 70, h: 60, y: 0 }, // the golden
  { name: 'Hana', w: 95, h: 65, y: 255 }, // the black Labrador, bigger than the golden; she shares the cat's name
  { name: 'Ryo', w: 85, h: 65, y: 320 }, // the Akita
  { name: 'Toph', w: 35, h: 55, y: 425 },
  { name: 'Bulbasaur', w: 50, h: 40, y: 480 },
  { name: 'Steve', w: 30, h: 55, y: 520 },
  { name: 'Creeper', w: 30, h: 60, y: 575 },
];
const rand = (a, b) => a + Math.random() * (b - a);

export function initCritters(container) {
  const root = document.documentElement;
  const px = (v) => `calc(${v}px * var(--crit))`;
  // whole screen pixels only: between two pixels the browser blends them, and the drawing shimmers
  const snap = (x) => Math.round(x * devicePixelRatio) / devicePixelRatio;
  const walkers = CAST.map((s) => {
    const speed = Math.random() < 0.5 ? 20 : 30; // px a second: a pixel every 3 or 2 frames of a 60 Hz screen, so the steps are even
    const el = document.createElement('div');
    el.className = 'critter';
    el.style.cssText = `width:${px(s.w)};height:${px(s.h)};--stride:${(16 / speed).toFixed(2)}s`;
    for (const x of [0, -s.w]) { // the two walk frames, one over the other
      const frame = document.createElement('i');
      frame.style.background = `url(${SHEET.src}) ${px(x)} ${px(-s.y)} / ${px(SHEET.w)} ${px(SHEET.h)} no-repeat`;
      el.append(frame);
    }
    container.prepend(el); // the first in the cast walks in front
    const w = el.offsetWidth;
    return { el, name: s.name, w, speed, x: snap(rand(0, Math.max(0, innerWidth - w))), y: 0, dir: Math.random() < 0.5 ? 1 : -1, walk: null, timer: 0, held: false, due: false, air: false };
  });

  // each stretch of a walk is one Web Animation of transform, which the compositor runs off the main thread. JS only picks the
  // next stretch when one ends, and a stretch ends only where the critter turns or rests, so the hand-over never shows
  const pose = (x, dir, y = 0) => `translate(${x.toFixed(3)}px, ${y.toFixed(3)}px) scaleX(${dir})`;
  const xOf = (c) => new DOMMatrix(getComputedStyle(c.el).transform).m41;
  function play(c, frames, duration) {
    const before = c.walk;
    c.walk = c.el.animate(frames, { duration, fill: 'forwards' });
    before?.cancel(); // a finished one still holds its last pose, over the inline transform of a drag
  }
  function next(c) {
    if (c.held) { c.due = true; return; } // under the pointer: it walks on when the pointer leaves
    const max = Math.max(0, innerWidth - c.w);
    c.x = Math.min(Math.max(c.x, 0), max);
    if (!max) { c.walk?.cancel(); c.el.style.transform = pose(0, c.dir); return; } // no room to walk: it just stands
    if (c.x <= 0) c.dir = 1; else if (c.x >= max) c.dir = -1;
    const room = c.dir > 0 ? max - c.x : c.x;
    const to = snap(c.x + c.dir * Math.min(rand(2, 15) * c.speed, room));
    const far = Math.abs(to - c.x), steps = Math.max(1, Math.round(far * devicePixelRatio));
    c.el.classList.remove('stop');
    play(c, [{ transform: pose(c.x, c.dir), easing: `steps(${steps})` }, { transform: pose(to, c.dir) }], far / c.speed * 1000);
    c.walk.onfinish = () => {
      c.x = to;
      if (Math.random() < 0.25) { // a rest, now and then
        c.el.classList.add('stop');
        c.timer = setTimeout(() => next(c), rand(500, 1500));
      } else {
        c.dir = -c.dir;
        next(c);
      }
    };
  }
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
    const r = c.el.getBoundingClientRect(), half = tag.offsetWidth / 2 + 4;
    tag.style.transform = `translate(${Math.min(Math.max(r.left + r.width / 2, half), innerWidth - half).toFixed(1)}px, ${Math.max(r.top - 4, 24).toFixed(1)}px) translate(-50%, -100%)`;
  }
  function show(c) {
    if (c === named) return;
    if (named) {
      named.held = false;
      if (named.walk?.playState === 'paused') { named.el.classList.remove('stop'); named.walk.play(); }
      else if (named.due) { named.due = false; next(named); }
    }
    named = c;
    tag.classList.toggle('on', !!c);
    root.toggleAttribute('data-critter', !!c); // the cursor (styles.css)
    if (!c) return;
    c.held = true;
    if (c.walk?.playState === 'running') { c.walk.pause(); c.el.classList.add('stop'); }
    tag.textContent = c.name;
    place(c);
  }
  function point(e) {
    clearTimeout(fade);
    const lane = container.getBoundingClientRect(), { clientX: x, clientY: y } = e;
    const near = e.pointerType === 'mouse' ? 2 : 10; // a finger is wider than Sakura
    const free = y >= lane.top && y <= lane.bottom && !e.target.closest?.('.card, button, a');
    show((free && walkers.find((c) => { const r = c.el.getBoundingClientRect(); return !c.air && x >= r.left - near && x <= r.right + near && y >= r.top - near; })) || null);
  }

  // press and drag picks the critter up, legs still going; let go and it falls back to the ground
  let grab = null, dragged = false; // grab: { c, px, py, top, x }, from the press to the release
  function lift(c) {
    c.x = xOf(c);
    c.walk?.cancel(); clearTimeout(c.timer);
    c.due = false; c.air = dragged = true;
    c.el.classList.remove('stop');
    c.el.style.zIndex = 1;
    container.classList.add('up');
    root.setAttribute('data-critter', 'held');
  }
  function land(c) {
    c.air = false;
    c.el.style.zIndex = '';
    container.classList.toggle('up', walkers.some((o) => o.air));
    next(c);
  }
  function drop(c) {
    show(null);
    const down = pose(c.x, c.dir), t = Math.sqrt(-2 * c.y / 2600) * 1000; // free fall, at 2600 px/s²
    const fall = 'cubic-bezier(.33, 0, .67, .33)', rise = 'cubic-bezier(.33, .67, .67, 1)';
    // then one small bounce, 6% of the height, which takes 49% of the fall's time
    play(c, [
      { transform: pose(c.x, c.dir, c.y), easing: fall }, { transform: down, easing: rise, offset: 0.671 },
      { transform: pose(c.x, c.dir, c.y * 0.06), easing: fall, offset: 0.836 }, { transform: down },
    ], t * 1.49);
    c.walk.onfinish = () => land(c);
  }
  // all in the capture phase: while a critter is in hand, the deck and the pager never see the pointer
  addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    dragged = false;
    point(e);
    if (!named) return;
    e.stopPropagation();
    grab = { c: named, px: e.clientX, py: e.clientY, top: named.el.getBoundingClientRect().top, x: 0 };
  }, true);
  for (const type of ['touchstart', 'mousedown']) { // no native scroll, no text selection
    addEventListener(type, (e) => { if (grab) { e.preventDefault(); e.stopPropagation(); } }, { capture: true, passive: false });
  }
  addEventListener('pointermove', (e) => {
    if (!grab) { if (e.pointerType === 'mouse') point(e); return; }
    if (!e.isPrimary) return;
    if (!e.buttons) { release(e); return; } // let go outside the window
    e.stopPropagation();
    const { c } = grab, dx = e.clientX - grab.px, dy = e.clientY - grab.py;
    if (!c.air) {
      if (Math.hypot(dx, dy) < 4) return; // still a tap
      lift(c);
      grab.x = c.x;
    }
    c.x = snap(Math.min(Math.max(grab.x + dx, 0), Math.max(0, innerWidth - c.w)));
    c.y = snap(Math.min(Math.max(dy, -grab.top), 0));
    c.el.style.transform = pose(c.x, c.dir, c.y);
    place(c);
  }, true);
  function release(e) {
    if (!grab || !e.isPrimary) return;
    const { c } = grab;
    grab = null;
    if (c.air) drop(c);
    else if (e.pointerType !== 'mouse') fade = setTimeout(show, 2000, null); // a finger leaves no hover: the name goes by itself
  }
  addEventListener('pointerup', release, true);
  addEventListener('pointercancel', release, true);
  addEventListener('click', (e) => { if (dragged && e.detail) { dragged = false; e.preventDefault(); e.stopPropagation(); } }, true); // a drop is not a click on a card
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !grab) show(null); }); // a lifted finger "leaves" too

  // a shrink must not leave a critter off-screen: each restarts from where it stands now
  addEventListener('resize', () => { grab = null; show(null); walkers.forEach((c) => {
    c.x = snap(xOf(c));
    c.w = c.el.offsetWidth;
    c.walk?.cancel(); clearTimeout(c.timer);
    land(c);
  }); });
}
