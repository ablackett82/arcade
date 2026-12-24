// The parts of the picture that never move, painted once per world at full
// resolution: a floor under the ball, and a top layer (ramps, wires, apron) over it.
import * as T from '../table.js';
import { canvas, seeded, TAU, tint, fade, star, glow } from './util.js';

const PI = Math.PI;

function blob(c, x, y, r, color, a) { c.globalAlpha = a; c.drawImage(glow(color), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }

/** A lit tube: soft light, body, bright core. */
function neon(c, path, color, w = 6) {
  c.lineCap = c.lineJoin = 'round';
  c.save(); c.translate(3, 5); c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = w + 2; path(); c.stroke(); c.restore();
  c.save(); c.shadowColor = color; c.shadowBlur = 16; c.strokeStyle = tint(color, -0.25); c.lineWidth = w; path(); c.stroke(); c.restore();
  c.strokeStyle = tint(color, 0.25); c.lineWidth = w * 0.6; path(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = w * 0.2; path(); c.stroke();
}
const line = (c, pts) => () => { c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); };

function post(c, x, y, r, color) {
  c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.arc(x + 3, y + 5, r + 1, 0, TAU); c.fill();
  const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, 0, x, y, r * 1.1);
  g.addColorStop(0, '#fff'); g.addColorStop(0.4, color); g.addColorStop(1, tint(color, -0.6));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

const THEMES = {
  space: { wall: '#3cc8ff', rail: '#ff4db8', sling: ['#ff3c8a', '#7a1cff'] },
  blocks: { wall: '#7ad14a', rail: '#c98a4a', sling: ['#7ad14a', '#2f7a3a'] },
  safari: { wall: '#ffd23c', rail: '#ff8a3c', sling: ['#ffb03c', '#e0562c'] },
  arena: { wall: '#ff4d6d', rail: '#ff9a3c', sling: ['#ff3c4a', '#6a0f3a'] },
};

// ---- floors ----
function spaceFloor(c) {
  const rng = seeded(7);
  let g = c.createLinearGradient(0, 0, 0, T.H);
  g.addColorStop(0, '#0b0730'); g.addColorStop(0.45, '#1c0c4c'); g.addColorStop(0.75, '#2c0b52'); g.addColorStop(1, '#080420');
  c.fillStyle = g; c.fillRect(0, 0, T.W, T.H);
  c.globalCompositeOperation = 'lighter';
  for (const [x, y, r, col, a] of [[120, 160, 260, '#2c5cff', 0.5], [500, 120, 240, '#c81cff', 0.45], [560, 470, 220, '#ff2c8a', 0.35], [60, 520, 240, '#1cc8ff', 0.3], [300, 610, 330, '#ff5c1c', 0.45], [300, 610, 190, '#ffb03c', 0.5], [300, 910, 260, '#5c2cff', 0.5]]) blob(c, x, y, r, col, a);
  for (let i = 0; i < 90; i++) blob(c, rng() * T.W, rng() * T.H, 20 + rng() * 60, ['#5c3cff', '#ff3cc8', '#3cc8ff'][i % 3], 0.05 + rng() * 0.07);
  // the exploding star
  c.save(); c.translate(300, 610);
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * TAU + rng() * 0.1, len = 130 + rng() * 170, w = 0.02 + rng() * 0.03;
    g = c.createRadialGradient(0, 0, 20, 0, 0, len); g.addColorStop(0, 'rgba(255,240,180,0.5)'); g.addColorStop(0.35, 'rgba(255,130,60,0.22)'); g.addColorStop(1, 'rgba(255,40,140,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * len, Math.sin(a - w) * len); c.lineTo(Math.cos(a + w) * len, Math.sin(a + w) * len); c.fill();
  }
  for (const [r, col, a] of [[150, '#ff5cc8', 0.35], [112, '#ffb03c', 0.4], [78, '#ffe89a', 0.4]]) { c.strokeStyle = fade(col, a); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
  c.restore();
  for (let i = 0; i < 420; i++) { const s = rng() ** 3 * 1.7 + 0.35; c.fillStyle = `rgba(255,255,255,${0.25 + rng() * 0.7})`; c.fillRect(rng() * T.W, rng() * T.H, s, s); }
  for (let i = 0; i < 14; i++) { const x = rng() * T.W, y = rng() * T.H, r = 5 + rng() * 7; c.fillStyle = 'rgba(200,230,255,0.75)'; star(c, x, y, r, 4, 0.12); c.fill(); }
  c.globalCompositeOperation = 'source-over';
  planet(c, 92, 645, 34, '#3cb8ff', '#1c4cb8', false); planet(c, 508, 650, 30, '#ff9a5c', '#a83c5c', true); planet(c, 470, 345, 15, '#c8ff8a', '#3c8a5c', false); planet(c, 112, 352, 17, '#e0a8ff', '#6a3cb8', true);

  // the logo across the middle
  c.save(); c.textAlign = 'center'; c.font = 'italic 900 58px "Arial Black", "Avenir Next", Impact, system-ui, sans-serif';
  const word = 'SUPERNOVA', widths = [...word].map((ch) => c.measureText(ch).width), total = widths.reduce((a, b) => a + b, 0), fitK = Math.min(1, 316 / total);
  let along = -total / 2;
  [...word].forEach((ch, i) => {
    const mid = (along + widths[i] / 2) * fitK, a = mid / 520; along += widths[i];
    c.save(); c.translate(300, 1232); c.rotate(a); c.translate(0, -520); c.scale(fitK, fitK);
    c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = '#12042c'; c.strokeText(ch, 0, 0);
    c.lineWidth = 7; c.strokeStyle = '#ff3c9a'; c.strokeText(ch, 0, 0);
    const lg = c.createLinearGradient(0, -44, 0, 4); lg.addColorStop(0, '#fff'); lg.addColorStop(0.45, '#ffe23c'); lg.addColorStop(0.55, '#ff8a1c'); lg.addColorStop(1, '#ff2c5a');
    c.fillStyle = lg; c.fillText(ch, 0, 0); c.restore();
  });
  c.restore();
}

function planet(c, x, y, r, a, b, ring) {
  blob(c, x, y, r * 1.8, a, 0.35);
  const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, tint(a, 0.5)); g.addColorStop(0.5, a); g.addColorStop(1, b);
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = g; c.fill(); c.clip();
  c.globalAlpha = 0.25; c.fillStyle = b; for (let i = -2; i < 3; i++) { c.beginPath(); c.ellipse(x + i * 4, y + i * r * 0.42, r * 1.2, r * 0.11, 0.2, 0, TAU); c.fill(); }
  c.restore();
  if (ring) { c.strokeStyle = 'rgba(255,230,190,0.75)'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, r * 1.65, r * 0.45, -0.35, -0.25, PI + 0.25); c.stroke(); }
}

function blocksFloor(c) {
  const rng = seeded(21), P = 10; // chunky 10-unit pixels
  for (let y = 0; y < T.H; y += P) for (let x = 0; x < T.W; x += P) {
    const n = rng();
    let col;
    if (y < 510) { const v = 26 + n * 16 + (y / 510) * 14; col = `rgb(${v * 1.05},${v * 0.95},${v})`; } // the cave behind the blocks
    else if (y < 540) col = `rgb(${70 + n * 24},${46 + n * 16},${28 + n * 10})`;
    else { const v = n * 26; col = (Math.floor(x / 80) + Math.floor(y / 80)) % 2 ? `rgb(${84 + v},${148 + v},${58 + v * 0.6})` : `rgb(${76 + v},${138 + v},${52 + v * 0.6})`; }
    c.fillStyle = col; c.fillRect(x, y, P, P);
  }
  for (let i = 0; i < 26; i++) { const x = 20 + Math.floor(rng() * 56) * P, y = 560 + Math.floor(rng() * 40) * P; c.fillStyle = ['#ff5c6a', '#ffe23c', '#ffffff', '#c88aff'][i % 4]; c.fillRect(x, y - P, P, P); c.fillRect(x - P, y, P, P); c.fillRect(x + P, y, P, P); c.fillRect(x, y + P, P, P); c.fillStyle = '#fff3a0'; c.fillRect(x, y, P, P); }
  // a pond
  for (let y = 690; y < 760; y += P) for (let x = 220; x < 390; x += P) if (((x - 300) / 82) ** 2 + ((y - 722) / 32) ** 2 < 1) { c.fillStyle = rng() < 0.15 ? '#a8dcff' : `rgb(60,${130 + rng() * 26},225)`; c.fillRect(x, y, P, P); }
  const g = c.createLinearGradient(0, 480, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 510, T.W, 60);
}

function safariFloor(c) {
  const rng = seeded(33);
  let g = c.createRadialGradient(300, 420, 60, 300, 480, 620); g.addColorStop(0, '#9be06a'); g.addColorStop(0.55, '#5fbf52'); g.addColorStop(1, '#2a7a48');
  c.fillStyle = g; c.fillRect(0, 0, T.W, T.H);
  // mown stripes, a winding path, a lake
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,40,0,0.05)'; c.save(); c.translate(320, 450); c.rotate(0.3); c.fillRect(-600, -620 + i * 140, 1200, 70); c.restore(); }
  c.lineCap = 'round'; for (const [w, col] of [[64, '#b98f55'], [54, '#e6c88a']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(300, 1000); c.bezierCurveTo(330, 760, 90, 720, 220, 540); c.bezierCurveTo(330, 390, 540, 480, 520, 330); c.bezierCurveTo(500, 200, 330, 220, 310, 40); c.stroke(); }
  for (const [k, col] of [[1.12, '#e6d59a'], [1, '#3c9ae0'], [0.8, '#5cb8f5']]) { c.fillStyle = col; c.beginPath(); c.ellipse(455, 585, 92 * k, 58 * k, -0.2, 0, TAU); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3; for (const [x, y] of [[430, 570], [478, 592], [440, 612]]) { c.beginPath(); c.arc(x, y, 13, PI * 1.15, PI * 1.85); c.stroke(); }
  for (let i = 0; i < 260; i++) { const x = rng() * T.W, y = rng() * T.H; c.strokeStyle = rng() < 0.5 ? 'rgba(30,110,40,0.55)' : 'rgba(200,250,130,0.5)'; c.lineWidth = 2; c.beginPath(); for (const d of [-4, 0, 4]) { c.moveTo(x, y); c.lineTo(x + d, y - 7 - rng() * 4); } c.stroke(); }
  for (let i = 0; i < 70; i++) { const x = rng() * T.W, y = rng() * T.H, col = ['#fff', '#ffd23c', '#ff8ab8', '#c8a0ff'][i % 4]; c.fillStyle = col; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * TAU / 5) * 3.4, y + Math.sin(k * TAU / 5) * 3.4, 2.5, 0, TAU); c.fill(); } c.fillStyle = '#ff9a1c'; c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); }
  g = c.createRadialGradient(320, 460, 260, 320, 480, 640); g.addColorStop(0, 'rgba(10,50,20,0)'); g.addColorStop(1, 'rgba(6,40,30,0.75)'); c.fillStyle = g; c.fillRect(0, 0, T.W, T.H);
}

function arenaFloor(c) {
  const rng = seeded(66);
  let g = c.createLinearGradient(0, 0, 0, T.H); g.addColorStop(0, '#16020c'); g.addColorStop(0.5, '#3a0720'); g.addColorStop(1, '#0a0a24'); c.fillStyle = g; c.fillRect(0, 0, T.W, T.H);
  c.globalCompositeOperation = 'lighter';
  for (const [x, y, r, col, a] of [[300, 200, 340, '#ff1c3c', 0.45], [80, 420, 220, '#ff6a1c', 0.25], [560, 480, 240, '#c81c8a', 0.35], [300, 1010, 420, '#2c7aff', 0.7]]) blob(c, x, y, r, col, a);
  for (let i = 0; i < 260; i++) { const s = rng() ** 3 * 2 + 0.4; c.fillStyle = `rgba(255,220,220,${0.2 + rng() * 0.6})`; c.fillRect(rng() * T.W, rng() * T.H, s, s); }
  c.strokeStyle = 'rgba(255,90,120,0.14)'; c.lineWidth = 1.5;
  for (let r = -1; r < 16; r++) for (let q = -1; q < 10; q++) { const x = q * 78 + (r % 2 ? 39 : 0), y = 60 + r * 45; c.beginPath(); for (let k = 0; k <= 6; k++) c.lineTo(x + Math.cos(k * PI / 3 + PI / 6) * 44, y + Math.sin(k * PI / 3 + PI / 6) * 30); c.stroke(); }
  c.globalCompositeOperation = 'source-over';
  // home, at the bottom: what you are defending
  c.save(); c.beginPath(); c.arc(300, 1500, 760, 0, TAU); g = c.createRadialGradient(300, 1500, 600, 300, 1500, 760); g.addColorStop(0, '#123a7a'); g.addColorStop(0.85, '#2c7ae0'); g.addColorStop(1, '#a8e8ff'); c.fillStyle = g; c.fill(); c.clip();
  c.fillStyle = '#3cb86a'; for (const [x, y, rx, ry, a] of [[190, 800, 74, 26, 0.2], [400, 790, 60, 22, -0.3], [300, 850, 90, 24, 0], [90, 880, 60, 30, 0.4], [520, 860, 66, 30, -0.4]]) { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(rng() * 600, 780 + rng() * 160, 26 + rng() * 30, 5 + rng() * 5, 0, 0, TAU); c.fill(); }
  c.restore();
}

// ---- walls, rails and slingshots, on every floor ----
function furniture(c, world) {
  const th = THEMES[world], { x: ax, y: ay, R } = T.ARC;
  // outside the curve
  c.save(); c.beginPath(); c.rect(0, 0, T.W, ay); c.moveTo(ax + R + 1, ay); c.arc(ax, ay, R + 1, 0, PI, true); c.closePath();
  const g = c.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, '#05030f'); g.addColorStop(1, tint(th.wall, -0.88)); c.fillStyle = g; c.fill('evenodd'); c.restore();
  for (const [x, y] of [[26, 26], [614, 26]]) { c.strokeStyle = fade(th.wall, 0.35); c.lineWidth = 2; for (let r = 14; r < 74; r += 13) { c.beginPath(); c.arc(x < 300 ? 0 : 640, 0, r + y, x < 300 ? 0 : PI / 2, x < 300 ? PI / 2 : PI); c.stroke(); } }
  // plunger lane
  c.fillStyle = 'rgba(0,0,0,0.42)'; c.fillRect(597, 320, 35, 680);
  c.fillStyle = fade(th.wall, 0.55); for (let y = 400; y < 880; y += 60) { c.beginPath(); c.moveTo(605, y + 12); c.lineTo(614, y); c.lineTo(623, y + 12); c.lineTo(623, y + 18); c.lineTo(614, y + 6); c.lineTo(605, y + 18); c.fill(); }

  neon(c, () => { c.beginPath(); c.moveTo(6, 1000); c.lineTo(6, ay); c.arc(ax, ay, R + 2, PI, TAU); c.lineTo(634, 1000); }, th.wall, 7);
  neon(c, () => { c.beginPath(); c.moveTo(596, 1000); c.lineTo(596, ay); c.arc(ax, ay, 276, 0, -35 * PI / 180, true); }, th.wall, 6);
  // inlanes
  for (const m of [0, 1]) {
    const f = m ? (x) => 600 - x : (x) => x;
    neon(c, line(c, [[f(58), 722], [f(58), 800], [f(188), 861]]), th.rail, 6);
    post(c, f(58), 720, 7, th.rail);
    // slingshot: a plastic with a rubber round it
    const s = T.SLINGS[m], mid = [(s.a[0] + s.b[0] + s.c[0]) / 3, (s.a[1] + s.b[1] + s.c[1]) / 3];
    c.save(); c.translate(4, 6); c.fillStyle = 'rgba(0,0,0,0.5)'; line(c, [s.a, s.b, s.c])(); c.fill(); c.restore();
    const lg = c.createLinearGradient(s.a[0], s.a[1], s.c[0], s.c[1]); lg.addColorStop(0, th.sling[0]); lg.addColorStop(1, th.sling[1]); c.fillStyle = lg; line(c, [s.a, s.b, s.c])(); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.92)'; star(c, mid[0], mid[1], 13); c.fill();
    c.strokeStyle = '#f4f4ff'; c.lineWidth = 6; c.lineJoin = 'round'; line(c, [s.a, s.b, s.c, s.a])(); c.stroke();
    c.strokeStyle = 'rgba(0,0,40,0.35)'; c.lineWidth = 2; line(c, [s.a, s.b, s.c, s.a])(); c.stroke();
    for (const p of [s.a, s.b, s.c]) post(c, p[0], p[1], 6, '#d8dcf0');
  }
}

function insert(c, x, y, r) { // an unlit lamp in the floor
  c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; c.stroke();
}
export function arrow(c, x, y, s = 1) { c.beginPath(); c.moveTo(x, y - 19 * s); c.lineTo(x + 13 * s, y + 1 * s); c.lineTo(x + 5.5 * s, y + 1 * s); c.lineTo(x + 5.5 * s, y + 16 * s); c.lineTo(x - 5.5 * s, y + 16 * s); c.lineTo(x - 5.5 * s, y + 1 * s); c.lineTo(x - 13 * s, y + 1 * s); c.closePath(); }

export const MISSION_LAMPS = [-2, -1, 0, 1, 2].map((i) => ({ x: 300 + i * 46, y: 648 - Math.abs(i) * 7 }));
export const WORLD_LAMPS = { blocks: { x: 236, y: 598 }, safari: { x: 300, y: 590 }, boss: { x: 364, y: 598 } };
export const BONUS_LAMPS = Array.from({ length: 9 }, (_, i) => ({ x: 300 + (i - 4) * 27, y: 776 + Math.abs(i - 4) ** 2 * 1.6, n: i + 2 }));
export const KICK_LAMPS = [{ x: 33, y: 780 }, { x: 568, y: 780 }];

function spaceFurniture(c) {
  const { x: ax, y: ay } = T.ARC, D = PI / 180;
  // lanes
  neon(c, () => { c.beginPath(); c.moveTo(58, 430); c.lineTo(58, 320); c.arc(ax, ay, 262, PI, 225 * D); }, '#b45cff', 6);
  neon(c, () => { c.beginPath(); c.moveTo(546, 430); c.lineTo(546, 320); c.arc(ax, ay, 226, 0, -45 * D, true); }, '#b45cff', 6);
  post(c, 58, 432, 7, '#b45cff'); post(c, 546, 432, 7, '#b45cff');
  for (const x of [196, 248, 300, 352, 404]) neon(c, line(c, [[x, 108], [x, 150]]), '#ffd23c', 8);
  for (const n of T.NOVA) insert(c, n.x, n.y, 17);
  for (const k of Object.keys(T.SHOTS)) { const s = T.SHOTS[k]; arrow(c, s.x, s.y + 24); c.fillStyle = 'rgba(0,0,0,0.42)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; c.stroke(); }
  for (const l of [...MISSION_LAMPS]) insert(c, l.x, l.y, 14);
  for (const l of Object.values(WORLD_LAMPS)) insert(c, l.x, l.y, 22);
  for (const l of BONUS_LAMPS) insert(c, l.x, l.y, 11);
  for (const l of KICK_LAMPS) insert(c, l.x, l.y, 13);
  c.fillStyle = 'rgba(255,255,255,0.75)'; c.textAlign = 'center'; c.font = '700 9px system-ui, sans-serif';
  c.save(); c.translate(28, 562); c.rotate(-PI / 2); c.fillText('P I C K A X E S', 0, 16); c.restore();
  c.save(); c.translate(572, 562); c.rotate(PI / 2); c.fillText('L O C K', 0, 16); c.restore();
}

/** Everything that sits above the ball. */
function spaceTop(c) {
  // plastic ramp mouths
  for (const [i, m] of T.RAMP_MOUTHS.entries()) {
    const col = i ? '#ff5cc8' : '#3ce6ff', x = m.x;
    c.save(); c.translate(5, 8); c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.moveTo(x - 31, 484); c.lineTo(x - 31, 430); c.lineTo(x, 402); c.lineTo(x + 31, 430); c.lineTo(x + 31, 484); c.fill(); c.restore();
    const g = c.createLinearGradient(0, 484, 0, 400); g.addColorStop(0, fade(col, 0.12)); g.addColorStop(1, fade(col, 0.6)); c.fillStyle = g;
    c.beginPath(); c.moveTo(x - 28, 484); c.lineTo(x - 28, 432); c.lineTo(x, 406); c.lineTo(x + 28, 432); c.lineTo(x + 28, 484); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x - 13, 476 - k * 14); c.lineTo(x, 466 - k * 14); c.lineTo(x + 13, 476 - k * 14); c.stroke(); }
    neon(c, line(c, [[x - 28, 484], [x - 28, 432], [x, 406], [x + 28, 432], [x + 28, 484]]), col, 6);
  }
  // the portal's housing
  c.save(); c.translate(5, 8); c.fillStyle = 'rgba(0,0,0,0.4)'; line(c, [[257, 494], [257, 426], [300, 394], [343, 426], [343, 494]])(); c.fill(); c.restore();
  neon(c, line(c, [[260, 494], [260, 428], [300, 398], [340, 428], [340, 494]]), '#c86aff', 7);
  // wire ramps: shadow, two rails and the hoops that hold them
  T.RAILS.forEach((rail, i) => {
    const col = i ? '#ffb0e4' : '#b0f4ff', side = 10;
    const edge = (k, dx = 0, dy = 0) => { c.beginPath(); for (const p of rail.pts) { const a = rail.at(p.s); if (p.s > 30) c.lineTo(p.x - a.ty * k + dx, p.y + a.tx * k + dy); } };
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 5; for (const k of [-side, side]) { edge(k, 9, 15); c.stroke(); }
    c.strokeStyle = fade(i ? '#ff5cc8' : '#3ce6ff', 0.13); c.lineWidth = side * 2; edge(0); c.stroke();
    c.strokeStyle = 'rgba(210,220,240,0.6)'; c.lineWidth = 2; for (let s = 60; s < rail.len; s += 44) { const a = rail.at(s); c.beginPath(); c.moveTo(a.x - a.ty * side, a.y + a.tx * side); c.lineTo(a.x + a.ty * side, a.y - a.tx * side); c.stroke(); }
    for (const [w, sc] of [[5, tint(i ? '#c83c9a' : '#2c9ac8', -0.2)], [3.2, col], [1.2, '#fff']]) { c.strokeStyle = sc; c.lineWidth = w; for (const k of [-side, side]) { edge(k); c.stroke(); } }
  });
}

export const APRON_Y = 890;
function apron(c, world) {
  const th = THEMES[world];
  c.save(); c.beginPath(); c.moveTo(0, 1000); c.lineTo(0, 906); c.lineTo(52, 914); c.lineTo(214, 976); c.lineTo(386, 976); c.lineTo(548, 914); c.lineTo(596, 906); c.lineTo(596, 1000); c.closePath();
  const g = c.createLinearGradient(0, 900, 0, 1000); g.addColorStop(0, tint(th.wall, -0.62)); g.addColorStop(1, '#05030f');
  c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 12; c.fillStyle = g; c.fill(); c.shadowBlur = 0;
  c.strokeStyle = th.wall; c.lineWidth = 3; c.stroke(); c.clip();
  c.globalAlpha = 0.16; c.fillStyle = '#fff'; for (let x = -100; x < 700; x += 34) { c.beginPath(); c.moveTo(x, 1000); c.lineTo(x + 14, 1000); c.lineTo(x + 84, 900); c.lineTo(x + 70, 900); c.fill(); }
  c.restore();
}

/** { floor, top } for a world, k device pixels to the unit. */
export function paint(world, k) {
  const make = (f, h = T.H) => { const cv = canvas(T.W * k, h * k), c = cv.getContext('2d'); c.scale(k, k); f(c); return cv; };
  return {
    floor: make((c) => {
      ({ space: spaceFloor, blocks: blocksFloor, safari: safariFloor, arena: arenaFloor })[world](c);
      furniture(c, world);
      if (world === 'space') spaceFurniture(c);
    }),
    top: world === 'space' ? make(spaceTop) : null,
    apron: make((c) => { c.translate(0, -APRON_Y); apron(c, world); }, T.H - APRON_Y),
    gate: THEMES[world].wall,
  };
}
