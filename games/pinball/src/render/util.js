export const TAU = Math.PI * 2;
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

export function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
/** Lighten (k > 0) or darken (k < 0) a #rrggbb colour. */
export function tint(hex, k) { const t = k > 0 ? 255 : 0; return `rgb(${rgb(hex).map((v) => Math.round(v + (t - v) * Math.abs(k))).join(',')})`; }
export function fade(hex, a) { return `rgba(${rgb(hex).join(',')},${a})`; }
const hexOf = (h, s = 1, l = 0.6) => { const f = (n) => { const k = (n + h * 12) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; };
const RAINBOW = Array.from({ length: 36 }, (_, i) => hexOf(i / 36));
export const rainbow = (t) => RAINBOW[Math.floor(((t % 1) + 1) % 1 * 36)];

/** A soft round glow in a colour, made once and drawn many times. */
const glows = new Map();
export function glow(color) {
  let c = glows.get(color);
  if (c) return c;
  c = canvas(64, 64);
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, fade(color, 1)); g.addColorStop(0.25, fade(color, 0.55)); g.addColorStop(0.6, fade(color, 0.14)); g.addColorStop(1, fade(color, 0));
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  glows.set(color, c);
  return c;
}
export function shine(ctx, color, x, y, r, a = 1) {
  if (a <= 0) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(glow(color), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

/** Repeatable random numbers, so the artwork is the same every time. */
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function star(ctx, x, y, r, n = 5, inner = 0.45, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath();
}
