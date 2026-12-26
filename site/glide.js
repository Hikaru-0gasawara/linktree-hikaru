// Plain mode: the page glides after the mouse wheel. A notch asks for a jump of about 100px, which the browser makes in a single
// frame where the system's animations are off; here the notches add up to a place the page eases to. A trackpad already sends small
// steps, so it scrolls natively, like touch and the scrollbar. With the focus outside the page's box
// (nothing focused, or one of the switches) the scrolling keys would go to the window, which does not scroll: those glide from here too.

const KEYS = { ArrowDown: 0.12, ArrowUp: -0.12, PageDown: 0.85, PageUp: -0.85, ' ': 0.85, End: Infinity, Home: -Infinity }; // in screens

// where a value is after dt ms on its way to `to`: the same path at any frame rate; tau is the time it takes to go 63% of the way
export const follow = (from, to, dt, tau) => to + (from - to) * Math.exp(-dt / tau);

export function initGlide(track, calm) {
  const root = document.documentElement;
  let to = null, at = 0, last = 0, raf = 0;
  const stop = () => { cancelAnimationFrame(raf); to = null; last = 0; };
  function step(now) {
    if (root.classList.contains('tcg')) { stop(); return; }
    at = follow(at, to, last ? Math.min(now - last, 50) : 16, 120);
    last = now;
    if (Math.abs(to - at) < 0.5) { track.scrollTop = to; stop(); return; }
    track.scrollTop = at;
    raf = requestAnimationFrame(step);
  }
  const go = (y) => {
    const end = Math.min(Math.max(y, 0), track.scrollHeight - track.clientHeight);
    if (calm()) { track.scrollTop = end; return; }
    if (to === null) { at = track.scrollTop; raf = requestAnimationFrame(step); }
    to = end;
  };
  track.addEventListener('wheel', (e) => {
    if (root.classList.contains('tcg') || calm() || e.ctrlKey || e.shiftKey) return;
    if (!e.deltaY || !(e.deltaMode === 1 || e.wheelDeltaY % 120 === 0)) { stop(); return; }
    e.preventDefault();
    go((to ?? track.scrollTop) + e.deltaY * (e.deltaMode === 1 ? 33 : 1)); // deltaMode 1: lines
  }, { passive: false });
  // whatever else moves the page takes over at once
  for (const type of ['pointerdown', 'touchstart']) addEventListener(type, stop, { passive: true });
  addEventListener('keydown', (e) => {
    const screens = KEYS[e.key];
    const native = track.contains(e.target) || (e.key === ' ' && e.target !== document.body); // a focused button keeps its space bar
    if (root.classList.contains('tcg') || !screens || native || e.ctrlKey || e.altKey || e.metaKey) { stop(); return; }
    e.preventDefault();
    go((to ?? track.scrollTop) + screens * (e.key === ' ' && e.shiftKey ? -1 : 1) * track.clientHeight);
  });
  return go;
}
