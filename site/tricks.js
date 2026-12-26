// what each critter does when it is shaken (critters.js finds the shake). Everything here is thrown away when it ends: the bits
// are small elements whose whole flight is worked out first and handed to one Web Animation, so nothing runs per frame

// a shake: the hand turns back 4 times within a second, each swing 20px or more, along a line. Going round in circles turns back
// just as often, but it encloses an area: that is a whirl, which only spins the critter (physics.js). Feed it (x, y, ms)
export function shakeMeter() {
  const axes = [0, 1].map(() => ({ peak: null, dir: 0, turns: [] }));
  let path = [];
  const fourTurns = (m, v, t) => {
    m.peak ??= v;
    if ((v - m.peak) * m.dir > 0) { m.peak = v; return false; } // still going the same way
    if (Math.abs(v - m.peak) < 20) return false;
    if (m.dir) m.turns.push(t);
    m.dir = Math.sign(v - m.peak);
    m.peak = v;
    m.turns = m.turns.filter((u) => t - u < 1000);
    return m.turns.length === 4;
  };
  return (x, y, t) => {
    path = path.filter((p) => t - p.t < 1000);
    path.push({ x, y, t });
    const axis = axes.filter((m, i) => fourTurns(m, i ? y : x, t))[0];
    if (!axis) return false;
    const swings = path.filter((p) => p.t >= axis.turns[0]), o = swings[0];
    for (const m of axes) m.turns = [];
    let area = 0, length = 0;
    swings.reduce((p, q) => {
      area += ((p.x - o.x) * (q.y - o.y) - (q.x - o.x) * (p.y - o.y)) / 2;
      length += Math.hypot(q.x - p.x, q.y - p.y);
      return q;
    });
    return Math.abs(area) < 0.03 * length ** 2; // a circle gives 0.05, a line 0
  };
}

// pixel art: rows of palette letters, '.' is empty
export const ART = {
  petal: [['.pp', 'ppP', 'pP.'], { p: '#f9bfd5', P: '#e98db2' }],
  flower: [['.w.w.', 'wwwww', '.wyw.', 'wwwww', '.w.w.', '..g..', '.lg..', '..gl.', '..g..', '..g..'], { w: '#f3eee0', y: '#e8b83a', g: '#3f8f4a', l: '#66b85f' }],
  peach: [['...gg..', '..Og...', '.ooOoo.', 'oooOooo', 'oooOoop', '.ooopp.', '..opp..'], { o: '#ffb38a', O: '#e07a5f', p: '#f2789a', g: '#5fae57' }],
  flake: [['s.s.s', '.sss.', 'ssSss', '.sss.', 's.s.s'], { s: '#dff1ff', S: '#ffffff' }],
  drop: [['.d.', '.d.', 'dDd', 'ddd', '.d.'], { d: '#6fc3f0', D: '#d8f3ff' }],
  coin: [['.cc.', 'cCCc', 'cxCc', 'cCxc', 'cCCc', '.cc.'], { c: '#b98a1e', C: '#ffd75e', x: '#dba92c' }],
  stone: [['.sss.', 'sSSsd', 'ssssd', '.sdd.'], { s: '#8d8574', S: '#b5ad99', d: '#5f594c' }],
  leaf: [['.ll', 'lLl', 'll.'], { l: '#57a64f', L: '#86cf78' }],
  vine: [['.gg.....', 'gGGg....', 'G..Gg..g', '....GggG', '.....GG.'], { g: '#6cc05f', G: '#3c8a45' }],
  grass: [['gggggg', 'gGggGg', 'bgbbgb', 'bbBbbb', 'bBbbbB', 'bbbbBb'], { g: '#6bb043', G: '#4f8a30', b: '#8a6142', B: '#6b4930' }],
  rock: [['ssssss', 'sSssds', 'ssssss', 'sdssSs', 'ssssss', 'sSsdss'], { s: '#8b8b8b', S: '#a8a8a8', d: '#6c6c6c' }],
  gem: [['ssssss', 'scssss', 'sCcscs', 'ssssCs', 'scsscs', 'ssssss'], { s: '#8b8b8b', c: '#5fe0dc', C: '#d2fffb' }],
  puff: [['.www.', 'wwwww', 'wwwwW', 'wwwWW', '.WWW.'], { w: '#f2efe6', W: '#b9b5aa' }],
  bubble: [['..ccc..', '.c...c.', 'cW....c', 'cW....c', 'c.....c', '.c...c.', '..ccc..'], { c: '#8fd8f5', W: '#ffffff' }],
  jet: [['.dd.', 'dDDd', 'dDdd', '.dd.'], { d: '#3fa9e8', D: '#c4ecff' }],
  wave: [['..www.....', '.wWWww....', 'wWbbbww...', 'Wbbbbbww..', 'bbbbBbbbww', 'bbBbbbbbbb', 'bbbbbbBbbb', 'BbbbbbbbbB', 'bbbBbbbbbb', 'bBbbbbBbbb'], { w: '#ffffff', W: '#bfe6ff', b: '#3d9be0', B: '#2b7cc0' }],
  shard: [['gG', 'Gg'], { g: '#5fae4a', G: '#2f6b2a' }],
  // the toys (toys.js)
  ball: [['...yyyy...', '.yywyyyyy.', '.yyywyyyw.', 'yyyywyywyy', 'yyyywyywyY', 'yyyywyywyY', 'yyyywyywYY', '.yywyyywY.', '.ywyyyyYY.', '...YYYY...'], { y: '#d3e34f', Y: '#a5b92b', w: '#fafbe6' }],
  yarn: [['...lppp...', '.llpPpppp.', '.lpPppPpp.', 'lpPppPppPp', 'pPppPppPpp', 'pppPppPppP', 'ppPppPppPp', '.PppPppPp.', '.ppPppPpp.', '...pPpp...'], { p: '#d9699b', P: '#a83f70', l: '#f5abc9' }],
  beach: [['...ccoo...', '.ttccooov.', '.ttccoovv.', 'tttccoovvv', 'tttccoovvv', 'tttccoovvv', 'tttccoovvv', '.ttccoovv.', '.ttccooov.', '...ccoo...'], { o: '#f2884b', c: '#fbf1dc', t: '#2fa7a0', v: '#7a5cc4' }],
  bone: [['.bb.........bb.', 'bbbb.......bbbb', 'bbbbbbbbbbbbbbb', '.bbbbbbbbbbbbB.', 'bbbbBBBBBBBbbbB', 'bbbB.......bbBB', '.BB.........BB.'], { b: '#f4ead2', B: '#cdbb93' }],
  sword: [['..........aaa.', '.........aAAaa', '........aAAAaa', '.......aAAAaa.', '......aAAAaa..', '......aAAaa...', '.....aAAaa....', '..g.aAAaa.....', '..ggaAaa......', '...ggaa.......', '..rrggg.......', '.rRr..gg......', 'rRr...........', 'gr............'], { a: '#e58a3c', A: '#ffd9a0', g: '#6d5bd0', r: '#5a3426', R: '#8a5640' }],
  boomerang: [['.kkk........', 'kmmmkk......', 'kwwmmmkk....', '.kwwmmmmk...', '..kkmmmmmk..', '....kkmmmmk.', '......kmmmk.', '......kmmmk.', '.....kmmmk..', '.....kwwmk..', '.....kwwk...', '......kk....'], { m: '#c46a2e', k: '#6b3413', w: '#f3d36b' }],
};
const drawn = new Map();
export function draw(name, tint = '') { // tint: another colour for the letter w
  const key = name + tint;
  if (!drawn.has(key)) {
    const [rows, colours] = ART[name], cell = 3, c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = rows[0].length * cell; c.height = rows.length * cell;
    rows.forEach((row, y) => [...row].forEach((k, x) => {
      if (k === '.') return;
      g.fillStyle = k === 'w' && tint ? tint : colours[k];
      g.fillRect(x * cell, y * cell, cell, cell);
    }));
    drawn.set(key, { url: c.toDataURL(), w: c.width, h: c.height });
  }
  return drawn.get(key);
}

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const times = (n, f) => { for (let i = 0; i < n; i++) f(i); };

let layer = null;
function bit(art) {
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'bits';
    layer.setAttribute('aria-hidden', 'true');
    document.querySelector('.critters').after(layer);
  }
  const el = document.createElement('b');
  if (art.text) { el.textContent = art.text; el.style.color = art.colour; }
  else el.style.cssText = `width:${art.w}px;height:${art.h}px;margin:${-art.h / 2}px 0 0 ${-art.w / 2}px;background:url(${art.url})`;
  layer.append(el);
  return el;
}

// one bit's flight. Speeds in px/s, g in px/s², life in s, delay in ms; at `floor` it bounces, keeping that part of its speed
function toss(art, x, y, { vx = 0, vy = 0, g = 1400, spin = 0, sway = 0, floor = Infinity, bounce = 0, life = 1.2, delay = 0 }) {
  const el = bit(art), dt = 1 / 30, frames = [], bottom = floor - (art.h ?? 0) / 2;
  let a = 0;
  for (let t = 0; t <= life; t += dt) {
    frames.push({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${a.toFixed(0)}deg)`, opacity: Math.min(1, (life - t) / 0.35) });
    vy += g * dt; x += (vx + sway * Math.sin(t * 4)) * dt; y += vy * dt; a += spin * dt;
    if (y > bottom) { y = bottom; vy *= -bounce; vx *= 0.6; spin *= 0.5; }
  }
  el.animate(frames, { duration: life * 1000, delay, fill: 'both' }).onfinish = () => el.remove();
}

const middle = (c) => { const r = c.el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; };
// the body, apart from the walk
const body = (c, frames, options) => c.el.firstChild.animate(frames, options);
export function hop(c, height, delay = 0) { // `translate` adds to the walk's transform, so nobody loses their way
  if (c.air) return;
  c.el.animate([{ translate: '0 0', easing: 'cubic-bezier(.33, .67, .67, 1)' }, { translate: `0 ${-height}px`, easing: 'cubic-bezier(.33, 0, .67, .33)' }, { translate: '0 0' }],
    { duration: 2000 * Math.sqrt(2 * height / 2600), delay });
}

// trick(critter, { all, floor, retag, away, back }) → how long it lasts, in ms. `floor`: the ground's y; retag: puts the name
// over the critter again; away and back: off the page, and in again from above
export const TRICKS = {
  petals(c) { // Sakura: cherry blossom
    const { x, y } = middle(c);
    times(18, () => toss(draw('petal'), x, y, { vx: rand(-130, 130), vy: rand(-190, -40), g: 90, sway: rand(40, 110), spin: rand(-200, 200), life: rand(1.8, 2.8) }));
    return 2800;
  },
  letters(c) { // Kana: the Japanese syllables
    const { x, r } = middle(c);
    ['カ', 'ナ', 'ニャ', 'ー', '!'].forEach((text, i) => toss({ text, colour: pick(['#ffd75e', '#8fd3f4', '#f9bfd5', '#a8e08f']) }, x - 40 + i * 18, r.top - 8, { vy: -110, g: 0, sway: 24, life: 1.7, delay: i * 130 }));
    return 2300;
  },
  flowers(c, { floor }) { // Hana: a flower bed, wherever she is held over
    const { x } = middle(c);
    times(9, (i) => {
      const art = draw('flower', pick(['#f3eee0', '#f58fb4', '#ffd75e', '#b79bf0', '#ff9a76'])), el = bit(art), at = `translate(${(x + (i - 4) * 24 + rand(-6, 6)).toFixed(1)}px, ${floor - art.h / 2}px)`;
      el.style.transformOrigin = '50% 100%';
      el.animate([{ transform: `${at} scale(0)`, easing: 'cubic-bezier(.2, 1.6, .4, 1)' }, { transform: `${at} scale(1.15)`, offset: 0.15 }, { transform: `${at} scale(1.15)`, offset: 0.85, easing: 'ease-in' }, { transform: `${at} scale(1.15, 0)` }],
        { duration: 3000, delay: Math.abs(i - 4) * 90, fill: 'both' }).onfinish = () => el.remove();
    });
    return 3400;
  },
  peaches(c, { floor }) { // Momo: a peach
    const { x, y } = middle(c);
    times(7, (i) => toss(draw('peach'), x, y, { vx: (i - 3) * 55 + rand(-20, 20), vy: rand(-420, -220), spin: rand(-300, 300), floor, bounce: 0.55, life: 2.4 }));
    return 2400;
  },
  giant(c, { retag }) { // Sansão: Samson, all strength
    body(c, [{ scale: 1 }, { scale: '1.25 .8', offset: 0.06 }, { scale: 2.4, offset: 0.16 }, { scale: 2.2, offset: 0.2 }, { scale: 2.2, offset: 0.88 }, { scale: '.85 1.1', offset: 0.96 }, { scale: 1 }], { duration: 3400 });
    for (const ms of [560, 3420]) setTimeout(retag, ms, c); // the name moves up over his head, and back
    return 3400;
  },
  snow(c, { floor }) { // Yuki: snow, over the whole page
    times(Math.min(60, Math.max(24, Math.round(innerWidth / 24))), () => {
      const vy = rand(150, 260);
      toss(draw('flake'), rand(0, innerWidth), -12, { vy, g: 0, sway: rand(20, 70), spin: rand(-60, 60), floor, life: floor / vy + 0.8, delay: rand(0, 1600) });
    });
    return 5000;
  },
  splash(c) { // Hana, the Labrador: a wet dog
    body(c, { rotate: ['0deg', '7deg', '-7deg', '7deg', '-7deg', '7deg', '-7deg', '7deg', '-7deg', '0deg'] }, { duration: 700 });
    times(26, (i) => {
      const { x, y } = middle(c), a = rand(-Math.PI, 0.15), v = rand(180, 420);
      toss(draw('drop'), x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 1000, life: 0.9, delay: i * 22 });
    });
    return 1600;
  },
  coins(c, { floor }) { // Ryo: the ryō, Japan's old gold coin
    const { x, r } = middle(c);
    times(16, (i) => toss(draw('coin'), x, r.top + 6, { vx: rand(-190, 190), vy: rand(-700, -420), spin: rand(-500, 500), floor, bounce: 0.4, life: 2.2, delay: i * 45 }));
    return 3000;
  },
  bubbles(c) { // Piplup: bubbles that drift up
    times(24, (i) => { const { x, y } = middle(c); toss(draw('bubble'), x + rand(-14, 14), y - 8, { vx: rand(-90, 90), vy: rand(-190, -70), g: -30, sway: rand(20, 80), life: rand(1.4, 2.4), delay: i * 45 }); });
    return 3500;
  },
  wave(c, { all, floor }) { // Mudkip: a wave rolls down the whole lane, and the others ride over it
    const tile = draw('wave'), el = bit({ url: tile.url, w: tile.w * 6, h: tile.h }), half = tile.w * 3, speed = 620, last = innerWidth + 2 * half;
    const at = (d) => (c.dir > 0 ? d - half : innerWidth + half - d), y = floor - tile.h / 2;
    el.animate([0, last].map((d) => ({ transform: `translate(${at(d)}px, ${y}px) scaleX(${-c.dir})` })), { duration: last / speed * 1000, fill: 'both' }).onfinish = () => el.remove();
    times(Math.round(last / 45), (i) => toss(draw('drop'), at(i * 45), floor - tile.h, { vx: c.dir * rand(60, 260), vy: rand(-330, -140), g: 1100, floor, life: 0.8, delay: i * 45 / speed * 1000 }));
    for (const o of all) if (o !== c) { const x = middle(o).x; hop(o, rand(34, 52), Math.max(0, (c.dir > 0 ? x : innerWidth - x) / speed * 1000)); }
    return last / speed * 1000 + 900;
  },
  jet(c, { floor }) { // Totodile: a jet of water, forward, for as long as it lasts
    times(44, (i) => setTimeout(() => {
      const { x, y } = middle(c);
      toss(draw('jet'), x + c.dir * c.w * 0.4, y - c.h * 0.2, { vx: c.dir * rand(430, 560), vy: rand(-270, -190), g: 900, floor, bounce: 0.25, life: 1.1 });
    }, i * 30));
    return 2600;
  },
  night(c, { all }) { // Darkrai: night falls round it, and the others doze off
    const { x, y } = middle(c), dark = bit({ text: ' ' });
    dark.className = 'night';
    dark.style.background = `radial-gradient(circle at ${x}px ${y}px, #0a051800 50px, #0a0518e0 340px)`;
    dark.animate({ opacity: [0, 1, 1, 0], offset: [0, 0.18, 0.8, 1] }, { duration: 3600, fill: 'both' }).onfinish = () => dark.remove();
    all.forEach((o) => {
      const { walk } = o;
      if (o === c || o.held || walk?.playState !== 'running' || o.air) return;
      walk.pause();
      o.el.classList.add('stop');
      setTimeout(() => { if (o.walk === walk && walk.playState === 'paused' && !o.held) { o.el.classList.remove('stop'); walk.play(); } }, 3300);
      const { x: ox, r } = middle(o);
      times(3, (i) => toss({ text: 'z', colour: '#cdbcff' }, ox, r.top - 4, { vx: 10, vy: -34, g: 0, sway: 22, life: 1.3, delay: 500 + i * 750 + rand(0, 300) }));
    });
    return 3700;
  },
  quake(c, { all, floor }) { // Toph: the earth itself; the wave runs out from under her
    const { x } = middle(c);
    document.querySelector('.ground').animate({ translate: ['0 0', '-4px 2px', '4px -2px', '-3px 1px', '3px 0', '0 0'] }, { duration: 600 });
    times(16, () => { const d = rand(-240, 240); toss(draw('stone'), x + d, floor, { vx: d * 0.4, vy: rand(-620, -300), spin: rand(-400, 400), floor, bounce: 0.25, life: 1.5, delay: Math.abs(d) * 0.8 }); });
    for (const o of all) { const d = Math.abs(middle(o).x - x); if (o !== c) hop(o, Math.max(14, 70 - d / 14), d * 0.8); }
    return 1800;
  },
  vines(c) { // Bulbasaur: two vines that lash out and leaf
    const vine = draw('vine');
    for (const side of [1, -1]) {
      const el = document.createElement('b'), pose = (len, turn) => `scaleX(${side}) rotate(${turn}deg) scaleX(${len})`;
      el.style.cssText = `left:50%;top:35%;width:${vine.w * 6}px;height:${vine.h}px;background:url(${vine.url}) repeat-x;transform-origin:0 50%`;
      c.el.append(el);
      el.animate([{ transform: pose(0, -50) }, { transform: pose(1, -50), offset: 0.2 }, { transform: pose(1, 12), offset: 0.38 }, { transform: pose(1, -40), offset: 0.55 }, { transform: pose(1, 8), offset: 0.72 }, { transform: pose(0, -20) }],
        { duration: 1700, easing: 'ease-in-out', fill: 'both' }).onfinish = () => el.remove();
    }
    const { x, y } = middle(c);
    times(10, () => toss(draw('leaf'), x + rand(-110, 110), y - rand(10, 70), { vy: rand(-60, 0), g: 160, sway: 70, spin: rand(-180, 180), life: 1.7, delay: rand(300, 900) }));
    return 2600;
  },
  blocks(c, { floor }) { // Steve: hurt red for a moment, and his blocks fall out
    const { x, y } = middle(c);
    c.el.animate({ filter: ['none', 'sepia(1) saturate(7) hue-rotate(-50deg)', 'none'] }, { duration: 450, easing: 'steps(2, jump-none)' });
    ['grass', 'rock', 'gem', 'grass', 'rock', 'gem'].forEach((name, i) => toss(draw(name), x, y, { vx: (i - 2.5) * 62, vy: rand(-380, -240), floor, bounce: 0.18, life: 2.8, delay: i * 40 }));
    return 3000;
  },
  blast(c, { all, away, back }) { // Creeper: it hisses, swells, and goes off
    c.el.animate({ filter: ['none', 'brightness(2.4) saturate(.4)', 'none', 'brightness(2.4) saturate(.4)', 'none', 'brightness(3) saturate(.2)'] }, { duration: 1100 });
    body(c, { scale: [1, 1.1, 1.05, 1.2, 1.15, 1.45] }, { duration: 1100 });
    setTimeout(() => {
      const { x, y } = middle(c);
      away(c);
      times(20, () => { const a = rand(0, Math.PI * 2), v = rand(60, 260); toss(draw('puff'), x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -60, spin: rand(-90, 90), life: rand(0.6, 1.2) }); });
      times(24, () => { const a = rand(0, Math.PI * 2), v = rand(200, 620); toss(draw('shard'), x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 150, spin: rand(-600, 600), life: 1.1 }); });
      for (const o of all) { const m = middle(o), d = Math.hypot(m.x - x, m.y - y); if (o !== c && d < 420) hop(o, 110 - d / 5, d * 0.3); }
      setTimeout(back, 1500, c);
    }, 1080);
    return 3600;
  },
};
