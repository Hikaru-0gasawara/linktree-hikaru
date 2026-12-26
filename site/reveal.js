// Plain mode scroll motion, in every browser: the scroll position sets CSS variables, styles.css turns them into motion. A block opens
// as it comes up the screen and closes again as it goes back down, at the hand's own pace, and every value eases after the scroll
// instead of jumping with it. Where the scroll stops, the blocks it left half open finish opening, so nothing rests out of place.
//   --in  on each block after Hikaru's card: 0 at the bottom edge of the screen, 1 once it has come up its share of it (SPAN)
//   --pin on a project's panel: the same for its labels and words, which come after the box
//   --out on Hikaru's name and photo: 0..1 as his card leaves over the top
//   --par on each art window: -1..1 from the top of the screen to the bottom (its image drifts, a slow parallax)
// The gold corners round Hikaru's photo are the page's thread: they fly on to each project's image and then to the printed cards.
// They are always on a picture, never resting over text: past the point where the next one takes over they fly there by themselves.
import { follow } from './glide.js';
import { springStep } from './deck.js';
import { initRibbon } from './ribbon.js';

const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
const SPAN = { art: 0.48, name: 0.36, panel: 0.26, 'mtg-art': 0.55 }; // shares of the screen's height; the rest of a card: 0.22
const REST = 160; // ms without scrolling before the half-open blocks finish
const TAU = 90; // ms: how closely the motion follows the scroll
const PULL = [9, 7.5, 8.2, 6.8]; // each corner's spring: they leave together and land one after another, so the frame gives as it flies

export const enterAt = (top, view, span) => clamp01((view - top) / (view * span));
export const driftAt = (top, h, view) => Math.min(Math.max((top + h / 2 - view / 2) / (view / 2), -1), 1);
// which picture has the corners when the line `at` runs down the page: the next one takes over 60% of the way to its middle
export function pictureAt(centers, at) {
  let i = 0;
  while (i + 1 < centers.length && at > centers[i] + (centers[i + 1] - centers[i]) * 0.6) i++;
  return i;
}

export function initReveal(track, calm) {
  const root = document.documentElement;
  const cards = [...track.querySelectorAll('.card.face-front')];
  const stars = document.querySelector('.stars');
  // everything the scroll drives: its element and variable, and where it stands for its place on the screen
  const parts = [];
  const add = (card, el, key, to) => parts.push({ card, el, key, to, now: NaN, top: 0, h: 0 });
  cards.forEach((card, i) => {
    if (i === 0) {
      for (const el of card.querySelectorAll('.hud, h1.name')) add(card, el, '--out', (p, y) => clamp01(y / view));
      return;
    }
    for (const el of card.children) {
      if (el.classList.contains('sheen')) continue;
      const kind = Object.keys(SPAN).find((k) => el.classList.contains(k));
      const enter = (span) => (p, y) => {
        const at = enterAt(p.top - y, view, span);
        if (resting && at > 0.1) p.open = true; // and stays so until it is all but off the bottom again
        else if (at < 0.05) p.open = false;
        return p.open || y >= max - 1 ? 1 : at; // at the page's end there is no more scroll to open what is left
      };
      add(card, el, '--in', enter(SPAN[kind] ?? 0.22));
      if (kind === 'panel') add(card, el, '--pin', enter(0.38));
      if (kind === 'art') add(card, el, '--par', (p, y) => driftAt(p.top - y, p.h, view));
    }
  });

  // the corners live in the page, not over it, so while they hold a picture the browser scrolls them with it
  const thread = Object.assign(document.createElement('div'), { className: 'thread' });
  const corners = [0, 1, 2, 3].map(() => thread.appendChild(document.createElement('i')));
  thread.setAttribute('aria-hidden', 'true');
  track.append(thread);
  const framed = cards.map((card) => ({ card, el: card.querySelector('.hud, .art, .mtg-art') }));
  let boxes = [], centers = [], on = -1;
  const ribbon = initRibbon(track, cards.map((c) => getComputedStyle(c).getPropertyValue('--line').trim() || '#d8b24a'), calm);
  const flight = corners.map(() => [0, 0]); // each corner's place among the pictures (1.5: between the second and the third), and its speed

  // layout, measured when it changes, never inside a frame; offsets, which the motion's own transforms do not touch
  let view = 0, max = 0, edge = 0, jump = true, raf = 0, last = 0, resting = false, rest = 0;
  // inside a scroller, a lazy picture waits until it shows: ask ahead, the first two before the critters' sheets
  const fetchPictures = (some) => some.forEach(({ el }) => el.querySelectorAll('[loading=lazy]').forEach((img) => { img.loading = 'eager'; }));
  if (!root.classList.contains('tcg')) fetchPictures(framed.slice(0, 3));
  function measure() {
    if (root.classList.contains('tcg')) return;
    fetchPictures(framed);
    view = track.clientHeight;
    max = track.scrollHeight - view;
    for (const p of parts) { p.top = p.card.offsetTop + p.el.offsetTop; p.h = p.el.offsetHeight; }
    boxes = framed.map(({ card, el }) => [card.offsetLeft + el.offsetLeft, card.offsetTop + el.offsetTop, el.offsetWidth, el.offsetHeight]);
    centers = boxes.map(([, y, , h]) => y + h / 2);
    ribbon(boxes);
    jump = true;
    scrolled();
  }

  function placeCorner(k) {
    const pos = Math.min(Math.max(flight[k][0], 0), boxes.length - 1), i = Math.floor(pos), a = boxes[i], b = boxes[i + 1] ?? a;
    const [x, y, w, h] = a.map((v, j) => v + (b[j] - v) * (pos - i));
    const inset = Math.sin(Math.PI * (pos - i)) * Math.min(w, h) * 0.14 - 8; // round the picture at rest, drawn in on the way
    corners[k].style.translate = `${(k % 2 ? x + w - inset : x + inset).toFixed(1)}px ${(k > 1 ? y + h - inset : y + inset).toFixed(1)}px`;
  }

  function frame(now) {
    raf = 0;
    if (root.classList.contains('tcg') || !view) return;
    const y = track.scrollTop, dt = last ? Math.min(now - last, 50) : 16, still = calm();
    let moving = false;
    const top = Math.min(y, 56);
    if (top !== edge) track.style.setProperty('--edge', `${edge = top}px`);
    for (const p of parts) {
      const to = p.to(p, y);
      if (p.now === to) continue;
      p.now = jump || still || Math.abs(to - p.now) < 0.002 ? to : follow(p.now, to, dt, TAU);
      moving ||= p.now !== to;
      const v = p.now.toFixed(3); // only what changed: an unchanged property would still restyle the element
      if (v !== p.v) p.el.style.setProperty(p.key, p.v = v);
    }
    if (!still) {
      const to = pictureAt(centers, line(y));
      if (to !== on) thread.dataset.card = framed[on = to].card.closest('.deck-slot').dataset.card; // its project's colour (styles.css)
      flight.forEach(([pos, vel], k) => {
        if (pos === to && !jump) return;
        [pos, vel] = jump ? [to, 0] : springStep(pos, vel, to, dt / 1000, PULL[k]);
        flight[k] = Math.abs(to - pos) < 0.001 && Math.abs(vel) < 0.01 ? [to, 0] : [pos, vel];
        moving ||= flight[k][0] !== to;
        placeCorner(k);
      });
      stars.style.translate = `0 ${(-y * 0.06).toFixed(1)}px`;
    }
    jump = false;
    last = moving ? now : 0;
    if (moving) schedule();
  }
  // the line the corners follow: over the photo with the page at its top, on the last picture at its end, below the middle between
  const line = (y) => {
    const mid = view * 0.6, last = centers.at(-1) - max, end = clamp01((y - max) / mid + 1);
    return y + (centers[0] + (mid - centers[0]) * clamp01(y / mid)) * (1 - end) + last * end;
  };
  const schedule = () => { raf ||= requestAnimationFrame(frame); };
  const scrolled = () => {
    resting = false;
    clearTimeout(rest);
    rest = setTimeout(() => { resting = true; schedule(); }, REST);
    schedule();
  };
  track.addEventListener('scroll', scrolled, { passive: true });
  const sizes = new ResizeObserver(measure);
  for (const el of [track, ...cards]) sizes.observe(el);
  new MutationObserver(measure).observe(root, { attributes: true, attributeFilter: ['class'] }); // the mode, or calm
}
