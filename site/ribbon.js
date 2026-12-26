// Plain mode's background body: a ribbon of light threads, like a bundle of fibre, weaving down the whole page behind the content.
// It is tied to the page: it passes behind every picture, in that project's colour, and crosses to the next one in between. Only the
// scroll moves it. Its clock is the place on the page, followed on a soft spring: scrolling down it twists, ripples, trails its edges like
// cloth and runs light along its threads; scrolling up it all runs back; when the page stops it eases out and lies still. A second, wider
// and fainter one drifts far behind. The graphics card draws it: a frame costs the page a few numbers, and a still page costs nothing.
import { springStep } from './deck.js';

const ROWS = 200, COLS = 14; // the mesh of one ribbon: along the screen, and across the ribbon

// where the ribbon goes, from the pictures' boxes [x, y, w, h]: its middle and half its width at each one. Beside the text, behind the
// pictures; where the pictures fill the screen there is no beside, so it keeps to the edges, a side per picture
export function waypoints(boxes, width) {
  return boxes.map(([x, y, w, h], i) => {
    const narrow = width < 900;
    return [narrow ? width * (i % 2 ? 0.96 : 0.04) : x + w / 2, y + h / 2, narrow ? width * 0.3 : Math.min(w * 0.42, 230)];
  });
}

const VERTEX = (n) => `#version 300 es
precision highp float;
in vec2 p; // 0..1 down the screen, -1..1 across the ribbon
uniform vec2 size, turn;
uniform float y, t, drag, far, stir;
uniform vec3 way[${n}], tint[${n}];
out float v, s, face;
out vec3 color;
vec3 path(float at) {
  vec3 w = way[0];
  color = tint[0];
  for (int i = 1; i < ${n}; i++) {
    float a = way[i - 1].y, k = smoothstep(a + (way[i].y - a) * turn.x, a + (way[i].y - a) * turn.y, at);
    w = mix(w, way[i], k);
    color = mix(color, tint[i], k);
  }
  return w;
}
void main() {
  float at = y + (p.x * 1.5 - .25) * size.y; // the place on the page
  v = p.y;
  vec3 w = path(at), next = path(at + 6.);
  vec2 along = normalize(vec2(next.x - w.x, 6.));
  if (far > 0.) { // the far one: slower than the page, wide, on a course of its own
    at -= y * .7;
    w = vec3(size.x * (.5 + .34 * sin(at / 830. + t * .06)), 0., max(size.x * .26, 190.));
    along = vec2(0., 1.);
  }
  s = at / 620.;
  float half_ = w.z * (.78 + .3 * sin(s * 1.9 + t * .21));
  float turned = s * 2.3 + 1.1 * sin(s * 1.4 - t * .27) + t * .13;
  face = cos(turned);
  float out_ = v * half_ * face + half_ * (.3 * sin(v * 2.4 + s * 3.1 - t * .55) + .34 * sin(s * 2.1 + t * .33) + stir * .2 * sin(s * 5.2 - t * 1.3 + v * 1.4));
  vec2 q = vec2(w.x, at) + vec2(along.y, -along.x) * out_;
  q.y += v * half_ * sin(turned) * .5 + drag * (.25 + v * v) * (.7 + .3 * sin(s * 5. + v * 2.));
  q.y -= far > 0. ? y * .3 : y;
  gl_Position = vec4(q.x / size.x * 2. - 1., 1. - q.y / size.y * 2., 0., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in float v, s, face;
in vec3 color;
uniform float t, far, glow, stir;
out vec4 o;
void main() {
  float q = (v * .5 + .5) * mix(30., 22., far), w = fwidth(q);
  float thread = 1. - smoothstep(.35, 1.25, abs(fract(q) - .5) / w);
  thread = mix(thread, .55, smoothstep(.25, .8, w)); // packed threads, where the ribbon turns away, run together into a sheen
  float h = fract(sin(floor(q) * 91.7) * 437.5);
  float sheen = pow(1. - abs(face), 2.);
  float pulse = pow(fract(s * .42 - t * (.06 + .09 * h) + h * 7.), 26.) * step(.45, h) * thread;
  float side = 1. - smoothstep(.55, 1., abs(v));
  float light = (.05 + .1 * sheen + thread * (.13 + .3 * sheen + .25 * h * h) * (1. + stir)) * side + pulse * (1. - far) * (.3 + .7 * stir);
  o = vec4(mix(color, vec3(.91, .89, .83), pulse * .7) * light, light) * glow;
}`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// colors: one #rrggbb per picture. Returns set(boxes): the pictures' places on the page, whenever they change
export function initRibbon(track, colors, calm) {
  const root = document.documentElement;
  const canvas = Object.assign(document.createElement('canvas'), { className: 'ribbon' });
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return () => {}; // the page is whole without it
  document.querySelector('.stars').after(canvas);

  let at = {}, way = null, width = 0, height = 0;
  function setup() {
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX(colors.length)], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const mesh = [];
    for (let r = 0; r < ROWS; r++) { // a strip per row, joined by repeated corners
      for (let c = 0; c <= COLS; c++) for (const k of [0, 1]) mesh.push((r + k) / ROWS, c / COLS * 2 - 1);
      mesh.push((r + 1) / ROWS, 1, (r + 1) / ROWS, -1);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE); // light adds up
    at = Object.fromEntries(['size', 'turn', 'y', 't', 'drag', 'far', 'glow', 'stir', 'way', 'tint'].map((k) => [k, gl.getUniformLocation(program, k)]));
    gl.uniform3fv(at.tint, colors.flatMap(rgb));
    place();
  }
  function place() {
    if (!way) return;
    const narrow = width < 900, dpr = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at.size, width, height);
    gl.uniform2f(at.turn, ...(narrow ? [0.5, 1] : [0.2, 0.85])); // on a phone it crosses in the gap before the next picture
    gl.uniform3fv(at.way, way.flat());
  }

  const off = () => root.classList.contains('tcg') || calm();
  let raf = 0, last = 0, y = 0, late = null, vel = 0; // late: the ribbon's own place, behind the page's while it moves
  function draw() {
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(at.y, y);
    gl.uniform1f(at.t, 40 + late / 170);
    gl.uniform1f(at.drag, 170 * Math.tanh((y - late) / 650));
    gl.uniform1f(at.stir, Math.tanh(Math.abs(vel) / 900));
    for (const [far, glow] of [[1, 0.3], [0, width < 900 ? 0.34 : 0.85]]) { // on a phone it passes behind the text
      gl.uniform1f(at.far, far);
      gl.uniform1f(at.glow, glow);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, ROWS * (COLS * 2 + 4));
    }
  }
  function frame(now) {
    raf = 0;
    if (off()) { [late, vel, last] = [null, 0, 0]; return; }
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
    last = now;
    y = track.scrollTop;
    [late, vel] = springStep(late ?? y, vel, y, dt, 5);
    const still = Math.abs(y - late) < 1 && Math.abs(vel) < 5;
    if (still) [late, vel, last] = [y, 0, 0];
    draw();
    if (!still) raf = requestAnimationFrame(frame);
  }
  const wake = () => { raf ||= requestAnimationFrame(frame); };
  track.addEventListener('scroll', wake, { passive: true });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); // a phone may drop it in the background: ask for it back
  canvas.addEventListener('webglcontextrestored', () => { setup(); wake(); });
  setup();
  return function set(boxes) {
    [width, height] = [canvas.clientWidth, canvas.clientHeight];
    way = waypoints(boxes, width);
    if (off()) { [late, vel] = [null, 0]; return; }
    place();
    y = track.scrollTop;
    late ??= y;
    draw(); // at once: a new size has just wiped the canvas
    wake();
  };
}
