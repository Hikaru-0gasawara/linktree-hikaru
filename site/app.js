import { STRINGS, BIRTH_DATE, ageOn, resumeUrl, loadLang, saveLang } from './i18n.js';
import { saveTcg, fitScale, serifFit, IDENTITY } from './tcg.js';
import { deckScale } from './deck.js';
import { initDeck } from './tcg-dom.js';
import { initCritters } from './critters.js';
import { initReveal } from './reveal.js';
import { splitLetters, splitPanel } from './split.js';
import { initGutter } from './gutter.js';
import { initGlide } from './glide.js';
import { scramble } from './scramble.js';

let storage = null;
try { storage = window.localStorage; } catch {}

const d = new Date();
// ageOn reads UTC parts, so feed it today's local date as a UTC date
const age = ageOn(BIRTH_DATE, new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))) ?? 21;

function apply(lang) {
  const s = STRINGS[lang];
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = s[el.dataset.i18n];
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  document.querySelector('.lang').setAttribute('aria-label', s.langLabel);
  document.querySelector('.circ img').alt = s.photoAlt;
  document.querySelector('.art img').alt = s.pfAlt;
  for (const img of document.querySelectorAll('[data-i18n-alt]')) img.alt = s[img.dataset.i18nAlt];
  document.getElementById('skills').replaceChildren(...s.skills.split(' · ').map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  document.getElementById('resume').href = resumeUrl(lang);
  document.getElementById('age').textContent = age;
  document.getElementById('ageSuffix').textContent = (lang === 'ja' ? '' : ' ') + s.ageSuffix;
  document.querySelector('meta[name="description"]').content = s.metaDescription;
  toggle.setAttribute('aria-label', s.tcgLabel);
  closeBtn.setAttribute('aria-label', s.close);
  for (const t of titles) splitLetters(t);
  for (const card of projects) splitPanel(card.querySelector('.panel'));
  labelRail?.(lang);
  if (root.classList.contains('tcg')) labelCards(s);
}

// Hikaru's card has its own label; project cards are named by their title; printed Magic cards by their data-label key
const labelCards = (s) => {
  for (const c of cards) {
    const hikaru = c.closest('.deck-slot').dataset.card === 'hikaru';
    c.setAttribute('aria-label', hikaru ? s.cardLabel : s[c.dataset.label] ?? c.querySelector('.name .sr').textContent);
  }
};

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// plain mode stays calm (fades only) where the system asks for less motion, until the visitor turns it on with the page's own switch,
// which shows only there; the head script made the first choice
const calm = () => root.classList.contains('calm');
const motionBtn = document.querySelector('.motion');
const toggle = document.querySelector('.tcg-toggle');
const flipBtn = document.querySelector('.tcg-flip');
const resetBtn = document.querySelector('.tcg-reset');
const closeBtn = document.querySelector('.deck-close');
const cards = [...document.querySelectorAll('.tcg-card')];
const slots = [...document.querySelectorAll('.deck-slot')];
const fit = document.querySelector('.tcg-fit');
const stage = document.querySelector('.tcg-stage');
const front = document.querySelector('.face-front');
const langEl = document.querySelector('.lang');
// the languages stay on screen on every card, in both modes: out of the card (a transformed ancestor would trap position: fixed)
resetBtn.after(langEl);
const crittersEl = document.querySelector('.critters');
const track = document.querySelector('.deck-track');
// plain mode: each project opens in its own way as it comes up (reveal.js, styles.css by data-fx); its blocks are numbered (--b),
// its title split into letters and its panel into pieces (split.js)
const titles = [...document.querySelectorAll('h2.name[data-i18n]')];
const projects = titles.map((t) => t.closest('.card'));
for (const card of projects) {
  card.classList.add('proj');
  card.dataset.fx = card.closest('.deck-slot').dataset.card;
  [...card.children].filter((el) => !el.classList.contains('sheen')).forEach((el, b) => el.style.setProperty('--b', b));
}
splitLetters(document.querySelector('h1.name'));
let labelRail = null;

// --kl (styles.css): the cards' text at the width it was set for, whatever serif the device has
const pen = document.createElement('canvas').getContext('2d');
const serif = getComputedStyle(root).getPropertyValue('--serif');
root.style.setProperty('--kl', serifFit(['', '700 ', 'italic '].map((style) => {
  pen.font = `${style}100px ${serif}`;
  return pen.measureText('Aprendo fazendo: monto, testo, meço e refaço').width;
})));

const focused = () => root.classList.contains('deck-focus');
// the whole deck shows one face; only a focused card turns on its own
let back = false;
const deckFace = () => (back ? [0, 1, 0, 0] : IDENTITY); // 180° about Y
const fitNow = () => {
  const room = [innerWidth, innerHeight, crittersEl.offsetHeight], ds = deckScale(...room);
  fit.style.setProperty('--s', focused() ? fitScale(...room) : ds);
  root.style.setProperty('--ds', ds); // the control bar follows the deck's card (styles.css)
};

// the head script already chose the mode; this syncs the DOM to it
function setMode(on) {
  root.classList.toggle('tcg', on);
  toggle.setAttribute('aria-pressed', on);
  if (on) {
    for (const c of cards) { c.tabIndex = 0; c.setAttribute('role', 'group'); }
    labelCards(STRINGS[current]);
  } else {
    setFocus(false);
    back = false;
    for (const c of cards) for (const a of ['tabindex', 'role', 'aria-label']) c.removeAttribute(a);
  }
  fitNow();
}

let current = loadLang(storage, navigator.languages);
const glideTo = initGlide(track, calm);
labelRail = initGutter(track, document.querySelector('.rail'), document.querySelector('.drift'), calm, glideTo);
apply(current);
setMode(root.classList.contains('tcg'));
const deck = initDeck(track);
initReveal(track, calm);
initCritters(crittersEl); // once, for both modes; after the page, whose first pictures come before their sheets
// the turn ripples through the pile, from the current card outwards
const turnAll = () => deck.controllers.forEach((c, i) => c.turnTo(deckFace(), Math.abs(i - deck.current()) * 45));
// Flip and Reset act on the focused card, otherwise on the whole deck
const focusedCtl = () => deck.controllers[deck.current()];
flipBtn.addEventListener('click', () => { if (focused()) focusedCtl()?.flip(); else { back = !back; turnAll(); } });
resetBtn.addEventListener('click', () => { if (focused()) focusedCtl()?.reset(); else { back = false; turnAll(); } });
const showMotion = () => motionBtn.setAttribute('aria-pressed', !calm());
showMotion();
motionBtn.addEventListener('click', () => {
  root.classList.toggle('calm');
  showMotion();
  try { storage?.setItem('motion', calm() ? '0' : '1'); } catch {}
});
toggle.addEventListener('click', () => {
  const on = !root.classList.contains('tcg');
  saveTcg(storage, on); // only an explicit choice is stored, so the pointer default keeps applying otherwise
  root.classList.add('switched'); // the plain name's letters and icons came in at load; a mode switch doesn't replay them
  // one mode dissolves into the other where the browser can; without view transitions, or with reduced motion, it just changes
  if (!document.startViewTransition || reduced.matches) { setMode(on); return; }
  document.startViewTransition(() => setMode(on)).ready.catch(() => {}); // skipped (a second click, a hidden tab): the mode changed anyway
});

// focus mode: a click or tap on the current card (or Enter/Space on it) grows it to the full fit size, fades the others and
// lets a drag rotate it; ✕, a click beside the card, Escape or leaving card mode turn it back to the deck's face and leave.
function setFocus(yes) {
  if (yes === focused()) return;
  if (!yes) focusedCtl()?.turnTo(deckFace());
  root.classList.toggle('deck-focus', yes);
  deck.lockPaging(yes);
  fitNow();
}

let tap = null; // a press on a card of the current slot that may still be a tap (< 6px); links and buttons keep their own tap
stage.addEventListener('pointerdown', (e) => {
  const card = e.target.closest('.tcg-card');
  const ok = root.classList.contains('tcg') && !focused() && e.button === 0 && card && slots[deck.current()]?.contains(card) && !e.target.closest('a, button');
  tap = ok ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
});
addEventListener('pointerup', (e) => {
  if (tap?.id === e.pointerId && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 6) setFocus(true);
  tap = null;
});
addEventListener('pointercancel', () => { tap = null; }); // the swipe became a leaf
stage.addEventListener('click', (e) => { if (focused() && !e.target.closest('.tcg-card')) setFocus(false); });
closeBtn.addEventListener('click', () => {
  setFocus(false);
  slots[deck.current()]?.querySelector('.tcg-card').focus({ preventScroll: true });
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && focused()) closeBtn.click(); });
addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && !focused() && e.target.classList?.contains('tcg-card') && slots[deck.current()]?.contains(e.target)) {
    e.preventDefault();
    setFocus(true);
  }
});

let raf = 0;
addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; fitNow(); if (focused()) deck.lockPaging(true); }); });

// The text on screen scrambles into the new language (scramble.js); a click mid-scramble finishes it and starts the next.
// With reduced motion too: the letters change in place and nothing travels; only the blocks' glide is left out.
const TEXT = 'h1.name, [data-i18n], #age, #ageSuffix, #skills, .rail button, .rail-hint';
// the cards that show: in card mode the current one and the one just passed, which lies half uncovered beside it
const shownCards = () => (root.classList.contains('tcg') ? slots.slice(Math.max(deck.current() - 1, 0), deck.current() + 1) : slots);
const textOnScreen = () => {
  const shown = shownCards();
  return [...document.querySelectorAll(TEXT)].filter((el) => {
    const slot = el.closest('.deck-slot'), r = el.getBoundingClientRect();
    return (!slot || shown.includes(slot)) && r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  });
};
// the new text can take more or fewer lines: a card's blocks glide to their new places instead of jumping
function applyGliding(lang) {
  const blocks = shownCards().flatMap((sl) => [...sl.querySelector('.card').children]);
  const tops = blocks.map((b) => b.offsetTop);
  apply(lang);
  if (root.classList.contains('tcg') ? reduced.matches : calm()) return;
  blocks.forEach((b, i) => {
    const dy = tops[i] - b.offsetTop;
    if (dy) b.animate({ translate: [`0 ${dy}px`, '0 0'] }, { duration: 450, easing: 'cubic-bezier(.2, .7, .2, 1)', composite: 'add' });
  });
}
let stopScramble = () => {};
function switchTo(lang) {
  if (lang === current) return;
  current = lang;
  saveLang(storage, lang);
  stopScramble();
  for (const b of langButtons) b.setAttribute('aria-pressed', b.dataset.lang === lang); // the press answers at once
  stopScramble = scramble(textOnScreen, () => applyGliding(lang), lang === 'ja');
}
const langButtons = document.querySelectorAll('[data-lang]');
for (const b of langButtons) b.addEventListener('click', () => switchTo(b.dataset.lang));
