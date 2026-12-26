// Draws the happenings (rules in ../happen.js), the table being rebuilt, and the big
// titles across the table. View calls these in order, from the floor upwards.
import * as T from '../table.js';
import { MAZE, mazeXY, COURT, WELL } from '../happen.js';
import { Deep } from './deep.js';
import { Screen, overlay, SCREEN_W, SCREEN_H } from '../breakout/render/screen.js';
import { TAU, canvas, tint, fade, star, shine, rainbow } from './util.js';

const PI = Math.PI, FONT = '"Arial Black", "Avenir Next", system-ui, sans-serif';
const add = (c, f) => { c.globalCompositeOperation = 'lighter'; f(); c.globalCompositeOperation = 'source-over'; };
const disc = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const oval = (c, x, y, a, b, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fill(); };
const limb = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...pts[0]); if (pts.length === 3) c.quadraticCurveTo(...pts[1], ...pts[2]); else c.lineTo(...pts[1]); c.stroke(); };
const write = (c, s, x, y, size, col, edge = '#12042c') => { c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = size * 0.24; c.strokeStyle = edge; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
const BLOCK = ['#5ce1ff', '#ffe23c', '#c86aff', '#3c6aff', '#ff9a3c', '#5cff7a', '#ff4d6d'];

/** A cat, facing right, s units to its height. pose: sit, walk, reach, loaf, dance. */
export function cat(c, x, y, s, col, t, { pose = 'sit', flip = false, look = 0, blink = false } = {}) {
  const dark = tint(col, -0.35), pale = tint(col, 0.6);
  c.save(); c.translate(x, y); c.scale((flip ? -1 : 1) * s / 100, s / 100);
  const bob = pose === 'dance' ? Math.sin(t * 9) * 7 : pose === 'walk' ? Math.abs(Math.sin(t * 9)) * 4 : Math.sin(t * 2) * 1.5;
  limb(c, [[-34, -14], [-74, -26 + Math.sin(t * 4) * 16], [-62 + Math.sin(t * 3) * 10, -70 + Math.cos(t * 4) * 10]], 11, dark);
  if (pose === 'loaf') { oval(c, 0, -22, 50, 26, col); }
  else if (pose === 'walk') { for (const [k, q] of [[-28, 0], [-14, PI], [16, PI], [30, 0]]) limb(c, [[k, -26], [k + Math.sin(t * 13 + q) * 13, 0]], 11, k % 4 ? dark : col); oval(c, 0, -34 - bob, 42, 20, col); }
  else { oval(c, 0, -28, 31, 32, col); oval(c, 5, -24, 17, 22, pale); limb(c, [[-14, -8], [-6, -2]], 14, col); limb(c, [[12, -8], [20, -2]], 14, col); }
  if (pose === 'reach') { const q = (Math.sin(t * 5) + 1) / 2; limb(c, [[18, -40], [50, -42 + q * 14], [60 + q * 16, -34]], 12, col); disc(c, 60 + q * 16, -34, 8, pale); }
  if (pose === 'dance') { limb(c, [[-20, -44], [-50, -50 - bob * 3], [-46, -76 - bob * 3]], 11, col); limb(c, [[20, -44], [50, -50 + bob * 3], [46, -76 + bob * 3]], 11, col); }
  const hx = pose === 'walk' ? 40 : pose === 'loaf' ? 30 : 4, hy = (pose === 'walk' ? -56 : pose === 'loaf' ? -46 : -72) - bob;
  c.translate(hx, hy); c.rotate(look * 0.2 + (pose === 'dance' ? Math.sin(t * 9) * 0.2 : 0));
  for (const d of [-1, 1]) { c.fillStyle = col; c.beginPath(); c.moveTo(d * 27, -8); c.lineTo(d * 25, -42); c.lineTo(d * 5, -24); c.fill(); c.fillStyle = '#ffb0c8'; c.beginPath(); c.moveTo(d * 23, -16); c.lineTo(d * 22, -33); c.lineTo(d * 11, -24); c.fill(); }
  oval(c, 0, 0, 30, 26, col); c.strokeStyle = dark; c.lineWidth = 4; for (const k of [-8, 0, 8]) { c.beginPath(); c.moveTo(k, -25); c.lineTo(k * 0.8, -15); c.stroke(); }
  oval(c, 0, 9, 14, 10, pale);
  for (const d of [-1, 1]) { if (blink || Math.sin(t * 0.9 + s) > 0.97) limb(c, [[d * 12 - 6, -3], [d * 12, 1], [d * 12 + 6, -3]], 3, '#1c1020'); else { oval(c, d * 12, -3, 8, 9, '#d8ff7a'); oval(c, d * 12 + look * 4, -3, 3.4, 7.5, '#10160c'); disc(c, d * 12 + look * 4 + 2, -6, 2, '#fff'); } c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.6; for (const k of [-3, 1, 5]) { c.beginPath(); c.moveTo(d * 12, 8 + k * 0.4); c.lineTo(d * 37, 5 + k * 1.7); c.stroke(); } }
  c.fillStyle = '#ff7a9a'; c.beginPath(); c.moveTo(-4, 4); c.lineTo(4, 4); c.lineTo(0, 9); c.fill(); limb(c, [[-7, 12], [-3, 16], [0, 10]], 2.2, '#5a2c3c'); limb(c, [[7, 12], [3, 16], [0, 10]], 2.2, '#5a2c3c');
  c.restore();
}

/** What is on Cat TV. Each fills a 380 x 220 picture. */
const SKIT = {
  laser(c, t) {
    c.fillStyle = '#5a3c7a'; c.fillRect(0, 0, 380, 220); c.fillStyle = '#7a4a34'; c.fillRect(0, 165, 380, 55); c.fillStyle = '#ffd98a'; c.fillRect(290, 30, 60, 70); c.fillStyle = '#2c3c6a'; c.fillRect(296, 36, 48, 58);
    const dot = (q) => ({ x: 190 + Math.sin(q * 2.3) * 150, y: 120 + Math.sin(q * 3.7) * 70 }), d = dot(t), k = dot(t - 0.42), v = dot(t - 0.4).x - k.x;
    cat(c, k.x, 122 + k.y * 0.45, 105, '#ff9a3c', t * 1.6, { pose: 'walk', flip: v < 0, look: 1 }); shine(c, '#ff2c2c', d.x, d.y, 26, 1); disc(c, d.x, d.y, 5, '#fff');
  },
  vase(c, t) {
    c.fillStyle = '#3c6a7a'; c.fillRect(0, 0, 380, 220); c.fillStyle = '#8a5a34'; c.fillRect(20, 118, 250, 12);
    const q = t % 2.6, x = q < 1 ? 205 + q * 62 : 267 + (q - 1) * 60, y = q < 1 ? 92 : 92 + (q - 1) ** 2 * 330;
    cat(c, 130, 118, 100, '#8a8fa8', t, { pose: q < 1.1 ? 'reach' : 'sit', look: q > 1.3 ? -0.2 : 1, blink: q > 1.9 });
    if (y < 200) { c.save(); c.translate(x, y); c.rotate(q > 1 ? (q - 1) * 4 : 0); c.fillStyle = '#5ce1ff'; c.beginPath(); c.moveTo(-9, -24); c.lineTo(9, -24); c.quadraticCurveTo(20, 4, 9, 24); c.lineTo(-9, 24); c.quadraticCurveTo(-20, 4, -9, -24); c.fill(); disc(c, 0, -32, 8, '#ff5cc8'); c.restore(); }
    else { c.fillStyle = '#5ce1ff'; for (let i = 0; i < 9; i++) c.fillRect(300 + Math.cos(i * 2) * (20 + i * 5), 206 - Math.abs(Math.sin(i * 5)) * 26 * Math.max(0, 2 - q), 9, 7); if (q > 1.7) write(c, 'OOPS', 310, 150, 30, '#ffe23c'); }
  },
  piano(c, t) {
    c.fillStyle = '#4a1430'; c.fillRect(0, 0, 380, 220); c.fillStyle = '#ffe08a33'; c.beginPath(); c.moveTo(190, 0); c.lineTo(60, 220); c.lineTo(320, 220); c.fill();
    cat(c, 190, 165, 135, '#e8e4dc', t * 1.5, { pose: 'dance', look: Math.sin(t * 3) }); c.fillStyle = '#16101c'; c.fillRect(70, 150, 240, 70);
    for (let i = 0; i < 12; i++) { const on = Math.floor(t * 7) % 12 === (i * 5) % 12; c.fillStyle = on ? '#ffe23c' : '#fff'; c.fillRect(77 + i * 19, 158 + (on ? 4 : 0), 17, 48); if (i % 7 !== 2 && i % 7 !== 6) { c.fillStyle = '#16101c'; c.fillRect(90 + i * 19, 158, 10, 27); } }
    c.font = '32px system-ui'; c.textAlign = 'center'; for (let i = 0; i < 5; i++) { const q = (t * 0.6 + i / 5) % 1; c.globalAlpha = 1 - q; c.fillStyle = rainbow(i / 5); c.fillText(i % 2 ? '\u266a' : '\u266b', 60 + i * 65 + Math.sin(q * 6) * 12, 150 - q * 130); } c.globalAlpha = 1;
  },
  robot(c, t) {
    c.fillStyle = '#c8b89a'; c.fillRect(0, 0, 380, 220); c.fillStyle = '#a89470'; for (let i = 0; i < 6; i++) c.fillRect(0, 122 + i * 18, 380, 2); c.fillStyle = '#fff6'; c.fillRect(0, 100, 380, 12);
    const x = 190 + Math.sin(t * 1.1) * 125, y = 180 + Math.sin(t * 2.2) * 12; oval(c, x, y + 8, 60, 14, '#0004'); oval(c, x, y, 58, 17, '#2c2f3a'); oval(c, x, y - 5, 56, 14, '#5a6078'); disc(c, x + 34, y - 4, 4, Math.floor(t * 4) % 2 ? '#5cff7a' : '#1c5a2c');
    cat(c, x, y - 6, 110, '#3c3c46', t, { pose: 'loaf', flip: Math.cos(t * 1.1) < 0, look: 0.3 }); oval(c, x + (Math.cos(t * 1.1) < 0 ? -33 : 33), y - 88, 24, 8, '#ffe23c');
  },
  conga(c, t) {
    c.fillStyle = `hsl(${t * 70 % 360} 55% 24%)`; c.fillRect(0, 0, 380, 220); for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { c.fillStyle = `hsl(${(i * 47 + j * 90 + Math.floor(t * 4) * 60) % 360} 90% 55%)`; c.fillRect(i * 38, 160 + j * 20, 36, 18); }
    disc(c, 190, 26, 18, '#e8e8ff'); for (let i = 0; i < 6; i++) add(c, () => shine(c, rainbow(i / 6), 190 + Math.cos(t + i) * 150, 90 + Math.sin(t * 1.3 + i) * 60, 40, 0.5));
    ['#ff9a3c', '#8a8fa8', '#e8e4dc', '#3c3c46', '#c87a4a'].forEach((k, i) => cat(c, ((i * 92 + t * 46) % 460) - 40, 190, 92, k, t + i * 0.18, { pose: 'dance' }));
  },
  box(c, t) {
    c.fillStyle = '#34506a'; c.fillRect(0, 0, 380, 220); c.fillStyle = '#7a5a3c'; c.fillRect(0, 175, 380, 45);
    const q = t % 5, x = q < 1.6 ? 60 + q * 80 : 190, y = q < 1.6 ? 185 : q < 2 ? 185 - Math.sin((q - 1.6) / 0.4 * PI) * 70 : 168, w = q > 2 ? 46 + Math.sin(t * 16) * Math.max(0, 2.6 - q) * 12 : 38;
    c.fillStyle = '#8a6434'; c.fillRect(190 - w, 150, w * 2, 12); cat(c, x, y, q > 2 ? 150 : 135, '#ffb35c', t, { pose: q < 1.6 ? 'walk' : 'sit', blink: q > 3.2 }); c.fillStyle = '#c89a5c'; c.beginPath(); c.moveTo(190 - w, 155); c.lineTo(190 + w, 155); c.lineTo(190 + w * 0.9, 208); c.lineTo(190 - w * 0.9, 208); c.fill();
    if (q > 3) write(c, 'IT FITS', 190, 46, 32, '#fff');
  },
};

export class Happenings {
  constructor(view) { this.v = view; this.deep = null; this.bolts = []; this.banner = null; this.morph = null; this.tv = canvas(380, 220); this.tiny = canvas(112, 175); this.age = 0; }
  of(g, id) { return g.haps.find((h) => h.id === id); }
  get three() { return this.deep ??= new Deep(); }

  consume(events, g) {
    const v = this.v;
    for (const e of events) {
      const { x, y } = e;
      switch (e.t) {
        case 'hap': this.banner = { text: e.name, hint: e.hint, c: e.c, t: 0, big: !e.light }; v.blink(e.c, e.light ? 0.15 : 0.3); v.quake(e.light ? 2 : 6); if (['space', 'fight', 'breakout'].includes(e.id)) this.age = 0; break;
        case 'hapWon': v.blink('#ffe23c', 0.35); v.boom(x, y, 2, '#ffe23c'); v.confetti = 1.2; break;
        case 'morph': if (v.layers[e.from]) { const L = v.layers[e.from], old = canvas(L.floor.width / 2, L.floor.height / 2), o = old.getContext('2d'); for (const p of [L.floor, L.top]) if (p) o.drawImage(p, 0, 0, old.width, old.height); this.morph = { old, t: 0 }; } this.banner = { text: g.tb.name, hint: `TABLE ${g.p.level + 1}`, c: '#ffe23c', t: -0.7, big: true }; v.trails.clear(); v.quake(14); break;
        case 'zapbolt': this.bolts.push({ ...e, t: 0, seed: Math.random() * 99 }); v.spark(x, y, ['#fff', '#8ad8ff'], 14, 330, 0.4); v.ring(x, y, 50, '#8ad8ff', 0.3); v.quake(2.5); break;
        case 'coin': v.spark(x, y, '#ffe23c', 4, 170, 0.35); break;
        case 'flare': v.puff(x, y, 60, '#ff7a1c', 0.45, 1.8); v.spark(x, y, ['#ffe23c', '#ff7a1c'], 12, 300, 0.5, { vy: -120 }); break;
        case 'swat': case 'tickle': case 'boing': case 'grab': v.ring(x, y, 60, '#ffb0d8', 0.35, 6); v.spark(x, y, ['#fff', '#ffb0d8'], 12, 330, 0.4); v.quake(4); break;
        case 'munch': v.spark(x, y, '#ffe23c', 3, 120, 0.25); break;
        case 'ghost': case 'ghosted': v.boom(x, y, 1, e.t === 'ghost' ? '#5ce1ff' : '#ff4d6d'); break;
        case 'bkBrick': v.boom(x, y + 110, 0.5, `rgb(${overlay(y * 3 / 8)})`); break;
        case 'pongPoint': case 'pongLost': v.boom(x, y, 1, e.t === 'pongPoint' ? '#5cff9a' : '#ff4d6d'); break;
        case 'line': v.blink('#ffffff', 0.25); v.spark(x, y, BLOCK, 40, 520, 0.7, { sq: true, w: 9, g: 500 }); v.quake(6); break;
        case 'loot': v.boom(x, y, 1.2, '#ffb03c'); v.spark(x, y, ['#ffe23c', '#ffd23c', '#fff3a0'], 22, 380, 1.1, { sq: true, w: 9, g: 620, vy: -160 }); break;
        case 'splash': v.spark(x, y, ['#a8e8ff', '#fff', '#5cb8ff'], 22, 380, 0.7, { vy: -260, g: 900 }); v.quake(2); break;
        case 'quack': v.pop(x, y - 30, 'QUACK!', '#ffe23c', 26); v.spark(x, y, '#ffe23c', 10, 240, 0.4); break;
        case 'stomp': v.quake(20); v.ring(x, y, 190, '#ffffff', 0.5, 14); v.ring(x, y, 280, '#c89a7a', 0.7, 8); for (let i = 0; i < 14; i++) v.puff(x + Math.cos(i / 14 * TAU) * 70, y + Math.sin(i / 14 * TAU) * 60, 40, '#c8b09a', 0.6, 2); break;
        case 'star': if (x) v.spark(x, y, '#ffe23c', 16, 320, 0.5); break;
        case 'rivalStar': v.spark(x, y, '#ff3c5a', 16, 320, 0.5); break;
        case 'freeze': v.blink('#a8f0ff', 0.4); v.ring(x, y, 330, '#a8f0ff', 0.6, 5); break;
        case 'timeshot': v.ring(x, y, 90, '#a8f0ff', 0.3, 7); v.spark(x, y, ['#fff', '#a8f0ff'], 20, 420, 0.4); break;
        case 'breach': v.blink('#ffffff', 0.8); v.boom(x, y, 3.4, '#ff7a1c'); v.quake(20); this.banner = null; break;
        case 'tunnel': case 'home': this.age = 0; break;
        case 'planet': this.lift = { t: 0, c: '#5cff9a' }; break;
        case 'punch': this.hitAt = { t: 0, dmg: e.dmg }; break;
      }
    }
  }

  // ======== somewhere else entirely ========
  whole(c, g, dt) {
    const h = g.haps.find((o) => o.id === 'space' || o.id === 'fight' || o.id === 'breakout' || o.ride); if (!h) return false;
    const v = this.v, k = v.k, W = v.el.width, H = v.el.height, t = v.t; this.age += dt; this.t = t;
    c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (h.id === 'space') this.space(c, h, t, dt, W, H); else if (h.id === 'fight') this.fight(c, h, t, dt); else if (h.id === 'breakout') this.breakout(c, h, t); else this.ride(c, h.ride, t, W, H);
    if (h.id !== 'fight') { c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(20, 984, 600, 6); c.fillStyle = h.def.c; c.fillRect(20, 984, 600 * (h.ride ? 1 - h.ride.t / 570 : h.left / h.len), 6); }
    if (this.age < 0.5) { c.fillStyle = `rgba(255,255,255,${(1 - this.age / 0.5) * (v.calm ? 0.4 : 1)})`; c.fillRect(0, 0, 640, 1000); }
    v.effects(c, dt); this.title(c, dt); v.trails.clear();
    return true;
  }

  /** Breakout's own screen, white shapes behind strips of coloured film, set in an old wooden cabinet. */
  breakout(c, h, t) {
    const s = this.old ??= new Screen(), pic = this.oldPic ??= canvas(SCREEN_W, SCREEN_H), w = h.wall, K = 8 / 3;
    w.ball = null;
    const rgba = s.draw(w, { text: (m) => {
      for (const b of h.balls) m.rect(Math.round(b.x / K - 2), Math.round(b.y / K - 2), 4, 4);
      for (const f of [h.L, h.R]) for (let i = 0; i <= 55; i++) { const r = (f.r0 + (f.r1 - f.r0) * i / 55) / K; m.rect((f.px + Math.cos(f.a) * i * K) / K - r, (f.py + Math.sin(f.a) * i * K) / K - r, r * 2, r * 2); }
      for (let x = 8; x < 64; x++) { const y = 246 + (x - 8) * 0.52; m.rect(x, y, 1, 3); m.rect(239 - x, y, 1, 3); }
      if (h.wait && Math.floor(t * 4) % 2) m.centred(160, h.lives < 3 ? 'NEXT BALL' : 'SMASH THE WALL', 2);
    } });
    const p = pic.getContext('2d'); p.putImageData(new ImageData(rgba, SCREEN_W, SCREEN_H), 0, 0);
    const wood = c.createLinearGradient(0, 0, 640, 0); wood.addColorStop(0, '#4a2412'); wood.addColorStop(0.5, '#8a4a22'); wood.addColorStop(1, '#4a2412'); c.fillStyle = wood; c.fillRect(0, 0, 640, 1000);
    for (const [i, col] of ['#ff3030', '#ff961e', '#28e646', '#ffeb32'].entries()) { c.fillStyle = col; c.fillRect(0, 82 + i * 6, 640, 6); }
    write(c, 'BREAKOUT', 320, 66, 58, '#ffeb32', '#3a0c04');
    c.imageSmoothingEnabled = false; c.drawImage(pic, 0, 110, 640, 853.3); c.imageSmoothingEnabled = true;
    if (!this.v.calm) add(c, () => { c.globalAlpha = 0.28; c.drawImage(pic, -5, 105, 650, 863); c.globalAlpha = 1; });
    c.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = 110; y < 963; y += 8) c.fillRect(0, y, 640, 2.4);
  }

  space(c, h, t, dt, W, H) {
    const d = this.three; d.space(c, h, t, dt, W, H);
    c.textBaseline = 'middle';
    for (const p of h.planets) { const q = d.project(p.x, p.y, 0.15); if (!q || q.k < 0.3) continue; const r = p.r * q.k; if (!p.hit) { c.strokeStyle = '#ffe23c'; c.lineWidth = 2.5; c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 6 + p.i); c.beginPath(); c.arc(q.x, q.y, r * 1.35 + 5, t + p.i, t + p.i + 4.6); c.stroke(); c.globalAlpha = 1; } write(c, p.name, q.x, q.y - r * 1.5 - 12, Math.max(9, 17 * q.k), p.hit ? '#5cff9a' : '#fff'); }
    c.textBaseline = 'alphabetic';
    h.planets.forEach((p, i) => { const x = 320 + (i - 3.5) * 44; disc(c, x, 40, 15, p.hit ? p.c : 'rgba(255,255,255,0.12)'); c.strokeStyle = p.hit ? '#5cff9a' : 'rgba(255,255,255,0.4)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, 40, 15, 0, TAU); c.stroke(); });
    if (h.lost) write(c, 'LOST IN SPACE', 320, 520, 44, '#5ce1ff');
  }

  ride(c, r, t, W, H) {
    const d = this.three, o = d.tunnel(c, r, t, W, H);
    for (const th of [...r.things].sort((a, b) => b.z - a.z)) {
      const p = d.down(o, th.a, th.z), s = p.s * 46;
      if (th.bad) { add(c, () => shine(c, '#ff2c4a', p.x, p.y, s * 2.2, 0.8)); c.save(); c.translate(p.x, p.y); c.rotate(t * 3 + th.seed * 6); c.fillStyle = '#2a0a14'; star(c, 0, 0, s * 1.15, 8, 0.6); c.fill(); c.strokeStyle = '#ff4d6d'; c.lineWidth = 4 * p.s + 0.5; c.stroke(); c.restore(); }
      else { add(c, () => shine(c, '#ffe23c', p.x, p.y, s * 2, 0.8)); c.fillStyle = '#ffe23c'; star(c, p.x, p.y, s, 5, 0.45, t * 3); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2 * p.s + 0.3; c.stroke(); }
    }
    const b = d.down(o, r.a, 0.1); add(c, () => { shine(c, '#5ce1ff', b.x, b.y, 95, 0.9); for (let i = 1; i < 7; i++) { const q = d.down(o, r.a - r.va * i * 3, 0.1 + i * 0.018); shine(c, rainbow(t + i / 9), q.x, q.y, 58 * q.s, 0.6); } });
    this.big(c, b.x, b.y, 34);
    if (r.got > 1) write(c, `${r.got} IN A ROW`, 320, 80, 34, '#ffe23c');
  }
  /** The player's own ball, drawn larger. */
  big(c, x, y, r) { const v = this.v; if (!v.sprites[`ball:${v.skin.id}`]) { disc(c, x, y, r, '#dfe8f5'); return; } c.drawImage(v.sprites[`ball:${v.skin.id}`], x - r, y - r, r * 2, r * 2); }

  // ---- the fight ----
  fight(c, h, t, dt) {
    const G = 720, hit = this.hitAt && (this.hitAt.t += dt) < 0.12 && !this.v.calm ? this.hitAt.dmg * 0.7 : 0;
    c.save(); c.translate((Math.random() - 0.5) * hit, (Math.random() - 0.5) * hit);
    let g = c.createLinearGradient(0, 0, 0, G); g.addColorStop(0, '#1a0636'); g.addColorStop(0.55, '#8a1c5a'); g.addColorStop(1, '#ff8a3c'); c.fillStyle = g; c.fillRect(-20, -20, 680, 1040);
    disc(c, 320, 470, 150, '#ffd98a'); c.fillStyle = '#5a1040'; for (let i = 0; i < 6; i++) c.fillRect(150, 470 + i * 24, 340, 4 + i * 2);
    c.fillStyle = '#2a0a34'; for (const [x, w] of [[70, 150], [570, 150]]) for (let i = 0; i < 4; i++) { const y = 660 - i * 82, q = w * (1 - i * 0.17); c.beginPath(); c.moveTo(x - q * 0.72, y); c.quadraticCurveTo(x - q * 0.4, y - 12, x - q * 0.34, y - 34); c.lineTo(x + q * 0.34, y - 34); c.quadraticCurveTo(x + q * 0.4, y - 12, x + q * 0.72, y); c.fill(); c.fillRect(x - q * 0.3, y, q * 0.6, 50); }
    for (let i = 0; i < 13; i++) { const up = Math.abs(Math.sin(t * 5 + i * 1.7)) * 15, x = 10 + i * 52; disc(c, x, 668 - up, 24, ['#1c0a2c', '#2a1040'][i % 2]); disc(c, x - 7, 663 - up, 2.6, '#ffe23c'); disc(c, x + 7, 663 - up, 2.6, '#ffe23c'); }
    g = c.createLinearGradient(0, G - 26, 0, 1000); g.addColorStop(0, '#c86a3c'); g.addColorStop(0.3, '#6a2434'); g.addColorStop(1, '#120418'); c.fillStyle = g; c.fillRect(-20, G - 26, 680, 330);
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 3; for (let i = -7; i <= 7; i++) { c.beginPath(); c.moveTo(320 + i * 50, G - 26); c.lineTo(320 + i * 160, 1000); c.stroke(); }
    const X = (x) => 60 + x;
    for (const o of [h.z, h.a]) this.fighter(c, X(o.x), G, o, o === h.a ? null : h.foe, t, h);
    for (const s of h.shots) add(c, () => { const x = X(s.x); shine(c, '#5ce1ff', x, G - 150, 115, 1); shine(c, '#ffffff', x, G - 150, 62, 1); for (let i = 1; i < 6; i++) shine(c, '#3c6aff', x - Math.sign(s.v) * i * 19, G - 150 + Math.sin(t * 30 + i) * 6, 70 - i * 8, 0.6); });
    c.restore();
    // health, names, the clock
    const bar = (x, w, o, name, right) => { c.fillStyle = '#000a'; c.fillRect(x - 4, 44, w + 8, 34); c.fillStyle = '#7a1c1c'; c.fillRect(x, 48, w, 26); const q = w * Math.max(0, o.hp) / 100; c.fillStyle = o.hp > 30 ? '#ffd23c' : Math.floor(t * 8) % 2 ? '#ff3c3c' : '#fff'; c.fillRect(right ? x + w - q : x, 48, q, 26); c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(x, 48, w, 26); c.font = `900 18px ${FONT}`; c.textAlign = right ? 'right' : 'left'; c.fillStyle = '#fff'; c.fillText(name, right ? x + w : x, 100); for (let i = 0; i < 3; i++) { c.fillStyle = i < o.power ? '#5ce1ff' : '#0008'; c.fillRect(right ? x + w - 30 - i * 32 : x + i * 32, 110, 28, 9); } };
    bar(24, 240, h.a, 'YOU', true); bar(376, 240, h.z, h.foe.name, false); write(c, String(Math.ceil(h.left / 60)), 320, 78, 40, '#fff');
    if (h.a.power >= 3 && !h.over) write(c, 'BOTH = FIREBALL', 320, 170, 32, Math.floor(t * 7) % 2 ? '#5ce1ff' : '#fff');
    c.font = `900 17px ${FONT}`; for (const [x, a, b] of [[150, 'TAP  PUNCH', 'HOLD  BLOCK'], [490, 'TAP  KICK', 'HOLD  ADVANCE']]) { c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.roundRect?.(x - 105, 858, 210, 76, 16); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(a, x, 888); c.fillStyle = '#ffe23c'; c.fillText(b, x, 916); }
    if (h.intro) write(c, h.intro > 45 ? `ROUND ${h.level + 1}` : 'FIGHT!', 320, 400, h.intro > 45 ? 62 : 92, '#ffe23c', '#c81c3c');
    if (h.over) write(c, h.ko ? 'K.O.' : 'TIME', 320, 400, 60 + Math.max(0, 40 - h.over * 3) + 40, '#ff3c3c', '#fff');
    if (h.a.combo > 1 && h.t - h.a.last < 60) write(c, `${h.a.combo} HITS`, 130, 230, 38, '#ffe23c');
  }

  /** A pinball with arms, legs and attitude. foe: null for the player. */
  fighter(c, x, y, o, foe, t, h) {
    const col = foe?.c ?? '#dfe8f5', trim = foe?.c2 ?? '#ff3c3c', q = o.act ? Math.sin(Math.min(1, o.at / { punch: 18, kick: 30, special: 34 }[o.act]) * PI) : 0, down = h.over && h.ko && o.hp <= 0, hurt = o.stun > 0, walk = o.walk ? Math.sin(t * 13) * 20 : 0;
    c.save(); c.translate(x, y); oval(c, 0, 4, 58, 11, 'rgba(0,0,0,0.4)'); c.scale(o.face * 1.5, 1.5);
    if (down) { const f = Math.min(1, h.over / 24); c.translate(-f * 40, -8 - Math.sin(f * PI) * 90); c.rotate(-f * PI / 2); } else if (hurt) { c.rotate(-0.22); c.translate(-6, 0); }
    const by = -108 - Math.abs(walk) * 0.2 + Math.sin(t * 6 + (foe ? 2 : 0)) * 3, lean = o.act === 'punch' ? q * 12 : o.act === 'kick' ? -q * 14 : 0, dark = tint(col, -0.4);
    if (foe?.look === 'cat') limb(c, [[-34, by + 24], [-90, by + 20], [-84, by - 40 + Math.sin(t * 5) * 14]], 12, col);
    if (foe?.look === 'count') { c.fillStyle = '#c81c3c'; c.beginPath(); c.moveTo(-10, by - 34); c.quadraticCurveTo(-96, by + 40, -74 + Math.sin(t * 5) * 8, -6); c.lineTo(10, by + 40); c.fill(); }
    limb(c, [[-16, by + 36], [-30 - walk, by + 74], [-24 - walk, -6]], 17, dark);
    if (o.act === 'kick') limb(c, [[14, by + 32], [40 + q * 30, by + 38 - q * 24], [30 + q * 92, by + 62 - q * 66]], 18, col); else limb(c, [[16, by + 36], [36 + walk, by + 70], [24 + walk, -6]], 17, col);
    const shoe = (sx, sy) => oval(c, sx + 7, sy, 17, 10, trim); shoe(-24 - walk, -6); if (o.act === 'kick') shoe(30 + q * 92, by + 62 - q * 66); else shoe(24 + walk, -6);
    limb(c, [[-24, by + 2], [-46, by + 26], o.block ? [30, by - 18] : [-18, by + 24]], 14, dark);
    const g = c.createRadialGradient(lean - 16, by - 20, 4, lean, by, 50); g.addColorStop(0, '#fff'); g.addColorStop(0.4, col); g.addColorStop(1, tint(col, -0.6)); disc(c, lean, by, 48, h.t - (o.hitAt ?? -99) < 5 ? '#fff' : g);
    // the face
    const fx = lean + 14, fy = by - 4;
    if (foe?.look === 'cat') { for (const d of [-20, 20]) { c.fillStyle = col; c.beginPath(); c.moveTo(lean + d - 14, by - 38); c.lineTo(lean + d + 2, by - 74); c.lineTo(lean + d + 15, by - 36); c.fill(); } c.strokeStyle = '#fff'; c.lineWidth = 2; for (const k of [-4, 4, 12]) { c.beginPath(); c.moveTo(fx + 12, fy + 14); c.lineTo(fx + 48, fy + 10 + k); c.stroke(); } }
    if (foe?.look === 'king') { c.fillStyle = '#ff3c8a'; c.beginPath(); c.moveTo(lean - 32, by - 38); c.lineTo(lean - 36, by - 78); c.lineTo(lean - 14, by - 56); c.lineTo(lean, by - 86); c.lineTo(lean + 14, by - 56); c.lineTo(lean + 36, by - 78); c.lineTo(lean + 32, by - 38); c.fill(); }
    if (foe?.look === 'robot') { limb(c, [[lean, by - 46], [lean, by - 70]], 5, '#5a6078'); disc(c, lean, by - 72, 8, Math.floor(t * 5) % 2 ? '#ff3c3c' : '#7a1c1c'); }
    if (!foe) { limb(c, [[lean - 46, by - 18], [lean, by - 34], [lean + 45, by - 18]], 12, trim); limb(c, [[lean - 45, by - 18], [lean - 72, by - 24 + Math.sin(t * 9) * 8], [lean - 90, by - 8 + Math.cos(t * 8) * 10]], 8, trim); }
    for (const d of [-11, 13]) { if (hurt || down) { limb(c, [[fx + d - 6, fy - 6], [fx + d + 6, fy + 4]], 4, '#1c1020'); limb(c, [[fx + d + 6, fy - 6], [fx + d - 6, fy + 4]], 4, '#1c1020'); } else { oval(c, fx + d, fy, 8, 10, foe?.look === 'robot' ? '#ff3c3c' : '#fff'); disc(c, fx + d + 3, fy + 1, 4, '#1c1020'); limb(c, [[fx + d - 9, fy - 12 - Math.sign(d) * 3], [fx + d + 9, fy - 12 + Math.sign(d) * 3]], 5, '#1c1020'); } }
    if (foe?.look === 'count') { c.fillStyle = '#fff'; for (const d of [-7, 7]) { c.beginPath(); c.moveTo(fx + d - 4, fy + 20); c.lineTo(fx + d + 4, fy + 20); c.lineTo(fx + d, fy + 32); c.fill(); } }
    limb(c, hurt ? [[fx - 7, fy + 24], [fx, fy + 16], [fx + 8, fy + 24]] : [[fx - 8, fy + 20], [fx + 2, fy + (o.act ? 30 : 24)], [fx + 10, fy + 19]], 4, '#1c1020');
    const hand = o.act === 'punch' ? [36 + q * 72, by - 4 - q * 6] : o.act === 'special' ? [40 + q * 34, by + 4] : o.block ? [44, by - 24] : [48, by + 16 + Math.sin(t * 6) * 5];
    limb(c, [[26, by + 6], [44, by + 24 - q * 20], hand], 15, col); disc(c, ...hand, 16, trim); if (o.act === 'special') { disc(c, hand[0] - 4, by + 24, 15, trim); add(c, () => shine(c, '#5ce1ff', hand[0] + 24, by + 10, 30 + q * 46, 1)); }
    if (o.block) add(c, () => { c.strokeStyle = 'rgba(92,225,255,0.8)'; c.lineWidth = 6; c.beginPath(); c.arc(0, by, 74, -0.9, 0.9); c.stroke(); });
    if (o.act && q > 0.6) { c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 5; c.beginPath(); c.arc(0, by, 108, o.act === 'kick' ? -0.4 : -0.3, 0.45); c.stroke(); }
    c.restore();
    if (down && h.over > 24) for (let i = 0; i < 4; i++) { c.fillStyle = '#ffe23c'; star(c, x - o.face * 130 + Math.cos(t * 5 + i * PI / 2) * 40, y - 60 + Math.sin(t * 5 + i * PI / 2) * 12, 10); c.fill(); }
  }

  // ======== on the floor ========
  panel(c, x, y, w, h, col) { c.fillStyle = 'rgba(4,2,20,0.8)'; c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, 12); else c.rect(x, y, w, h); c.fill(); add(c, () => { c.globalAlpha = 0.35; c.lineWidth = 11; c.stroke(); c.globalAlpha = 1; }); c.lineWidth = 3; c.stroke(); }

  under(c, g, t) {
    const cats = this.of(g, 'cats');
    if (cats) {
      const q = Math.min(1, cats.t / 20, cats.left / 20), x = this.tv.getContext('2d'); x.save(); SKIT[cats.skit](x, t); x.restore(); x.fillStyle = 'rgba(0,0,0,0.13)'; for (let i = 0; i < 220; i += 4) x.fillRect(0, i, 380, 1.5);
      c.save(); c.translate(300, 612); c.scale(1, q); this.v.upright(c); limb(c, [[-20, -112], [-80, -190]], 6, '#8a8fa8'); limb(c, [[20, -112], [80, -190]], 6, '#8a8fa8'); this.panel(c, -200, -120, 400, 240, '#ffb0d8'); c.drawImage(this.tv, -190, -110); c.restore();
    }
    for (const h of g.haps) this[`u_${h.id}`]?.(c, h, t, g);
  }
  u_blaze(c, h, t) { add(c, () => { for (const f of h.fires) { const q = 1 - (h.t - f.t) / 170, w = Math.sin(t * 17 + f.t) * 5; shine(c, '#ff3c0c', f.x, f.y, 25 * q + 7, 0.75 * q); shine(c, '#ffc23c', f.x + w * 0.5, f.y - 7 * q, 15 * q + 2, 0.9 * q); shine(c, '#ff7a1c', f.x + w, f.y - 17 * q, 11 * q, 0.7 * q); } }); }
  u_muncher(c, h, t) {
    const S = MAZE.cell; this.panel(c, MAZE.x + 4, MAZE.y + 4, S * 11 - 8, S * 7 - 8, '#3c5cff');
    c.lineCap = 'round'; MAZE.rows.forEach((row, r) => { if (r && r < 6) [...row].forEach((ch, k) => { if (ch !== '#' || k === 0 || k === 10) return; const p = mazeXY(k, r); c.strokeStyle = '#3c6aff'; c.lineWidth = 13; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + (row[k + 1] === '#' ? S : 0.1), p.y); c.stroke(); }); });
    for (const d of h.dots) { const p = mazeXY(d.c, d.r); disc(c, p.x, p.y, 4.5, '#ffe8b0'); }
    const m = h.at(h.me), dir = Math.atan2(h.me.tr - h.me.r, h.me.tc - h.me.c), bite = Math.abs(Math.sin(t * 14)) * 0.75; add(c, () => shine(c, '#ffe23c', m.x, m.y, 38, 0.6)); c.fillStyle = '#ffe23c'; c.beginPath(); c.moveTo(m.x, m.y); c.arc(m.x, m.y, 15, dir + bite, dir + TAU - bite); c.fill();
    for (const o of h.ghosts) { if (o.out) continue; const p = h.at(o), col = ['#ff4d6d', '#5cf0ff'][o.i]; c.fillStyle = col; c.beginPath(); c.arc(p.x, p.y - 2, 14, PI, 0); for (let i = 0; i <= 6; i++) c.lineTo(p.x + 14 - i * 28 / 6, p.y + 13 - (i % 2) * 5); c.fill(); for (const d of [-5, 6]) { disc(c, p.x + d, p.y - 3, 4.5, '#fff'); disc(c, p.x + d + Math.sign(m.x - p.x) * 2, p.y - 3 + Math.sign(m.y - p.y) * 1.5, 2.3, '#1c1c8a'); } }
  }
  u_pong(c, h, t) {
    const C = COURT; this.panel(c, C.x0 - 6, C.y0 - 8, C.x1 - C.x0 + 12, C.y1 - C.y0 + 16, '#ffffff'); c.fillStyle = 'rgba(255,255,255,0.35)'; for (let x = C.x0 + 6; x < C.x1; x += 26) c.fillRect(x, 615, 14, 4);
    c.save(); c.globalAlpha = 0.4; for (const [n, y] of [[h.pts[1], 590], [h.pts[0], 676]]) { c.save(); c.translate(300, y); this.v.upright(c); write(c, n, 0, 0, 56, '#fff'); c.restore(); } c.restore();
    c.fillStyle = '#ff5c7a'; c.fillRect(h.cpu - C.w, C.y0 + 6, C.w * 2, 12); c.fillStyle = '#5cff9a'; c.fillRect(h.you - C.w, C.y1 - 18, C.w * 2, 12); add(c, () => shine(c, '#5cff9a', h.you, C.y1 - 12, 64, 0.5)); if (!h.wait || Math.floor(t * 8) % 2) { c.fillStyle = '#fff'; c.fillRect(h.b.x - 8, h.b.y - 8, 16, 16); add(c, () => shine(c, '#ffffff', h.b.x, h.b.y, 30, 0.6)); }
  }
  u_blocks(c, h, t) {
    const S = WELL.cell, cell = (x, y, k) => { const X = WELL.x + x * S, Y = WELL.y + y * S; c.fillStyle = BLOCK[k]; c.fillRect(X + 1, Y + 1, S - 2, S - 2); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(X + 1, Y + 1, S - 2, 5); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(X + 1, Y + S - 6, S - 2, 5); };
    this.panel(c, WELL.x - 5, WELL.y - 5, S * WELL.cols + 10, S * WELL.rows + 10, '#5ce1ff'); for (const [k, v] of h.cells) cell(k % 20, Math.floor(k / 20), v); add(c, () => shine(c, BLOCK[h.p.k], WELL.x + (h.p.x + 1.5) * S, WELL.y + (h.p.y + 1) * S, 80, 0.4)); for (const [x, y] of h.p.cells) cell(h.p.x + x, h.p.y + y, h.p.k);
  }
  u_kraken(c, h, t, g) { // it is watching
    const b = g.balls[0] ?? { x: 300, y: 600 }, q = Math.min(1, h.t / 50, h.left / 30), open = q * (Math.sin(t * 0.8) > 0.96 ? 0.1 : 1), dx = Math.max(-26, Math.min(26, (b.x - 300) * 0.14)), dy = Math.max(-14, Math.min(14, (b.y - 640) * 0.1));
    oval(c, 300, 640, 190 * q, 116 * q, 'rgba(20,4,44,0.8)'); for (let i = 0; i < 9; i++) disc(c, 300 + Math.cos(i * 2.2) * 158 * q, 640 + Math.sin(i * 2.2) * 92 * q, 8, 'rgba(200,60,255,0.35)');
    oval(c, 300, 640, 92 * q, 62 * open, '#ffe88a'); add(c, () => shine(c, '#ffb03c', 300, 640, 125 * q, 0.5)); if (open > 0.3) { disc(c, 300 + dx, 640 + dy, 42 * open, '#ff7a1c'); oval(c, 300 + dx, 640 + dy, 12, 36 * open, '#14041c'); disc(c, 312 + dx, 624 + dy, 8, '#fff'); } c.strokeStyle = '#7a2cc8'; c.lineWidth = 12; c.beginPath(); c.ellipse(300, 640, 94 * q, 62 * open + 2, 0, 0, TAU); c.stroke();
  }
  u_train(c) { c.lineCap = 'butt'; c.strokeStyle = 'rgba(90,50,24,0.9)'; c.lineWidth = 7; for (let x = 14; x < 594; x += 19) { const y = 602 + 28 * Math.sin(x / 80); c.beginPath(); c.moveTo(x - 3, y - 19); c.lineTo(x + 3, y + 19); c.stroke(); } for (const d of [-11, 11]) { c.strokeStyle = '#c8d0e0'; c.lineWidth = 3.5; c.beginPath(); for (let x = 8; x <= 594; x += 8) c.lineTo(x, 602 + 28 * Math.sin(x / 80) + d); c.stroke(); } for (const x of [8, 594]) { disc(c, x, 602 + 28 * Math.sin(x / 80), 34, '#1c1420'); } }
  u_rival(c, h, t) { for (const s of h.stars) { add(c, () => shine(c, '#ffe23c', s.x, s.y, 44, 0.7)); c.fillStyle = '#ffe23c'; star(c, s.x, s.y, 17 + Math.sin(t * 6 + s.x) * 2, 5, 0.45, t * 1.5); c.fill(); c.strokeStyle = '#7a4a0c'; c.lineWidth = 2; c.stroke(); } }
  u_tunnel(c, h, t) {
    if (h.ride) return; const { x, y } = h.m, q = Math.min(1, h.t / 40);
    disc(c, x, y, 46 * q, '#020108'); add(c, () => { shine(c, '#5cff9a', x, y, 125 * q, 0.6); for (let i = 0; i < 8; i++) { const z = (i / 8 + t * 0.7) % 1; c.globalAlpha = z; c.strokeStyle = rainbow(i / 8 + t * 0.3); c.lineWidth = 1 + z * 6; c.beginPath(); c.ellipse(x + Math.sin(t * 2) * 9 * (1 - z), y + Math.cos(t * 1.7) * 9 * (1 - z), 52 * z * q, 47 * z * q, t, 0, TAU); c.stroke(); } c.globalAlpha = 1; });
  }

  floor(c, g, t) {
    const coins = this.of(g, 'coins'), giant = this.of(g, 'giant'), flood = this.of(g, 'flood');
    if (coins) for (const o of coins.coins) { const w = Math.abs(Math.cos(o.a)), r = o.big ? 17 : 11; add(c, () => shine(c, '#ffd23c', o.x, o.y, r * 2.1, 0.4)); oval(c, o.x, o.y, r * Math.max(0.14, w), r, '#b8780c'); oval(c, o.x, o.y, r * 0.8 * Math.max(0.1, w), r * 0.8, '#ffe25c'); }
    if (giant && giant.at < 88) { const q = giant.at / 88; c.save(); c.translate(giant.x, giant.y); c.scale(0.5 + q * 0.7, 0.5 + q * 0.7); c.globalAlpha = 0.2 + q * 0.5; this.sole(c, '#000'); c.globalAlpha = 1; c.restore(); if (q > 0.78) { c.strokeStyle = '#ff3c3c'; c.lineWidth = 5; c.beginPath(); c.arc(giant.x, giant.y, 74, 0, TAU); c.stroke(); } }
    if (flood) for (const f of flood.fish) { const d = Math.sign(f.v), col = BLOCK[f.c]; oval(c, f.x, f.y, 19, 11, col); c.fillStyle = tint(col, -0.3); c.beginPath(); c.moveTo(f.x - d * 14, f.y); c.lineTo(f.x - d * 30, f.y - 11 + Math.sin(t * 14) * 4); c.lineTo(f.x - d * 30, f.y + 11 + Math.sin(t * 14) * 4); c.fill(); disc(c, f.x + d * 9, f.y - 3, 4, '#fff'); disc(c, f.x + d * 10, f.y - 3, 2, '#000'); }
  }
  sole(c, col) { c.fillStyle = col; c.beginPath(); c.ellipse(0, 22, 40, 52, 0, 0, TAU); c.fill(); for (const [x, y, r] of [[-34, -36, 15], [-14, -48, 13], [7, -50, 12], [26, -42, 11], [41, -28, 9]]) disc(c, x, y, r, col); }

  /** Returns true if it has drawn the ball itself. */
  ball(c, g, b, t) {
    if (!g.haps.length) return false;
    if (b.flat) { oval(c, b.x, b.y, 25 + Math.sin(t * 30), 25, '#7c8aa4'); oval(c, b.x - 4, b.y - 5, 15, 13, '#dfe8f5'); return true; }
    const n = this.of(g, 'grenade'), p = this.of(g, 'plasma');
    if (n && !b.inLane) {
      const q = 1 - n.fuse / n.full_, on = Math.sin(t * (8 + q * 46)) > 0, s = 1 + (on ? q * 0.18 : 0); add(c, () => shine(c, on ? '#ff3c2c' : '#9ac83c', b.x, b.y, 38 + q * 36, 0.8));
      c.save(); c.translate(b.x, b.y); c.rotate(b.x * 0.04 + b.y * 0.02); c.scale(s, s); oval(c, 0, 1, 12, 14, on && q > 0.5 ? '#ff4d2c' : '#4a6a24'); c.strokeStyle = '#22340f'; c.lineWidth = 1.8; for (const k of [-5, 1, 7]) { c.beginPath(); c.moveTo(-11, k); c.lineTo(11, k); c.stroke(); } for (const k of [-5, 0, 5]) { c.beginPath(); c.moveTo(k, -11); c.lineTo(k, 13); c.stroke(); } c.fillStyle = '#c8c8d0'; c.fillRect(-4, -19, 8, 7); limb(c, [[4, -17], [15, -14], [13, -2]], 3, '#c8c8d0'); c.restore();
      if (!n.breach) { c.strokeStyle = '#ffe23c'; c.lineWidth = 4; c.beginPath(); c.arc(b.x, b.y, 25, -PI / 2, -PI / 2 + TAU * (1 - q)); c.stroke(); } this.v.spark(b.x, b.y - 16, ['#ffe23c', '#fff'], 1, 130, 0.25); return true;
    }
    if (p && !b.inLane && !b.rail) {
      let tr = p.path.get(b.id); if (!tr) p.path.set(b.id, tr = []); tr.push([b.x, b.y]); while (tr.length > 34) tr.shift();
      add(c, () => { c.lineCap = c.lineJoin = 'round'; for (const [w, col, a] of [[26, '#1cffd0', 0.18], [12, '#5cffe0', 0.5], [4.5, '#ffffff', 1]]) { c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = a; c.beginPath(); tr.forEach(([x, y], i) => { if (i && Math.hypot(x - tr[i - 1][0], y - tr[i - 1][1]) > 130) c.moveTo(x, y); else c.lineTo(x, y); }); c.stroke(); } c.globalAlpha = 1; shine(c, '#5cffe0', b.x, b.y, 58, 1); shine(c, '#ffffff', b.x, b.y, 24, 1); }); return true;
    }
    return false;
  }

  // ======== above the balls ========
  over(c, g, t, dt) {
    const flood = this.of(g, 'flood'), cats = this.of(g, 'cats'), kraken = this.of(g, 'kraken'), freeze = this.of(g, 'freeze'), light = this.of(g, 'lightning');
    if (flood) {
      const path = () => { c.beginPath(); c.moveTo(6, 1000); for (let x = 6; x <= 596; x += 10) c.lineTo(x, flood.surface(x)); c.lineTo(596, 1000); };
      const lg = c.createLinearGradient(0, flood.level, 0, 1000); lg.addColorStop(0, 'rgba(60,190,255,0.42)'); lg.addColorStop(1, 'rgba(6,40,150,0.66)'); c.fillStyle = lg; path(); c.fill(); c.strokeStyle = '#d8f8ff'; c.lineWidth = 5; c.beginPath(); for (let x = 6; x <= 596; x += 10) c.lineTo(x, flood.surface(x)); c.stroke();
      c.strokeStyle = 'rgba(220,250,255,0.5)'; c.lineWidth = 1.5; for (let i = 0; i < 20; i++) { const y = 1000 - (t * (40 + i * 3) + i * 97) % 520; if (y > flood.level + 14) { c.beginPath(); c.arc(30 + (i * 83) % 550 + Math.sin(t * 2 + i) * 7, y, 2 + i % 5, 0, TAU); c.stroke(); } }
    }
    if (light) add(c, () => { for (const b of g.balls) if (!b.inLane && !b.held) { shine(c, '#8ad8ff', b.x, b.y, 46 + Math.random() * 16, 0.8); for (let i = 0; i < 2; i++) { const a = Math.random() * TAU; this.zigzag(c, b.x, b.y, b.x + Math.cos(a) * 34, b.y + Math.sin(a) * 34, 1.6, 0.8); } } });
    this.bolts = this.bolts.filter((b) => { b.t += dt; if (b.t > 0.26) return false; add(c, () => { this.zigzag(c, b.fx, b.fy, b.x, b.y, 7, 1 - b.t / 0.26); this.zigzag(c, b.fx, b.fy, b.x, b.y, 3, 1 - b.t / 0.26); }); return true; });
    if (cats?.paw) { const p = cats.paw, e = p.side < 0 ? 0 : 600, q = p.t < 24 ? p.t / 24 : Math.max(0, 1 - (p.t - 24) / 24), hx = e + (p.x - p.side * -26 - e) * q, hy = p.y + (p.t < 24 ? -30 * (1 - q) : 0); limb(c, [[e + p.side * 40, p.y + 60], [(e + hx) / 2, p.y + 40], [hx, hy]], 46, '#d87a24'); limb(c, [[e + p.side * 40, p.y + 60], [(e + hx) / 2, p.y + 40], [hx, hy]], 38, '#ff9a3c'); disc(c, hx, hy, 27, '#ffe8d0'); disc(c, hx, hy + 4, 10, '#ff8aa8'); for (const a of [-1.1, 0, 1.1]) disc(c, hx - p.side * Math.cos(a) * 17, hy + Math.sin(a) * 17 - 3, 5.5, '#ff8aa8'); }
    if (kraken) for (const a of kraken.arms) if (!a.gone) this.tentacle(c, a, t, g, kraken);
    if (freeze?.aim) {
      const { b, a } = freeze.aim; c.fillStyle = 'rgba(120,210,255,0.24)'; c.fillRect(0, 0, 640, 1000); c.save(); c.translate(b.x, b.y); c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.stroke(); for (let i = 0; i < 12; i++) { c.save(); c.rotate(i / 12 * TAU); c.fillStyle = '#fff'; c.fillRect(-1.5, -58, 3, i % 3 ? 7 : 13); c.restore(); }
      c.rotate(a); c.setLineDash([14, 11]); c.lineDashOffset = -t * 90; c.strokeStyle = '#ffe23c'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -24); c.lineTo(0, -430); c.stroke(); c.setLineDash([]); c.fillStyle = '#ffe23c'; c.beginPath(); c.moveTo(0, -112); c.lineTo(21, -76); c.lineTo(-21, -76); c.fill(); c.restore(); add(c, () => shine(c, '#a8f0ff', b.x, b.y, 80, 0.7)); c.save(); c.translate(300, 300); this.v.upright(c); write(c, 'FLIP TO FIRE', 0, 0, 40, '#a8f0ff'); c.restore();
    }
  }
  zigzag(c, x0, y0, x1, y1, w, a) { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.floor(d / 24)); for (const [k, col] of [[2.6, 'rgba(90,150,255,0.45)'], [1, '#ffffff']]) { c.strokeStyle = col; c.lineWidth = w * k; c.globalAlpha = a; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x0, y0); for (let i = 1; i < n; i++) { const q = i / n, j = (Math.random() - 0.5) * Math.min(38, d * 0.3); c.lineTo(x0 + (x1 - x0) * q - (y1 - y0) / d * j, y0 + (y1 - y0) * q + (x1 - x0) / d * j); } c.lineTo(x1, y1); c.stroke(); } c.globalAlpha = 1; }
  tentacle(c, a, t, g, h) {
    const up = Math.max(0, Math.min(1, (g.tick - a.born) / 40)); if (!up) return; const bx = a.bx + a.w * 34, by = a.by + 120, n = 16, hurt = g.tick - (a.hurt ?? -99) < 10, held = h.held?.a === a; disc(c, bx, by, 32 * up, '#0c0418');
    for (const pass of [0, 1, 2]) for (let i = 0; i <= n; i++) { const q = i / n, x = bx + (a.x - bx) * q + Math.sin(q * 5 + t * 3 + a.i) * 24 * Math.sin(q * PI), y = by + (a.y - by) * q, r = 27 - q * 13; if (pass === 0) disc(c, x + 7, y + 9, r, 'rgba(0,0,0,0.25)'); else if (pass === 1) disc(c, x, y, r, hurt ? '#fff' : tint('#a83cd8', -0.25 + q * 0.35)); else if (i % 2) { disc(c, x + a.w * -r * 0.4, y, r * 0.34, '#ffb0e8'); disc(c, x + a.w * -r * 0.4, y, r * 0.15, '#7a1c8a'); } }
    if (held) { c.strokeStyle = '#c85cf0'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.arc(a.x, a.y - 20, 17, 0.5, 5.4); c.stroke(); }
  }

  /** Last of all: the dimension you are in, a hole in the wall, the table being rebuilt, and titles. */
  after(c, g, t, dt) {
    const d = this.of(g, 'dimension'), breach = this.of(g, 'grenade')?.breach, v = this.v, W = v.el.width, H = v.el.height;
    if (d) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); this[`d_${d.kind}`](c, W, H, t, d); c.restore(); }
    if (breach) {
      const { x, y, side } = breach; c.fillStyle = '#000'; c.save(); c.translate(x, y); c.beginPath(); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, r = (i % 2 ? 122 : 74) * Math.min(1, breach.t / 9); c.lineTo(Math.cos(a) * r * 0.62, Math.sin(a) * r); } c.closePath(); c.fill(); c.strokeStyle = '#ff9a3c'; c.lineWidth = 5; c.stroke(); c.clip(); for (let i = 0; i < 34; i++) { c.fillStyle = '#fff'; c.fillRect((i * 37) % 160 - 80, (i * 61) % 240 - 120, 2.5, 2.5); } c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; for (let i = 0; i < 16; i++) { const q = 1 - (t * 2 + i / 16) % 1, a = (i / 16 - 0.5) * 2.6; c.beginPath(); c.moveTo(x - side * Math.cos(a) * 480 * q, y + Math.sin(a) * 480 * q); c.lineTo(x - side * Math.cos(a) * 480 * Math.max(0, q - 0.12), y + Math.sin(a) * 480 * Math.max(0, q - 0.12)); c.stroke(); } this.ball(c, g, breach.b, t); v.quake(1);
    }
    const m = this.morph;
    if (m) { // the old table falls away in tiles, corner to corner
      m.t += dt; const C = 8, R = 12, w = 640 / C, h = 1000 / R, sw = m.old.width / C, sh = m.old.height / R; let any = false;
      for (let r = 0; r < R; r++) for (let k = 0; k < C; k++) { const q = Math.max(0, Math.min(1, (m.t - (k + r) * 0.065) / 0.5)); if (q >= 1) continue; any = true; const s = Math.cos(q * PI / 2); c.save(); c.translate((k + 0.5) * w, (r + 0.5) * h + q * q * 90); c.rotate(q * (k % 2 ? 1.3 : -1.3)); c.scale(s, s); c.drawImage(m.old, k * sw, r * sh, sw, sh, -w / 2 - 0.4, -h / 2 - 0.4, w + 0.8, h + 0.8); if (q > 0) { c.fillStyle = `rgba(255,255,255,${0.5 * Math.sin(q * PI)})`; c.fillRect(-w / 2, -h / 2, w, h); } c.restore(); }
      if (!any) { m.old.width = m.old.height = 0; this.morph = null; }
    }
    this.title(c, dt);
  }
  title(c, dt) {
    const b = this.banner; if (!b) return; b.t += dt; const len = b.big ? 1.5 : 1; if (b.t > len) { this.banner = null; return; } if (b.t < 0) return;
    const inn = Math.min(1, b.t / 0.16), out = Math.min(1, (len - b.t) / 0.25), size = Math.min(b.big ? 78 : 50, 860 / b.text.length), s = (2.4 - 1.4 * inn) * (0.6 + 0.4 * out);
    c.save(); c.globalAlpha = Math.min(inn, out); c.translate(310, b.big ? 380 : 330); this.v.upright(c);
    if (b.big) { c.fillStyle = 'rgba(6,0,24,0.72)'; c.beginPath(); c.moveTo(-340, -62); c.lineTo(340, -78); c.lineTo(340, 62); c.lineTo(-340, 78); c.fill(); c.strokeStyle = b.c; c.lineWidth = 5; c.beginPath(); c.moveTo(-340, -62); c.lineTo(340, -78); c.moveTo(-340, 78); c.lineTo(340, 62); c.stroke(); }
    c.scale(s, s); c.rotate(-0.024); write(c, b.text, 0, size * 0.2, size, b.c); if (b.hint) write(c, b.hint, 0, size * 0.2 + 34, Math.min(23, 780 / b.hint.length), '#fff'); c.restore();
  }

  // ---- other dimensions: the finished picture, changed ----
  d_retro(c, W, H, t) { const s = this.tiny, x = s.getContext('2d'); x.drawImage(this.v.el, 0, 0, s.width, s.height); c.imageSmoothingEnabled = false; c.drawImage(s, 0, 0, W, H); c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#a8f04a'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#0f3810'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(15,56,15,0.24)'; const p = H / 175; for (let y = 0; y < H; y += p) c.fillRect(0, y, W, p * 0.18); }
  d_negative(c, W, H) { c.globalCompositeOperation = 'difference'; c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); }
  d_noir(c, W, H, t) { c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply'; c.fillStyle = Math.random() < 0.1 ? '#d8c8a8' : '#f0e0c0'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; const g = c.createRadialGradient(W / 2, H / 2, W * 0.4, W / 2, H / 2, H * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.9)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,250,230,0.5)'; for (let i = 0; i < 3; i++) c.fillRect((Math.floor(t * 5) * 97 + i * 211) % W, 0, 1.5, H); for (let i = 0; i < 9; i++) c.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 4, 2 + Math.random() * 4); }
  d_hyper(c, W, H, t) { c.globalCompositeOperation = 'hue'; c.fillStyle = rainbow(t * 0.25); c.globalAlpha = 0.75; c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const a = i * 2.4, q = (t * 0.9 + i * 0.137) % 1, r = q * q * H * 0.7; c.strokeStyle = rainbow(i / 46 + t * 0.2); c.globalAlpha = q; c.lineWidth = 1 + q * 5; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r, H * 0.45 + Math.sin(a) * r); c.lineTo(W / 2 + Math.cos(a) * r * 1.16, H * 0.45 + Math.sin(a) * r * 1.16); c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
}

// ---- the solid things, called by View like any other actor ----
export const ACTORS = {
  a_train(c, a, t, age, hurt) {
    if (a.x < -30 || a.x > 630) return;
    c.save(); c.translate(a.x, a.y); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(-18, -8, 46, 30); c.rotate(a.dir); if (hurt) c.scale(1.12, 1.12);
    if (!a.i) { c.fillStyle = '#c81c2c'; c.fillRect(-23, -16, 42, 32); c.fillStyle = '#2c2f3a'; c.fillRect(-23, -18, 17, 36); disc(c, 20, 0, 13, '#3c4050'); disc(c, 8, 0, 8, '#ffd23c'); add(c, () => shine(c, '#fff3a0', 40, 0, 42, 0.8)); if (Math.random() < 0.5) this.puff(a.x, a.y - 8, 24, '#c8c8d8', 0.9, 2.2); }
    else { const col = ['#ffb03c', '#5ce1ff', '#5cff7a', '#ff5cc8', '#c86aff'][a.i - 1]; c.fillStyle = '#2c2f3a'; c.fillRect(-28, -3, 56, 6); c.fillStyle = tint(col, -0.3); c.fillRect(-20, -16, 40, 32); c.fillStyle = col; c.fillRect(-17, -13, 34, 26); c.fillStyle = '#ffe23c'; for (const [x, y] of [[-8, -4], [2, 3], [9, -5], [-3, 7], [-11, 5]]) disc(c, x, y, 5, y > 2 ? '#ffd23c' : '#fff0a0'); }
    c.restore();
  },
  a_duck(c, a, t, age, hurt) { c.save(); c.translate(a.x, a.y); c.rotate(a.tilt ?? 0); if (hurt) c.scale(1.2, 0.85); c.scale(a.x > 300 ? -1.15 : 1.15, 1.15); oval(c, 0, 7, 26, 15, '#ffd21c'); c.fillStyle = '#ffd21c'; c.beginPath(); c.moveTo(-22, 4); c.lineTo(-34, -9); c.lineTo(-12, -2); c.fill(); disc(c, 13, -11, 14, '#ffe23c'); oval(c, -3, 6, 12, 7, '#f0b80c', -0.2); c.fillStyle = '#ff7a1c'; c.beginPath(); c.moveTo(24, -14); c.lineTo(39, -8); c.lineTo(24, -5); c.fill(); disc(c, 17, -15, 3.4, '#14101c'); disc(c, 18, -16, 1.2, '#fff'); c.restore(); },
  a_foot(c, a, t, age, hurt) {
    const drop = Math.max(0, 1 - age * 9); c.save(); c.translate(a.x, a.y - drop * 600); if (hurt) c.rotate(Math.sin(t * 60) * 0.12); c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(12, 34, 52, 56, 0, 0, TAU); c.fill();
    c.fillStyle = '#e8a07a'; c.beginPath(); c.ellipse(0, 20, 43, 50, 0, 0, TAU); c.fill(); c.fillStyle = '#4a6ac8'; c.beginPath(); c.moveTo(-40, 30); c.lineTo(-58, 130); c.lineTo(58, 130); c.lineTo(40, 30); c.quadraticCurveTo(0, 14, -40, 30); c.fill(); c.fillStyle = '#ffd23c'; c.fillRect(-46, 52, 92, 8);
    const wig = hurt ? Math.sin(t * 50) * 6 : Math.sin(t * 3) * 1.5; for (const [x, y, r] of [[-33, -30, 16], [-12, -42, 14], [9, -44, 13], [27, -36, 12], [41, -22, 10]]) { disc(c, x, y + wig * (x % 2 ? 1 : -1), r, '#f0b08a'); oval(c, x, y - r * 0.35 + wig * (x % 2 ? 1 : -1), r * 0.55, r * 0.42, '#ffe0d0'); } c.restore();
  },
  a_rival(c, a, t, age, hurt, g) { const stun = a.hap.stun > 0; add(c, () => shine(c, '#ff2c4a', a.x, a.y, 44, 0.8)); const lg = c.createRadialGradient(a.x - 5, a.y - 6, 1, a.x, a.y, 15); lg.addColorStop(0, '#fff'); lg.addColorStop(0.35, '#ff5c6a'); lg.addColorStop(1, '#5a0614'); disc(c, a.x, a.y, 15, lg); for (const d of [-5, 5]) { if (stun) write(c, '\u00d7', a.x + d, a.y + 4, 13, '#fff'); else { limb(c, [[a.x + d - 4, a.y - 5 - Math.sign(d) * 2], [a.x + d + 4, a.y - 5 + Math.sign(d) * 2]], 3, '#1c0408'); disc(c, a.x + d, a.y + 1, 3, '#ffe23c'); } } if (stun) for (let i = 0; i < 3; i++) { c.fillStyle = '#ffe23c'; star(c, a.x + Math.cos(t * 7 + i * 2.1) * 22, a.y - 18 + Math.sin(t * 7 + i * 2.1) * 6, 5); c.fill(); } },
};
