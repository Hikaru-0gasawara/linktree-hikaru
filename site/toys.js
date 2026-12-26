import { draw, hop } from './tricks.js';

// things on the ground to play with. Anyone can pick one up and throw it, like a critter; the critters that like it (their `img`)
// run after it. pc: not on a phone, where the lane is short. round: it rolls (physics.js). The drawings are in tricks.js
const DOGS = ['yuki', 'lab', 'ryo'], CATS = ['sakura', 'kana', 'hana', 'momo', 'sansao'], WILD = ['totodile', 'darkrai'];
export const TOYS = [
  { art: 'ball', likes: [...DOGS, ...CATS, ...WILD], round: true },
  { art: 'yarn', likes: CATS, round: true },
  { art: 'bone', likes: DOGS, pc: true },
  { art: 'beach', likes: [...WILD, 'piplup', 'bulbasaur', 'mudkip', 'creeper'], round: true, pc: true },
  { art: 'sword', likes: ['steve'], pc: true, use: 'wield' },
  { art: 'boomerang', likes: ['toph'], pc: true, use: 'hurl' },
];
const RUN = 2.5; // how much faster than a walk they run after a toy
const rand = (a, b) => a + Math.random() * (b - a);

// the moves come from critters.js: all() the critters on the page, floor(), and what makes a critter or a toy move
export function initToys(container, { all, floor, pose, snap, xOf, play, stretch, fly, next, rest }) {
  const toys = TOYS.map((s) => {
    const art = draw(s.art), el = document.createElement('div'), i = document.createElement('i');
    el.className = s.pc ? 'critter toy pc' : 'critter toy';
    el.style.cssText = `width:calc(${art.w / 3 * 2}px * var(--crit));height:calc(${art.h / 3 * 2}px * var(--crit))`; // two pixels to a square
    i.style.backgroundImage = `url(${art.url})`;
    el.append(i);
    container.append(el); // in front of the critters
    const toy = { ...s, el, w: el.offsetWidth, h: el.offsetHeight, x: 0, a: 0, dir: 1, walk: null, timer: 0, held: false, air: false, fun: 0, settle };
    toy.x = snap(rand(0, innerWidth - toy.w));
    return toy;

    function settle() { // it lies still; while the game lasts, somebody comes for it
      toy.walk?.cancel();
      el.style.transform = pose(toy.x, toy.dir, 0, toy.a);
      if (toy.fun > 0) call(toy);
    }
  });

  function call(toy) { // the two nearest race for it
    const far = (c) => Math.abs(xOf(c) + c.w / 2 - toy.x - toy.w / 2);
    const free = all().filter((c) => toy.likes.includes(c.img) && !c.air && !c.held && !c.busy && !c.after && !c.has);
    for (const c of free.sort((a, b) => far(a) - far(b)).slice(0, 2)) chase(c, toy);
  }
  const pace = (c, k) => c.el.querySelector('s').getAnimations().forEach((a) => a.updatePlaybackRate(k));
  function chase(c, toy) {
    clearTimeout(c.timer);
    c.x = snap(xOf(c));
    c.dir = c.x + c.w / 2 < toy.x + toy.w / 2 ? 1 : -1;
    const at = c.dir > 0 ? Math.max(c.x, toy.x - c.w + 5) : Math.min(c.x, toy.x + toy.w - 5), x = toy.x; // nose to it, never backwards
    c.after = toy;
    stretch(c, snap(Math.min(Math.max(at, 0), Math.max(0, innerWidth - c.w))), RUN, () => {
      c.after = null;
      pace(c, 1);
      if (toy.air || toy.held || toy.x !== x) next(c); // somebody else was faster
      else USE[toy.use ?? 'bat'](c, toy);
    });
    pace(c, RUN);
  }

  const USE = {
    bat(c, toy) {
      toy.fun--;
      toy.air = true;
      hop(c, 8);
      fly(toy, { x: toy.x + toy.w / 2, y: floor() - toy.h / 2, a: toy.a }, { vx: c.dir * rand(150, 420), vy: -rand(350, 620), va: c.dir * rand(200, 600) });
      rest(c, rand(300, 800));
    },
    wield(c, toy) { // it goes about with it in hand for a while, cutting the air, and drops it
      toy.fun = 0;
      toy.air = true;
      c.has = toy;
      toy.walk?.cancel();
      c.el.append(toy.el); // from here on it moves and turns with the one who holds it
      const hold = (a) => ({ transform: `translate(${c.w * 0.58}px, ${-c.h * 0.34}px) rotate(${a}deg)` });
      toy.el.style.transformOrigin = '12% 88%'; // the grip
      play(toy, [hold(0), { ...hold(0), offset: 0.6 }, { ...hold(-55), offset: 0.75, easing: 'ease-in' }, { ...hold(70), offset: 0.85 }, hold(0)], 1800, Infinity);
      toy.timer = setTimeout(() => {
        const r = toy.el.getBoundingClientRect();
        toy.walk.cancel();
        toy.el.style.transformOrigin = '';
        container.append(toy.el);
        c.has = null;
        toy.dir = c.dir;
        fly(toy, { x: r.left + r.width / 2, y: Math.min(r.top + r.height / 2, floor() - toy.h / 2), a: 0 }, { vx: 0, vy: -200, va: c.dir * 300 });
      }, rand(8000, 13000));
      next(c);
    },
    hurl(c, toy) { // out, round and back to the hand that threw it, then to the ground
      toy.fun = 0;
      toy.air = true;
      const x = c.x + (c.dir > 0 ? c.w : 0), room = c.dir > 0 ? innerWidth - x - toy.w : x - toy.w, out = c.dir * Math.min(260, Math.max(room, 0)), n = 60;
      const at = (t) => [x - toy.w / 2 + out * Math.sin(Math.PI * t), -c.h * 0.45 - 45 * Math.sin(2 * Math.PI * t) * (t < 0.5 ? 1 : 0.4)];
      play(toy, Array.from({ length: n + 1 }, (_, i) => { const [u, y] = at(i / n); return { transform: pose(u, 1, y, c.dir * 1440 * i / n) }; }), 1700);
      toy.walk.onfinish = () => {
        hop(c, 6);
        fly(toy, { x: x, y: floor() + at(1)[1] - toy.h / 2, a: 0 }, { vx: c.dir * 40, vy: -150, va: c.dir * 200 });
      };
      rest(c, 2300);
    },
  };

  toys.forEach((t) => t.settle());
  (function idle() { // now and then somebody plays without being asked
    setTimeout(() => {
      const free = toys.filter((t) => t.w && !t.air && !t.held);
      const toy = free[Math.floor(Math.random() * free.length)];
      if (toy && !document.hidden) { toy.fun = 2; call(toy); }
      idle();
    }, rand(6000, 11000));
  })();
  return toys;
}
