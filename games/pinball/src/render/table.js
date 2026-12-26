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
  neon: { wall: '#ff3cf0', rail: '#3cf0ff', sling: ['#3cf0ff', '#0f3c9a'] },
  reef: { wall: '#3cffd0', rail: '#ffb03c', sling: ['#ff8a5c', '#c83c6a'] },
  lava: { wall: '#ff7a1c', rail: '#ffd23c', sling: ['#ff4a1c', '#5a0f0a'] },
  clock: { wall: '#ffd98a', rail: '#8ab4ff', sling: ['#c8a050', '#4a3414'] },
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

  logo(c, 'SUPERNOVA', ['#ffe23c', '#ff8a1c', '#ff2c5a'], '#ff3c9a');
}

/** The table's name in an arc across the middle. */
export function logo(c, word, [hi, mid, lo], edge, room = 316) {
  c.save(); c.textAlign = 'center'; c.font = 'italic 900 58px "Arial Black", "Avenir Next", Impact, system-ui, sans-serif';
  const widths = [...word].map((ch) => c.measureText(ch).width), total = widths.reduce((a, b) => a + b, 0), fitK = Math.min(1, room / total);
  let along = -total / 2;
  [...word].forEach((ch, i) => {
    const a = (along + widths[i] / 2) * fitK / 520; along += widths[i];
    c.save(); c.translate(300, 1232); c.rotate(a); c.translate(0, -520); c.scale(fitK, fitK);
    c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = '#12042c'; c.strokeText(ch, 0, 0);
    c.lineWidth = 7; c.strokeStyle = edge; c.strokeText(ch, 0, 0);
    const lg = c.createLinearGradient(0, -44, 0, 4); lg.addColorStop(0, '#fff'); lg.addColorStop(0.45, hi); lg.addColorStop(0.55, mid); lg.addColorStop(1, lo);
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

function neonFloor(c) { // a city at night, seen from the top of a tower
  const rng = seeded(12);
  let g = c.createLinearGradient(0, 0, 0, T.H); g.addColorStop(0, '#080418'); g.addColorStop(0.42, '#3a0a5a'); g.addColorStop(0.56, '#ff3c8a'); g.addColorStop(0.6, '#1a0634'); g.addColorStop(1, '#04020e');
  c.fillStyle = g; c.fillRect(0, 0, T.W, T.H);
  g = c.createLinearGradient(0, 330, 0, 570); g.addColorStop(0, '#fff3a0'); g.addColorStop(0.5, '#ff9a3c'); g.addColorStop(1, '#ff2c8a'); c.fillStyle = g; c.beginPath(); c.arc(330, 460, 118, 0, TAU); c.fill();
  c.fillStyle = '#2a0a4a'; for (let i = 0; i < 7; i++) c.fillRect(200, 455 + i * 17, 260, 3 + i * 1.6);
  for (let k = 0; k < 3; k++) for (let x = -10; x < T.W; ) { const w = 26 + rng() * 40, h = 60 + rng() * (200 - k * 40), y = 590 + k * 18; c.fillStyle = ['#2c1258', '#1c0a40', '#0e0526'][k]; c.fillRect(x, y - h, w, h + 60); for (let yy = y - h + 8; yy < y; yy += 11) for (let xx = x + 5; xx < x + w - 6; xx += 9) if (rng() < 0.4) { c.fillStyle = ['#ffe23c', '#3cf0ff', '#ff5cc8'][Math.floor(rng() * 3)]; c.globalAlpha = 0.25 + rng() * 0.55; c.fillRect(xx, yy, 4, 5); c.globalAlpha = 1; } x += w + 3; }
  c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(60,240,255,0.42)'; c.lineWidth = 1.6;
  for (let i = -16; i <= 16; i++) { c.beginPath(); c.moveTo(300 + i * 24, 628); c.lineTo(300 + i * 150, 1000); c.stroke(); }
  for (let i = 0; i < 15; i++) { const y = 628 + (i / 14) ** 2 * 372; c.beginPath(); c.moveTo(0, y); c.lineTo(T.W, y); c.stroke(); }
  for (const [x, y, r, col] of [[100, 200, 230, '#ff2cd0'], [520, 180, 230, '#1c8cff'], [300, 900, 300, '#7a1cff']]) blob(c, x, y, r, col, 0.4);
  c.globalCompositeOperation = 'source-over';
  logo(c, 'NEON CITY', ['#a8ffff', '#3cf0ff', '#3c6aff'], '#ff3cf0');
}

function reefFloor(c) {
  const rng = seeded(44);
  let g = c.createLinearGradient(0, 0, 0, T.H); g.addColorStop(0, '#1cb8d8'); g.addColorStop(0.35, '#0c6aa8'); g.addColorStop(0.75, '#0a2c68'); g.addColorStop(1, '#040c2c'); c.fillStyle = g; c.fillRect(0, 0, T.W, T.H);
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) { const x = i * 80 - 20 + rng() * 40; g = c.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, 'rgba(190,255,250,0.2)'); g.addColorStop(1, 'rgba(190,255,250,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 34, 0); c.lineTo(x + 130, 640); c.lineTo(x + 20, 640); c.fill(); }
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = 'rgba(4,20,60,0.55)'; c.beginPath(); c.moveTo(150, 560); c.bezierCurveTo(250, 480, 420, 500, 470, 560); c.lineTo(520, 530); c.lineTo(505, 575); c.lineTo(530, 610); c.lineTo(470, 588); c.bezierCurveTo(400, 640, 230, 640, 150, 560); c.fill(); // a whale going by
  for (let k = 0; k < 46; k++) { const x = rng() * T.W, y = 660 + rng() * 330, col = ['#ff6a8a', '#ff9a3c', '#c86aff', '#ffd23c', '#3cffb0'][k % 5]; c.strokeStyle = fade(col, 0.5); c.lineCap = 'round'; const branch = (bx, by, a, len, w) => { if (w < 1.2) return; const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len; c.lineWidth = w; c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.stroke(); branch(ex, ey, a - 0.45, len * 0.76, w * 0.7); branch(ex, ey, a + 0.4, len * 0.76, w * 0.7); }; branch(x, y, -PI / 2 + (rng() - 0.5) * 0.4, 11 + rng() * 9, 6); }
  for (let i = 0; i < 70; i++) { const x = rng() * T.W, y = rng() * T.H, r = 2 + rng() * 7; c.strokeStyle = 'rgba(220,255,255,0.45)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x - r * 0.4, y - r * 0.5, 1.6, 1.6); }
  for (let i = 0; i < 22; i++) { const x = 70 + rng() * 460, y = 180 + rng() * 420, d = rng() < 0.5 ? 1 : -1, col = ['#ffb03c', '#ff5c8a', '#ffe23c', '#a8f0ff'][i % 4]; c.fillStyle = fade(col, 0.65); c.beginPath(); c.ellipse(x, y, 9, 5, 0, 0, TAU); c.moveTo(x - d * 7, y); c.lineTo(x - d * 15, y - 5); c.lineTo(x - d * 15, y + 5); c.fill(); }
  logo(c, 'DEEP REEF', ['#d8fff0', '#3cffd0', '#1c8cc8'], '#ff8a5c', 236);
}

function lavaFloor(c) {
  const rng = seeded(77);
  let g = c.createLinearGradient(0, 0, 0, T.H); g.addColorStop(0, '#1c0608'); g.addColorStop(0.5, '#2a0c0a'); g.addColorStop(1, '#0c0406'); c.fillStyle = g; c.fillRect(0, 0, T.W, T.H);
  for (let i = 0; i < 150; i++) { const x = rng() * T.W, y = rng() * T.H, r = 18 + rng() * 42; c.fillStyle = `rgba(${40 + rng() * 34},${18 + rng() * 14},${18 + rng() * 10},0.55)`; c.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, q = r * (0.7 + rng() * 0.4); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
  // cracks with fire in them
  c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < 26; i++) { const pts = [[rng() * T.W, rng() * T.H]]; let a = rng() * TAU; for (let k = 0; k < 9; k++) { a += (rng() - 0.5) * 1.5; const [x, y] = pts.at(-1); pts.push([x + Math.cos(a) * 26, y + Math.sin(a) * 26]); } for (const [w, col] of [[11, 'rgba(255,60,10,0.16)'], [5, 'rgba(255,110,20,0.5)'], [1.8, '#ffe08a']]) { c.strokeStyle = col; c.lineWidth = w; line(c, pts)(); c.stroke(); } }
  // the dragon asleep round the middle
  c.save(); c.globalAlpha = 0.85; for (let i = 0; i < 70; i++) { const a = 0.5 + i / 70 * 5.2, r = 118 - i * 0.12, x = 300 + Math.cos(a) * r * 1.35, y = 590 + Math.sin(a) * r * 0.75, s = 7 + Math.sin(i / 69 * PI) * 17; c.fillStyle = i % 2 ? '#7a1c1c' : '#982a1c'; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); c.fillStyle = '#ffb03c'; c.beginPath(); c.moveTo(x + Math.cos(a) * s, y + Math.sin(a) * s); c.lineTo(x + Math.cos(a + 0.12) * (s + 11), y + Math.sin(a + 0.12) * (s + 11)); c.lineTo(x + Math.cos(a + 0.2) * s, y + Math.sin(a + 0.2) * s); c.fill(); }
  c.translate(445, 648); c.fillStyle = '#982a1c'; c.beginPath(); c.ellipse(0, 0, 34, 22, 0.4, 0, TAU); c.fill(); c.fillStyle = '#ffe23c'; c.beginPath(); c.ellipse(5, -7, 7, 3, 0.4, 0, TAU); c.fill(); c.restore();
  c.globalCompositeOperation = 'lighter'; for (const [x, y, r, col] of [[300, 1000, 380, '#ff4a0c'], [80, 300, 200, '#ff2c0c'], [540, 340, 220, '#ff7a1c']]) blob(c, x, y, r, col, 0.45);
  for (let i = 0; i < 120; i++) blob(c, rng() * T.W, rng() * T.H, 2 + rng() * 4, '#ffb03c', 0.8); c.globalCompositeOperation = 'source-over';
  logo(c, 'DRAGON FORGE', ['#fff3a0', '#ffb03c', '#e0241c'], '#7a0f0a');
}

function clockFloor(c) {
  const rng = seeded(88);
  let g = c.createRadialGradient(300, 560, 40, 300, 520, 640); g.addColorStop(0, '#2c3c6a'); g.addColorStop(0.5, '#141c40'); g.addColorStop(1, '#070a1c'); c.fillStyle = g; c.fillRect(0, 0, T.W, T.H);
  for (let i = 0; i < 260; i++) { const s = 0.4 + rng() * 1.6; c.fillStyle = `rgba(255,240,200,${0.2 + rng() * 0.6})`; c.fillRect(rng() * T.W, rng() * T.H, s, s); }
  g = c.createRadialGradient(250, 520, 20, 300, 590, 170); g.addColorStop(0, '#fff8e0'); g.addColorStop(0.7, '#d8c89a'); g.addColorStop(1, '#8a7a5a'); c.fillStyle = g; c.beginPath(); c.arc(300, 590, 165, 0, TAU); c.fill();
  c.fillStyle = 'rgba(110,95,70,0.35)'; for (const [x, y, r] of [[235, 540, 24], [350, 520, 17], [380, 620, 28], [240, 660, 20], [310, 600, 13]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  const gear = (x, y, r, n, col, a) => { c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = 0.6; c.fillStyle = col; c.beginPath(); for (let i = 0; i < n; i++) for (const [k, q] of [[0, 0.86], [0.2, 1], [0.5, 1], [0.7, 0.86]]) c.lineTo(Math.cos((i + k) / n * TAU) * r * q, Math.sin((i + k) / n * TAU) * r * q); c.closePath(); c.moveTo(r * 0.28, 0); c.arc(0, 0, r * 0.28, 0, TAU, true); for (let i = 0; i < 5; i++) { const b = i / 5 * TAU; c.moveTo(Math.cos(b) * r * 0.56 + r * 0.15, Math.sin(b) * r * 0.56); c.arc(Math.cos(b) * r * 0.56, Math.sin(b) * r * 0.56, r * 0.15, 0, TAU, true); } c.fill('evenodd'); c.strokeStyle = tint(col, 0.4); c.lineWidth = 1.5; c.stroke(); c.restore(); };
  for (const [x, y, r, n, col] of [[90, 640, 74, 16, '#a87c34'], [520, 560, 88, 18, '#8a94a8'], [500, 700, 56, 12, '#b8863c'], [120, 520, 44, 10, '#8a94a8'], [300, 268, 116, 24, '#7a5c28'], [180, 860, 70, 15, '#6a7488'], [430, 850, 84, 18, '#8a6428']]) gear(x, y, r, n, col, rng() * 3);
  logo(c, 'CLOCKWORK MOON', ['#fff8d8', '#e8c060', '#8a5c1c'], '#2c3c7a');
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
function furniture(c, world, tb) {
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
    neon(c, line(c, [[f(58), 722 + tb.dy], [f(58), 800 + tb.dy], [f(188), 861 + tb.dy]]), th.rail, 6);
    post(c, f(58), 720 + tb.dy, 7, th.rail);
    // slingshot: a plastic with a rubber round it
    const s = tb.SLINGS[m], mid = [(s.a[0] + s.b[0] + s.c[0]) / 3, (s.a[1] + s.b[1] + s.c[1]) / 3];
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

function spaceFurniture(c, tb) {
  const { x: ax, y: ay } = T.ARC, D = PI / 180;
  // lanes
  neon(c, () => { c.beginPath(); c.moveTo(58, 430); c.lineTo(58, 320); c.arc(ax, ay, 262, PI, 225 * D); }, '#b45cff', 6);
  neon(c, () => { c.beginPath(); c.moveTo(546, 430); c.lineTo(546, 320); c.arc(ax, ay, 226, 0, -45 * D, true); }, '#b45cff', 6);
  post(c, 58, 432, 7, '#b45cff'); post(c, 546, 432, 7, '#b45cff');
  for (const x of [196, 248, 300, 352, 404]) neon(c, line(c, [[x, 108], [x, 150]]), '#ffd23c', 8);
  for (const n of T.NOVA) insert(c, n.x, n.y, 17);
  for (const k of Object.keys(tb.SHOTS)) { const s = tb.SHOTS[k]; arrow(c, s.x, s.y + 24); c.fillStyle = 'rgba(0,0,0,0.42)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; c.stroke(); }
  for (const l of [...MISSION_LAMPS]) insert(c, l.x, l.y, 14);
  for (const l of Object.values(WORLD_LAMPS)) insert(c, l.x, l.y, 22);
  for (const l of BONUS_LAMPS) insert(c, l.x, l.y + tb.dy, 11);
  for (const l of KICK_LAMPS) insert(c, l.x, l.y, 13);
  c.fillStyle = 'rgba(255,255,255,0.75)'; c.textAlign = 'center'; c.font = '700 9px system-ui, sans-serif';
  if (tb.BANK_L[0].x < 100) {
  c.save(); c.translate(28, tb.BANK_L[1].y); c.rotate(-PI / 2); c.fillText('P I C K A X E S', 0, 16); c.restore();
  c.save(); c.translate(572, tb.BANK_R[1].y); c.rotate(PI / 2); c.fillText('L O C K', 0, 16); c.restore();
  }
}

/** Everything that sits above the ball. */
function spaceTop(c, tb) {
  // plastic ramp mouths
  for (const [i, m] of tb.RAMP_MOUTHS.entries()) {
    const col = i ? '#ff5cc8' : '#3ce6ff', x = m.x;
    c.save(); c.translate(5, 8); c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.moveTo(x - 31, 484); c.lineTo(x - 31, 430); c.lineTo(x, 402); c.lineTo(x + 31, 430); c.lineTo(x + 31, 484); c.fill(); c.restore();
    const g = c.createLinearGradient(0, 484, 0, 400); g.addColorStop(0, fade(col, 0.12)); g.addColorStop(1, fade(col, 0.6)); c.fillStyle = g;
    c.beginPath(); c.moveTo(x - 28, 484); c.lineTo(x - 28, 432); c.lineTo(x, 406); c.lineTo(x + 28, 432); c.lineTo(x + 28, 484); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x - 13, 476 - k * 14); c.lineTo(x, 466 - k * 14); c.lineTo(x + 13, 476 - k * 14); c.stroke(); }
    neon(c, line(c, [[x - 28, 484], [x - 28, 432], [x, 406], [x + 28, 432], [x + 28, 484]]), col, 6);
  }
  // the portal's housing
  const { x: px, y: py } = tb.PORTAL;
  c.save(); c.translate(5, 8); c.fillStyle = 'rgba(0,0,0,0.4)'; line(c, [[px - 43, py + 38], [px - 43, py - 30], [px, py - 62], [px + 43, py - 30], [px + 43, py + 38]])(); c.fill(); c.restore();
  neon(c, line(c, [[px - 40, py + 38], [px - 40, py - 28], [px, py - 58], [px + 40, py - 28], [px + 40, py + 38]]), '#c86aff', 7);
  // wire ramps: shadow, two rails and the hoops that hold them
  tb.RAILS.forEach((rail, i) => {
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
  const tb = T.TABLE[world] ?? T.TABLES[0], main = !!T.TABLE[world];
  const make = (f, h = T.H) => { const cv = canvas(T.W * k, h * k), c = cv.getContext('2d'); c.scale(k, k); f(c); return cv; };
  return {
    floor: make((c) => {
      ({ space: spaceFloor, neon: neonFloor, reef: reefFloor, lava: lavaFloor, clock: clockFloor, blocks: blocksFloor, safari: safariFloor, arena: arenaFloor })[world](c);
      furniture(c, world, tb);
      if (main) spaceFurniture(c, tb);
    }),
    top: main ? make((c) => spaceTop(c, tb)) : null,
    apron: make((c) => { c.translate(0, -APRON_Y); apron(c, world); }, T.H - APRON_Y),
    gate: THEMES[world].wall,
  };
}
