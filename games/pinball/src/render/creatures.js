// The creatures, drawn from a handful of body shapes and features. Everything is
// in units of the creature's radius, facing the viewer.
import { TAU, tint, fade, star, rainbow } from './util.js';

const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const tri = (c, pts) => { c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
const both = (c, f) => { f(); c.save(); c.scale(-1, 1); f(); c.restore(); };

function flame(c, x, y, s, t) {
  const w = Math.sin(t * 9) * 0.08;
  c.fillStyle = '#ff6a1c'; c.beginPath(); c.moveTo(x - 0.3 * s, y); c.quadraticCurveTo(x - 0.4 * s, y - 0.6 * s, x + w, y - 1.1 * s); c.quadraticCurveTo(x + 0.45 * s, y - 0.5 * s, x + 0.3 * s, y); c.fill();
  c.fillStyle = '#ffe23c'; c.beginPath(); c.moveTo(x - 0.15 * s, y); c.quadraticCurveTo(x - 0.2 * s, y - 0.35 * s, x + w / 2, y - 0.65 * s); c.quadraticCurveTo(x + 0.22 * s, y - 0.3 * s, x + 0.15 * s, y); c.fill();
}

function tail(c, s, t) {
  const wag = Math.sin(t * 5) * 0.15;
  c.save(); c.translate(0.75, 0.35); c.rotate(wag);
  const col = s.c;
  if (s.tail === 'puff') { c.fillStyle = s.c2; ell(c, 0.18, -0.05, 0.27, 0.27); }
  if (s.tail === 'flame') { c.strokeStyle = col; c.lineWidth = 0.17; c.beginPath(); c.moveTo(-0.1, 0.1); c.quadraticCurveTo(0.4, 0.1, 0.42, -0.35); c.stroke(); flame(c, 0.42, -0.3, 0.6, t); }
  if (s.tail === 'bolt') { c.fillStyle = s.id === 'zapsqueak' ? s.c2 : '#ffe23c'; tri(c, [[0, 0.1], [0.35, -0.1], [0.2, -0.25], [0.62, -0.65], [0.42, -0.2], [0.58, -0.08], [0.12, 0.25]]); }
  if (s.tail === 'fin') { c.fillStyle = tint(s.c, -0.15); tri(c, [[0, 0], [0.5, -0.4], [0.38, 0], [0.5, 0.35]]); }
  if (s.tail === 'fan') { for (let i = -1; i <= 1; i++) { c.fillStyle = i ? s.c2 : tint(s.c, 0.2); ell(c, 0.28, i * 0.18, 0.34, 0.1, i * 0.4); } }
  if (s.tail === 'crystal') { c.fillStyle = s.c2; tri(c, [[0, 0.1], [0.3, -0.55], [0.35, 0.05]]); c.fillStyle = tint(s.c2, 0.6); tri(c, [[0.15, 0.1], [0.55, -0.3], [0.4, 0.15]]); }
  if (s.tail === 'star') { c.strokeStyle = col; c.lineWidth = 0.2; c.beginPath(); c.moveTo(-0.1, 0.2); c.quadraticCurveTo(0.5, 0.3, 0.55, -0.3); c.stroke(); c.fillStyle = s.c2; star(c, 0.55, -0.4, 0.28); c.fill(); }
  c.restore();
}

function ears(c, s, t) {
  const k = Math.sin(t * 3) * 0.05;
  const inner = s.c2;
  if (s.ears === 'round') both(c, () => { c.fillStyle = s.c; ell(c, -0.58, -0.68, 0.3, 0.3); c.fillStyle = inner; ell(c, -0.58, -0.66, 0.16, 0.16); });
  if (s.ears === 'point') both(c, () => { c.fillStyle = s.c; tri(c, [[-0.8, -0.35], [-0.72 + k, -1.25], [-0.2, -0.75]]); c.fillStyle = inner; tri(c, [[-0.68, -0.55], [-0.66 + k, -1.02], [-0.38, -0.75]]); });
  if (s.ears === 'long') both(c, () => { c.fillStyle = s.c; ell(c, -0.36, -1.15, 0.19, 0.55, -0.2 + k); c.fillStyle = inner; ell(c, -0.36, -1.12, 0.09, 0.38, -0.2 + k); });
  if (s.ears === 'floppy') both(c, () => { c.fillStyle = tint(s.c, -0.25); ell(c, -0.84, -0.2, 0.2, 0.48, 0.35 + k); });
  if (s.ears === 'leaf') both(c, () => { c.fillStyle = s.c2; ell(c, -0.34, -1.05, 0.14, 0.4, -0.7 + k); });
  if (s.ears === 'flower') for (let i = 0; i < 6; i++) { c.fillStyle = s.c2; const a = i / 6 * TAU + t * 0.4; ell(c, Math.cos(a) * 0.25, -0.98 + Math.sin(a) * 0.25, 0.2, 0.2); if (i === 5) { c.fillStyle = '#ffe23c'; ell(c, 0, -0.98, 0.16, 0.16); } }
  if (s.ears === 'tuft') { c.fillStyle = s.c2; for (const a of [-0.4, 0, 0.4]) ell(c, a * 0.5, -1.02, 0.09, 0.32, a + k); }
  if (s.ears === 'feeler') both(c, () => { c.strokeStyle = s.c2; c.lineWidth = 0.07; c.beginPath(); c.moveTo(-0.2, -0.75); c.quadraticCurveTo(-0.3, -1.3, -0.7 + k, -1.25); c.stroke(); c.fillStyle = s.c2; ell(c, -0.7 + k, -1.25, 0.1, 0.1); });
  if (s.ears === 'fin' || s.ears === 'crest') { c.fillStyle = s.ears === 'crest' ? s.c2 : tint(s.c, -0.2); tri(c, [[-0.35, -0.75], [-0.1, -1.25], [0.05, -0.95], [0.2, -1.2], [0.4, -0.7]]); }
  if (s.ears === 'gill') both(c, () => { c.strokeStyle = s.c2; c.lineWidth = 0.13; c.lineCap = 'round'; for (const a of [-0.5, -0.1, 0.3]) { c.beginPath(); c.moveTo(-0.8, a * 0.7 - 0.1); c.lineTo(-1.2, a + k * 2 - 0.2); c.stroke(); } });
  if (s.ears === 'mane') for (let i = 0; i < 11; i++) { c.fillStyle = i % 2 ? s.c2 : tint(s.c2, -0.2); const a = Math.PI + i / 10 * Math.PI; tri(c, [[Math.cos(a - 0.2) * 0.8, Math.sin(a - 0.2) * 0.8 - 0.1], [Math.cos(a) * 1.3, Math.sin(a) * 1.25 - 0.1], [Math.cos(a + 0.2) * 0.8, Math.sin(a + 0.2) * 0.8 - 0.1]]); }
  if (s.ears === 'flame') flame(c, 0, -0.75, 0.75, t);
  if (s.ears === 'horn') both(c, () => { c.fillStyle = '#fff3d0'; tri(c, [[-0.55, -0.6], [-0.75, -1.3], [-0.22, -0.78]]); });
}

function body(c, s, t) {
  const g = c.createRadialGradient(-0.3, -0.45, 0.1, 0, 0, 1.15);
  g.addColorStop(0, tint(s.c, 0.4)); g.addColorStop(0.55, s.c); g.addColorStop(1, tint(s.c, -0.4));
  const foot = () => both(c, () => { c.fillStyle = tint(s.c, -0.3); ell(c, -0.42, 0.88, 0.26, 0.14); });
  if (s.body === 'blob') { foot(); c.fillStyle = g; ell(c, 0, 0.05, 0.9, 0.86); c.fillStyle = fade(s.c2, 0.85); ell(c, 0, 0.42, 0.52, 0.42); }
  if (s.body === 'quad') { both(c, () => { c.fillStyle = tint(s.c, -0.25); ell(c, -0.5, 0.75, 0.2, 0.3); }); c.fillStyle = g; ell(c, 0, 0.3, 0.76, 0.58); ell(c, 0, -0.22, 0.84, 0.7); c.fillStyle = fade(s.c2, 0.9); ell(c, 0, 0.12, 0.4, 0.28); }
  if (s.body === 'bird') { const f = Math.sin(t * 8) * 0.3; both(c, () => { c.fillStyle = tint(s.c, -0.2); ell(c, -0.9, 0.05, 0.42, 0.24, 0.5 + f); }); c.fillStyle = '#ffa52c'; both(c, () => ell(c, -0.24, 0.92, 0.17, 0.08)); c.fillStyle = g; ell(c, 0, 0.05, 0.78, 0.88); c.fillStyle = fade(s.c2, 0.85); ell(c, 0, 0.42, 0.48, 0.42); }
  if (s.body === 'fish') { both(c, () => { c.fillStyle = tint(s.c, -0.15); ell(c, -0.92, 0.2, 0.28, 0.16, 0.6 + Math.sin(t * 6) * 0.3); }); c.fillStyle = g; ell(c, 0, 0, 0.96, 0.78); c.fillStyle = fade(s.c2, 0.8); ell(c, 0, 0.4, 0.62, 0.32); }
  if (s.body === 'ghost') { c.fillStyle = g; c.beginPath(); c.arc(0, -0.12, 0.82, Math.PI, 0); for (let i = 0; i <= 6; i++) c.lineTo(0.82 - i * 0.2733, (i % 2 ? 0.62 : 0.92) + Math.sin(t * 5 + i) * 0.06); c.closePath(); c.fill(); c.fillStyle = fade(s.c2, 0.4); ell(c, -0.3, -0.5, 0.22, 0.15, -0.5); }
  if (s.body === 'rock') { foot(); c.fillStyle = g; tri(c, [[-0.9, 0.35], [-0.82, -0.35], [-0.4, -0.82], [0.3, -0.86], [0.8, -0.42], [0.92, 0.3], [0.55, 0.82], [-0.5, 0.84]]); c.strokeStyle = fade(s.c2, 0.9); c.lineWidth = 0.08; c.beginPath(); c.moveTo(-0.7, 0.45); c.lineTo(-0.35, 0.3); c.lineTo(-0.1, 0.6); c.moveTo(0.35, -0.75); c.lineTo(0.45, -0.45); c.lineTo(0.72, -0.35); c.stroke(); }
  if (s.body === 'plant') { both(c, () => { c.fillStyle = s.c2 === '#ff5c8a' ? '#5cc85a' : s.c2; ell(c, -0.85, 0.35, 0.34, 0.15, -0.5 + Math.sin(t * 4) * 0.2); }); foot(); c.fillStyle = g; ell(c, 0, 0.05, 0.7, 0.86); }
  if (s.body === 'dragon') {
    const f = Math.sin(t * 4) * 0.12;
    both(c, () => { c.fillStyle = tint(s.c, 0.15); tri(c, [[-0.5, 0], [-1.45, -0.85 + f], [-1.3, -0.25 + f], [-1.5, 0.1 + f], [-1.05, 0.12], [-1, 0.45], [-0.5, 0.4]]); c.strokeStyle = s.c2; c.lineWidth = 0.05; c.beginPath(); c.moveTo(-0.5, 0.1); c.lineTo(-1.42, -0.8 + f); c.stroke(); });
    foot(); c.fillStyle = g; ell(c, 0, 0.35, 0.66, 0.56); ell(c, 0, -0.25, 0.74, 0.64);
    c.fillStyle = s.c2; for (let i = 0; i < 3; i++) ell(c, 0, 0.3 + i * 0.18, 0.34 - i * 0.05, 0.06);
  }
}

function face(c, s, t, mood) {
  const y = s.body === 'dragon' || s.body === 'quad' ? -0.28 : -0.12;
  const blink = (t * 0.9 + s.name.length) % 3.4 < 0.12;
  both(c, () => {
    if (mood === 'ouch') { c.strokeStyle = '#1c1626'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(-0.46, y - 0.12); c.lineTo(-0.24, y); c.lineTo(-0.46, y + 0.12); c.stroke(); return; }
    if (blink) { c.fillStyle = '#1c1626'; ell(c, -0.34, y, 0.16, 0.03); return; }
    c.fillStyle = '#fff'; ell(c, -0.34, y, 0.2, 0.24);
    c.fillStyle = '#1c1626'; ell(c, -0.31, y + 0.02, 0.13, 0.18);
    c.fillStyle = '#fff'; ell(c, -0.35, y - 0.06, 0.055, 0.07);
    c.fillStyle = 'rgba(255,110,130,0.45)'; ell(c, -0.58, y + 0.27, 0.13, 0.08);
  });
  if (s.body === 'bird') { c.fillStyle = '#ffa52c'; tri(c, [[-0.13, y + 0.14], [0.13, y + 0.14], [0, y + 0.36]]); return; }
  c.strokeStyle = '#1c1626'; c.lineWidth = 0.06; c.lineCap = 'round';
  c.beginPath(); if (mood === 'ouch') c.arc(0, y + 0.36, 0.09, 0, TAU); else { c.arc(-0.08, y + 0.2, 0.08, 0.1, Math.PI - 0.1); c.moveTo(0.16, y + 0.21); c.arc(0.08, y + 0.2, 0.08, 0.1, Math.PI - 0.1); } c.stroke();
}

/** Draw at the origin with radius r. shiny ones shimmer; shape 'silhouette' hides who it is. */
export function drawCreature(c, species, r, t, { shiny = false, mood = '', silhouette = false } = {}) {
  const s = shiny ? { ...species, c: species.c2, c2: species.c } : species;
  c.save(); c.scale(r, r); c.lineJoin = 'round';
  tail(c, s, t); if (['mane', 'horn', 'gill', 'point', 'long', 'round'].includes(s.ears)) ears(c, s, t);
  body(c, s, t);
  if (!['mane', 'horn', 'gill', 'point', 'long', 'round'].includes(s.ears)) ears(c, s, t);
  if (!silhouette) face(c, s, t, mood);
  c.restore();
  if (shiny && !silhouette) for (let i = 0; i < 4; i++) { const a = t * 1.5 + i * TAU / 4, q = 0.5 + 0.5 * Math.sin(t * 6 + i * 2); c.fillStyle = i % 2 ? '#fff' : rainbow(t * 0.3 + i / 4); star(c, Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.05, r * 0.2 * q + 0.1, 4, 0.25); c.fill(); }
}
