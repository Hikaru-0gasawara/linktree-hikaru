// The language switch, in two beats. First every visible letter of the old text starts to scramble; then the new text takes its
// place, still scrambled, and its letters settle one by one. Portuguese and English form in reading order, each block from its
// first letter to its last. Japanese forms the way it is written on a page of columns: from the right edge to the left, each
// column from the top, more at random. Spaces and punctuation stand still, so the words keep their shape.
// Each letter keeps its real character, unseen, and shows a random one over it (styles.css .scr): the text never reflows.
// kind, randomChar, readingAt and columnAt are pure (tested); scramble drives the page and returns a stop that finishes at once.
export const OUT = 260; // ms the old text scrambles before the new one takes its place
const SPREAD = 300; // ms between the first and the last block starting to settle, down the page
const TICK = 60; // ms a random character holds before the next one

const POOLS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digit: '0123456789',
  kana: 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワンガギグゲゴ',
  kanji: '日本語技術開発状態公開中画面試作言語拠点専門情報安全計算機工学生名刺部品回路設計検証実装',
};
export const kind = (c) => (/[A-ZÀ-ÖØ-Þ]/.test(c) ? 'upper' : /[a-zß-öø-ÿ]/.test(c) ? 'lower' : /\d/.test(c) ? 'digit'
  : /[ぁ-ヺー]/.test(c) ? 'kana' : /[一-鿿]/.test(c) ? 'kanji' : null);

const hash = (n) => {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
};
const share = (n) => (hash(n) % 1000) / 1000;

export const randomChar = (k, i, tick) => POOLS[k][hash(i * 131 + tick * 7919) % POOLS[k].length];

// how long a block of n characters takes to form: a label is quick, a paragraph never drags
export const formTime = (n) => Math.min(240 + 14 * n, 1100);
// when a character settles, in ms after the new text is in: the i-th of n in reading order...
export const readingAt = (i, n) => 60 + formTime(n) * (n > 1 ? i / (n - 1) : 0);
// ...or by its place on the page (x, y in 0..1): the rightmost column first, jittered by seed
export const columnAt = (x, y, seed) => 60 + 1300 * (0.62 * (1 - x) + 0.1 * y + 0.28 * share(seed));

// the visible text nodes of an element, in order; a screen reader's hidden copy (.sr) is left alone
const textNodes = (el) => {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement.closest('.sr') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  return nodes;
};

// wraps every letter of els; returns the letters by block, and a restore that puts the original text nodes back
function wrap(els) {
  const undo = [];
  const blocks = els.map((el) => {
    const letters = [];
    for (const node of textNodes(el)) {
      const run = document.createElement('span'); // one box per text node: the letters must not become a flex parent's items
      for (const ch of node.data) {
        const k = kind(ch);
        if (!k) { run.append(ch); continue; }
        const span = Object.assign(document.createElement('span'), { textContent: ch });
        letters.push({ span, k });
        run.append(span);
      }
      node.replaceWith(run);
      undo.push(() => run.replaceWith(node));
    }
    return letters;
  });
  return { blocks, restore: () => { for (const u of undo) u(); } };
}

// find() returns the elements whose text is on screen, in the current language; swap() puts the new language in
export function scramble(find, swap, columns) {
  let raf = 0, swapped = false;
  const old = wrap(find());
  let restore = old.restore;
  // a letter is scrambled from `on` to `off` (ms)
  let letters = old.blocks.flat().map((l, i) => ({ ...l, i, on: 160 * share(i), off: Infinity }));
  function turn() {
    restore();
    swap();
    swapped = true;
    // in reading order: down the page, and along a row from its start
    const els = find().map((el) => ({ el, r: el.getBoundingClientRect() }));
    els.sort((a, b) => (Math.abs(a.r.top - b.r.top) > 6 ? a.r.top - b.r.top : a.r.left - b.r.left));
    const { blocks, restore: undo } = wrap(els.map(({ el }) => el));
    restore = undo;
    if (columns) {
      const at = blocks.flat().map((l) => ({ l, r: l.span.getBoundingClientRect() }));
      const range = (k) => { const v = at.map(({ r }) => r[k]), lo = Math.min(...v); return [lo, Math.max(...v) - lo || 1]; };
      const [x0, w] = range('left'), [y0, h] = range('top');
      letters = at.map(({ l, r }, i) => ({ ...l, i, on: 0, off: OUT + columnAt((r.left - x0) / w, (r.top - y0) / h, i) }));
    } else {
      letters = blocks.flatMap((ls, b) => {
        const start = OUT + SPREAD * (blocks.length > 1 ? b / (blocks.length - 1) : 0);
        return ls.map((l, i) => ({ ...l, i: i + b * 97, on: 0, off: start + readingAt(i, ls.length) }));
      });
    }
  }
  const start = performance.now();
  function paint(t) {
    letters = letters.filter((l) => {
      if (t >= l.off) { l.span.className = ''; return false; }
      if (t < l.on) return true;
      const tick = Math.floor((t + (l.i * 23) % TICK) / TICK); // each letter on its own beat: a shimmer, not a flash
      if (tick !== l.tick) { l.tick = tick; l.span.className = 'scr'; l.span.dataset.c = randomChar(l.k, l.i, tick); }
      return true;
    });
  }
  const stop = () => { cancelAnimationFrame(raf); restore(); if (!swapped) swap(); restore = () => {}; swapped = true; };
  const step = (now) => {
    const t = Math.max(now - start, 0);
    if (!swapped && t >= OUT) turn();
    paint(t);
    if (swapped && !letters.length) stop(); else raf = requestAnimationFrame(step);
  };
  paint(0);
  raf = requestAnimationFrame(step);
  return stop;
}
