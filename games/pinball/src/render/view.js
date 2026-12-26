// Draws the table every frame: lamps, balls, everything alive, and the fireworks.
import * as T from '../table.js';
import { BLOCKS, POWERS, WORLDS, MISSIONS, BALLS, short } from '../data.js';
import { Happenings, ACTORS } from './happen.js';
import { paint, arrow, APRON_Y, MISSION_LAMPS, WORLD_LAMPS, BONUS_LAMPS, KICK_LAMPS } from './table.js';
import { drawCreature } from './creatures.js';
import { HOLE_REACH } from '../game.js';
import { TAU, canvas, tint, fade, star, shine, glow, rainbow, seeded } from './util.js';

const PI = Math.PI;
const FONT = '"Arial Black", "Avenir Next", system-ui, sans-serif';

/** A 40-unit block's picture: 8 x 8 chunky pixels with the ore showing. */
function blockSprite(kind, k) {
  const S = 40, P = S / 8, cv = canvas(S * k, S * k), c = cv.getContext('2d'), rng = seeded(kind.length * 97 + kind.charCodeAt(0));
  c.scale(k, k);
  const px = (x, y, col) => { c.fillStyle = col; c.fillRect(x * P, y * P, P + 0.3, P + 0.3); };
  const base = { coal: '#85888c', iron: '#85888c', gold: '#85888c', ruby: '#85888c', gem: '#85888c' }[kind] ?? BLOCKS[kind].c;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) px(x, y, tint(base, (rng() - 0.55) * 0.3));
  if (kind === 'grass') for (let x = 0; x < 8; x++) { px(x, 7, tint('#6cc04a', (rng() - 0.5) * 0.3)); px(x, 6, tint('#6cc04a', (rng() - 0.5) * 0.3)); if (rng() < 0.5) px(x, 5, '#58a83c'); }
  if (kind === 'wood') for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (x % 4 === 3 || (y + (x >> 2) * 3) % 8 === 0) px(x, y, '#7a5228');
  const ore = { coal: '#24262a', iron: '#f0c8a8', gold: '#ffd93c', ruby: '#ff2c50', gem: '#5cfff2' }[kind];
  if (ore) for (const [x, y] of [[1, 1], [2, 1], [1, 2], [5, 2], [6, 2], [6, 3], [3, 4], [4, 4], [4, 5], [1, 5], [1, 6], [6, 6], [5, 6]]) px(x, y, tint(ore, (rng() - 0.3) * 0.5));
  if (kind === 'tnt') { for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) px(x, y, y > 2 && y < 5 ? '#f4f0e4' : x % 2 ? '#d8362a' : '#b8241c'); c.fillStyle = '#1c1c1c'; c.font = '900 13px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('TNT', 20, 24.5); }
  if (kind === 'chest') { for (let x = 0; x < 8; x++) { px(x, 3, '#5c3c14'); px(x, 0, '#8a5a1c'); px(x, 7, '#8a5a1c'); } px(3, 3, '#f4f4e0'); px(4, 3, '#f4f4e0'); px(3, 4, '#d8d8c0'); px(4, 4, '#d8d8c0'); }
  if (kind === 'core') { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const d = Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)); px(x, y, d > 3 ? '#1c1030' : d > 2 ? '#4a1c8a' : d > 1 ? '#b45cff' : '#fff'); } }
  c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(0, 0, S, 2.5); c.fillRect(0, 0, 2.5, S);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, S - 2.5, S, 2.5); c.fillRect(S - 2.5, 0, 2.5, S);
  return cv;
}

function ballSprite(skin, k) {
  const R = 11, S = R * 2 + 4, cv = canvas(S * k, S * k), c = cv.getContext('2d');
  c.scale(k, k); c.translate(S / 2, S / 2);
  const disc = () => { c.beginPath(); c.arc(0, 0, R, 0, TAU); };
  const col = skin.c === 'rainbow' ? '#ff5cc8' : skin.c;
  let g = c.createRadialGradient(-3.5, -4.5, 0.5, 0, 0, R);
  if (skin.id === 'chrome') { g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#dfe8f5'); g.addColorStop(0.62, '#7c8aa4'); g.addColorStop(0.8, '#3a4258'); g.addColorStop(0.92, '#a8b8d8'); g.addColorStop(1, '#5a6680'); } else { g.addColorStop(0, '#fff'); g.addColorStop(0.35, tint(col, 0.35)); g.addColorStop(0.75, col); g.addColorStop(1, tint(col, -0.55)); }
  c.fillStyle = g; disc(); c.fill();
  c.save(); disc(); c.clip();
  if (skin.id === 'rainbow') for (let i = 0; i < 6; i++) { c.globalAlpha = 0.6; c.fillStyle = rainbow(i / 6); c.fillRect(-R, -R + i * R / 3, R * 2, R / 3 + 0.2); }
  if (skin.id === 'disco') for (let y = -R; y < R; y += 4) for (let x = -R; x < R; x += 4) { c.fillStyle = `hsl(${(x * 13 + y * 29 + 720) % 360} 60% ${45 + ((x * y) & 31)}%)`; c.fillRect(x + 0.4, y + 0.4, 3.2, 3.2); }
  if (skin.id === 'lava') { c.strokeStyle = '#ffe23c'; c.lineWidth = 1.6; for (const a of [0, 1.3, 2.7, 4.1]) { c.beginPath(); c.moveTo(0, 1); c.quadraticCurveTo(Math.cos(a) * 5, Math.sin(a + 0.6) * 6, Math.cos(a) * 11, Math.sin(a) * 11); c.stroke(); } }
  if (skin.id === 'ice' || skin.id === 'diamond') { c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.1; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * PI / 3; c.moveTo(0, 0); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); c.lineTo(Math.cos(a + PI / 6) * 6, Math.sin(a + PI / 6) * 6); } c.stroke(); }
  if (skin.id === 'block') for (let y = -12; y < 12; y += 4) for (let x = -12; x < 12; x += 4) { c.fillStyle = y < -2 ? tint('#6cc04a', ((x * 7 + y * 3) & 7) / 20 - 0.1) : tint('#8a5c38', ((x * 5 + y * 11) & 7) / 20 - 0.15); c.fillRect(x, y, 4, 4); }
  if (skin.id === 'alien') { c.fillStyle = '#10240c'; c.beginPath(); c.ellipse(-4, 0, 2.6, 4.4, -0.4, 0, TAU); c.ellipse(4, 0, 2.6, 4.4, 0.4, 0, TAU); c.fill(); }
  if (skin.id === 'orb') { c.fillStyle = '#4a2c8a'; c.fillRect(-R, 1, R * 2, R); c.fillStyle = '#ffe23c'; star(c, 0, 0, 6); c.fill(); }
  c.restore();
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(-3.6, -4.8, 2.9, 1.8, -0.6, 0, TAU); c.fill();
  return cv;
}

export const ballPicture = (skin) => ballSprite(skin, 4);

export class View {
  constructor(el) {
    this.el = el; this.ctx = el.getContext('2d', { alpha: false });
    this.layers = {}; this.sprites = {}; this.k = 0;
    this.bits = []; this.rings = []; this.puffs = []; this.pops = [];
    this.t = 0; this.shake = 0; this.flash = null; this.kick = [0, 0, 0, 0, 0]; this.slingHit = [0, 0]; this.doorY = [0, 0, 0];
    this.trails = new Map(); this.dim = 0; this.calm = false; this.light = 1; this.lastFlash = -9;
    this.uses = 0; this.hap = new Happenings(this);
    this.skin = BALLS[0]; this.plunge = 0; this.confetti = 0;
  }

  /** k: device pixels per table unit. */
  resize(k) {
    if (k === this.k) return;
    this.k = k; this.layers = {}; this.sprites = {};
    this.el.width = Math.round(T.W * k); this.el.height = Math.round(T.H * k);
  }
  /** The painted parts of a world. Only a few are kept: an iPad has little memory for pictures. */
  layer(world) {
    const L = this.layers[world] ??= paint(world, this.k);
    L.used = ++this.uses;
    const all = Object.entries(this.layers);
    if (all.length > 4) { const [old, o] = all.sort((a, b) => a[1].used - b[1].used)[0]; for (const cv of [o.floor, o.top, o.apron]) if (cv) cv.width = cv.height = 0; delete this.layers[old]; }
    return L;
  }
  sprite(key, make) { return this.sprites[key] ??= make(); }

  // ---- fireworks ----
  spark(x, y, color, n, speed = 260, life = 0.5, o = {}) {
    n = Math.ceil(n * this.light);
    for (let i = 0; i < n && this.bits.length < 420; i++) { const a = Math.random() * TAU, v = speed * (0.25 + Math.random() * 0.75); this.bits.push({ x, y, vx: Math.cos(a) * v + (o.vx ?? 0), vy: Math.sin(a) * v + (o.vy ?? 0), life: life * (0.6 + Math.random() * 0.6), t: 0, color: Array.isArray(color) ? color[i % color.length] : color, w: o.w ?? 2.4, g: o.g ?? 260, sq: o.sq, a: Math.random() * 6, va: Math.random() * 14 - 7 }); }
  }
  ring(x, y, r, color, life = 0.45, w = 5) { if (this.rings.length < 26) this.rings.push({ x, y, r, color, life, t: 0, w }); }
  puff(x, y, r, color, life = 0.4, grow = 1.6) { if (this.puffs.length < 90) this.puffs.push({ x, y, r, color, life, t: 0, grow, vx: 0, vy: 0 }); }
  boom(x, y, size, color) {
    this.puff(x, y, 70 * size, '#fff6d8', 0.16, 1.2);
    this.puff(x, y, 62 * size, color, 0.42, 1.7);
    for (let i = 0; i < 7 * this.light; i++) { const a = Math.random() * TAU, d = 26 * size * Math.random(); this.puff(x + Math.cos(a) * d, y + Math.sin(a) * d, (20 + Math.random() * 24) * size, i % 2 ? '#ff7a1c' : '#ffd23c', 0.3 + Math.random() * 0.4, 1.9); }
    this.ring(x, y, 72 * size, '#ffffff', 0.35, 6); this.ring(x, y, 105 * size, color, 0.55, 4);
    this.spark(x, y, ['#fff', '#ffe23c', color], 16 * size, 420 * Math.sqrt(size), 0.65);
    this.quake(5 * size);
  }
  quake(n) { this.shake = Math.min(this.calm ? 4 : 20, this.shake + n); }
  /** A whole-screen flash: never more than two a second, and gentle in calm mode. */
  blink(color, a = 0.5) { if (this.t - this.lastFlash < 0.5) return; this.lastFlash = this.t; this.flash = { color, a: this.calm ? a * 0.25 : a, t: 0 }; }
  pop(x, y, text, color, size) {
    const near = this.pops.find((p) => p.t < 0.4 && Math.abs(p.x - x) < 24 && Math.abs(p.y - y) < 24);
    if (near && size <= near.size) return;
    if (this.pops.length > 13) this.pops.shift();
    this.pops.push({ x: Math.max(60, Math.min(545, x)), y: Math.max(40, y), text, color, size, t: 0 });
  }

  consume(events, g) {
    this.hap.consume(events, g);
    for (const e of events) {
      const { x, y } = e;
      switch (e.t) {
        case 'score': this.pop(x, y - 14, short(e.n), e.big ? '#ffe23c' : '#fff', e.big ? 30 : 15); break;
        case 'bumper': if (e.kind === 'bumper') this.kick[e.i] = 1; else this.kick[3 + e.i % 2] = 1; this.kickAt = { i: e.i, kind: e.kind, t: this.t }; this.ring(x, y, 62, e.kind === 'tree' ? '#9be06a' : ['#ff3c8a', '#3ce6ff', '#ffe23c'][e.i % 3], 0.3, 6); this.spark(x + e.nx * 30, y + e.ny * 30, e.kind === 'tree' ? ['#7ad14a', '#b8f07a'] : ['#fff', '#ffe23c', '#ff5cc8'], 9, 330, 0.4); this.quake(1.6); break;
        case 'sling': this.slingHit[e.side] = 1; this.spark(x, y, ['#fff', '#ff5cc8'], 6, 240, 0.3); break;
        case 'wall': if (e.speed > 420) this.spark(x, y, '#bfe9ff', 3, 130, 0.25); break;
        case 'thwack': if (e.speed > 900) this.spark(x, y, '#fff', 5, 220, 0.25); break;
        case 'target': case 'door': this.spark(x, y, ['#fff', '#c86aff', '#5cff9a'], 12, 260, 0.45); this.ring(x, y, 40, '#fff', 0.25, 4); this.quake(2); break;
        case 'bank': this.blink('#5cff9a', 0.18); break;
        case 'doorOpen': for (const d of g.tb.DOOR) this.spark(d, g.tb.DOOR_Y, '#c86aff', 8, 200, 0.5); this.ring(g.tb.PORTAL.x, g.tb.PORTAL.y, 90, '#c86aff', 0.6, 6); break;
        case 'portal': this.ring(x, y, 120, '#c86aff', 0.5, 8); this.puff(x, y, 80, '#c86aff', 0.5); this.spark(x, y, ['#c86aff', '#fff', '#5ce1ff'], 26, 300, 0.7); this.quake(3); break;
        case 'eject': this.ring(x, y, 60, '#5ce1ff', 0.35, 5); this.spark(x, y, ['#5ce1ff', '#fff'], 14, 300, 0.4); this.quake(3); break;
        case 'shot': this.spark(x, y, ['#ffe23c', '#fff'], 14, 280, 0.5); break;
        case 'boom': this.boom(x, y, e.size, e.color); break;
        case 'bigbang': this.blink('#ffffff', 0.85); for (let i = 0; i < 4; i++) this.ring(x, y, 220 + i * 150, ['#fff', '#ffe23c', '#ff5cc8', '#5ce1ff'][i], 0.7 + i * 0.18, 12); this.boom(x, y, 3.2, '#ff9a3c'); this.spark(x, y, ['#fff', '#ffe23c', '#ff5cc8', '#5ce1ff'], 110, 780, 1.3); this.quake(20); break;
        case 'jackpot': this.blink('#ffe23c', 0.35); this.boom(x, y, 1.7, '#ffe23c'); this.spark(x, y, ['#ffe23c', '#ff5cc8', '#fff'], 40, 560, 0.9); break;
        case 'super': this.blink('#ffffff', 0.7); this.boom(300, 440, 3, '#ffe23c'); this.confetti = 1.6; break;
        case 'skill': case 'nova': case 'missionWon': case 'gaspSaved': this.blink('#ffe23c', 0.3); this.boom(x ?? 300, y ?? 160, 1.8, '#5ce1ff'); this.confetti = 0.8; break;
        case 'multiball': case 'wizard': case 'storm': this.blink('#ffffff', 0.8); this.boom(300, 450, 3, '#ff5cc8'); this.quake(16); break;
        case 'split': this.blink('#5ce1ff', 0.15); this.quake(3); break;
        case 'extra': case 'trophy': this.confetti = Math.max(this.confetti, 1.2); break;
        case 'kickback': this.spark(x, y, ['#5cff9a', '#fff'], 20, 420, 0.5, { vy: -200 }); this.ring(x, y, 50, '#5cff9a', 0.3); break;
        case 'break': this.spark(x, y, [e.color, tint(e.color, 0.3), tint(e.color, -0.3)], 9, 230, 0.6, { sq: true, w: 7, g: 700 }); this.quake(1.4); break;
        case 'crack': this.spark(x, y, '#c8c8c8', 4, 150, 0.35, { sq: true, w: 4, g: 600 }); break;
        case 'poof': case 'zap': case 'appear': this.puff(x, y, 34, e.legendary ? '#ffe23c' : '#ffffff', 0.35); if (e.legendary) this.boom(x, y, 1.6, '#ffe23c'); break;
        case 'laser': this.puff(x, y, 26, '#ff3c6a', 0.15); break;
        case 'bonk': this.spark(x, y, ['#fff', '#ffe23c'], 10, 260, 0.4); this.ring(x, y, 46, '#fff', 0.25, 5); this.quake(2); break;
        case 'orb': this.ring(x, y, 60, '#ff5cc8', 0.4, 6); this.puff(x, y, 60, '#ffffff', 0.35); break;
        case 'caught': this.confetti = e.isNew ? 0.9 : 0.4; this.spark(x, y, ['#ffe23c', '#ff5cc8', '#5ce1ff', '#fff'], 40, 380, 0.9); this.ring(x, y, 90, '#ffe23c', 0.5, 6); break;
        case 'clang': this.spark(x, y, ['#5ce1ff', '#fff'], 12, 300, 0.35); this.ring(300, 215, 125, '#5ce1ff', 0.3, 4); break;
        case 'bossHit': this.boom(x, y, 0.9, '#ff4d6d'); this.blink('#ff4d6d', 0.22); this.quake(7); break;
        case 'bossDead': this.blink('#ffffff', 0.7); this.quake(20); break;
        case 'power': this.boom(x, y, 1.1, POWERS[e.kind].c); this.blink(POWERS[e.kind].c, 0.2); break;
        case 'presents': for (let i = 0; i < 26; i++) this.spark(x, y, ['#ff3c4a', '#3cc85a', '#ffe23c', '#fff'][i % 4], 1, 330, 1.8, { sq: true, w: 12, g: 420, vy: -160 }); break;
        case 'swirl': case 'sling-shot': this.ring(x, y, 80, '#b48cff', 0.5, 5); if (e.t !== 'swirl') this.spark(x, y, ['#b48cff', '#fff'], 24, 420, 0.6, { vy: -200 }); break;
        case 'nudge': this.push = e.dir * 12; break;
        case 'tilt': this.quake(14); this.blink('#ff2c2c', 0.4); break;
        case 'world': case 'home': this.swap = 1; this.trails.clear(); break;
      }
    }
  }

  // ---- a frame ----
  draw(g, dt, o = {}) {
    const c = this.ctx, k = this.k, S = Math.min(1, dt * 60);
    if (!k) return;
    this.t += dt; this.view = o.view ?? null;
    const key = g.world === 'space' ? g.tb.id : g.world, world = g.world, L = this.layer(key), t = this.t;
    if (this.hap.whole(c, g, dt)) return; // somewhere else entirely
    c.setTransform(1, 0, 0, 1, 0, 0);
    this.shake *= Math.pow(0.001, dt); if (this.shake < 0.15) this.shake = 0;
    this.push = (this.push ?? 0) * Math.pow(0.0005, dt);
    const sx = (Math.random() - 0.5) * this.shake + this.push, sy = (Math.random() - 0.5) * this.shake;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#000'; c.fillRect(0, 0, this.el.width, this.el.height);
    c.setTransform(k, 0, 0, k, sx * k, sy * k);
    c.drawImage(L.floor, 0, 0, T.W, T.H);

    const want = g.video || g.gasp || g.w?.intro ? 0.55 : g.phase === 'bonus' ? 0.45 : (g.wizardLit || g.p.lit.boss) && !g.demo && g.world === 'space' && !g.mission ? 0.2 : 0;
    this.dim += (want - this.dim) * 0.08 * S;
    if (g.power.antigrav) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const y = 1000 - ((t * 160 + i * 230) % 1150); shine(c, '#5c4cff', 300, y, 380, 0.22); } c.globalCompositeOperation = 'source-over'; }

    this.hap.under(c, g, t);
    if (world === 'space') this.lamps(c, g, t);
    if (g.saver > 0 && !g.w) { c.globalCompositeOperation = 'lighter'; shine(c, '#5cc8ff', 300, 962, 120, 0.5 + 0.35 * Math.sin(t * 9)); c.globalCompositeOperation = 'source-over'; }
    this.actors(c, g, t, false);
    this.fixtures(c, g, t, S);
    this.hap.floor(c, g, t);
    // balls on the floor, then what is above them
    for (const b of g.balls) if (!b.rail && !b.hidden && !this.hap.ball(c, g, b, t)) this.ball(c, g, b, t);
    for (const f of g.flips) this.flipper(c, f, g, f.side > 0 ? 0 : 1);
    this.actors(c, g, t, true);
    this.beams(c, g);
    if (L.top) c.drawImage(L.top, 0, 0, T.W, T.H);
    for (const b of g.balls) if (b.rail) this.ball(c, g, b, t);
    c.drawImage(L.apron, 0, APRON_Y, T.W, T.H - APRON_Y);
    if (g.balls.length === 0 || this.trails.size > g.balls.length + 20) for (const id of this.trails.keys()) if (!g.balls.some((b) => b.id === id)) this.trails.delete(id);
    this.hap.over(c, g, t, dt);
    if (this.dim > 0.01) { c.fillStyle = `rgba(4,0,16,${this.dim})`; c.fillRect(-20, -20, T.W + 40, T.H + 40); }
    this.effects(c, dt, S);
    if (o.snow) this.snow(c, t);
    this.hap.after(c, g, t, dt);
    if (g.gasp) this.gasp(c, g, t);
    if (g.video) this.meteor(c, g.video, t);
    if (this.swap > 0) { this.swap -= dt * 1.5; c.fillStyle = `rgba(255,255,255,${Math.max(0, this.swap) * (this.calm ? 0.4 : 0.95)})`; c.fillRect(-20, -20, T.W + 40, T.H + 40); }
    if (this.flash) { const f = this.flash; f.t += dt; const a = f.a * (1 - f.t / 0.35); if (a <= 0) this.flash = null; else { c.fillStyle = f.color; c.globalAlpha = a; c.fillRect(-20, -20, T.W + 40, T.H + 40); c.globalAlpha = 1; } }
  }

  lamps(c, g, t) {
    const p = g.p, lit = g.lamps(), blink = Math.sin(t * 9) > -0.2, demo = g.demo;
    c.globalCompositeOperation = 'lighter';
    // light shows: a chase when idle or celebrating
    const party = demo || g.wizard || g.storm || g.multi;
    for (const name in g.tb.SHOTS) {
      const s = g.tb.SHOTS[name], col = lit[name] ?? (party && Math.floor(t * 6 + s.x / 90) % 5 === 0 ? rainbow(t * 0.2 + s.x / 600) : null);
      if (!col || (lit[name] && !blink)) continue;
      shine(c, col, s.x, s.y + 24, 46, 0.9); c.fillStyle = fade(col[0] === '#' ? col : '#ffffff', 0.95); arrow(c, s.x, s.y + 24); c.fill();
      for (let i = 0; i < 3; i++) { const q = (t * 1.6 + i / 3) % 1; shine(c, col, s.x, s.y + 20 + (1 - q) * 70, 14, q * 0.55); }
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const lamp = (x, y, r, col, on, label, size = 14) => {
      if (on) { shine(c, col, x, y, r * 2.2, 0.85); c.fillStyle = col; c.globalAlpha = 0.85; c.beginPath(); c.arc(x, y, r - 1, 0, TAU); c.fill(); c.globalAlpha = 1; }
      if (label) { c.globalCompositeOperation = 'source-over'; c.fillStyle = on ? '#1a0630' : 'rgba(255,255,255,0.5)'; c.font = `900 ${size}px ${FONT}`; c.fillText(label, x, y + 1); c.globalCompositeOperation = 'lighter'; }
    };
    T.NOVA.forEach((n, i) => {
      const target = g.skill && g.skill.lane === i && g.balls.some((b) => b.inLane || b.fresh);
      lamp(n.x, n.y, 17, target ? '#5cff9a' : '#ffd23c', p.nova[i] || (target && blink), 'NOVA'[i], 17);
    });
    const screen = g.haps.some((h) => ['cats', 'muncher', 'pong', 'blocks', 'kraken'].includes(h.id)); // something is covering the middle lamps
    if (!screen) MISSIONS.forEach((m, i) => { const at = MISSION_LAMPS[i], cur = g.mission?.id === m.id; lamp(at.x, at.y, 14, m.color, cur ? blink : p.played > i || (demo && Math.floor(t * 5) % 5 === i), String(i + 1), 13); });
    if (!screen) for (const w in WORLD_LAMPS) {
      const at = WORLD_LAMPS[w], need = g.need(w), n = p.lit[w] ? need : p.count[w];
      if (p.lit[w] && blink) shine(c, WORLDS[w].color, at.x, at.y, 58, 0.9);
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = WORLDS[w].color; c.lineWidth = 5; c.beginPath(); c.arc(at.x, at.y, 21, -PI / 2, -PI / 2 + TAU * Math.min(1, n / need) + 0.001); c.stroke();
      this.worldIcon(c, w, at.x, at.y, t, p.lit[w] || p.visits[w] > 0);
      c.globalCompositeOperation = 'lighter';
    }
    for (const l of BONUS_LAMPS) lamp(l.x, l.y + g.tb.dy, 11, '#ff8a3c', p.bonusX >= l.n, `${l.n}X`, 9);
    KICK_LAMPS.forEach((l, i) => lamp(l.x, l.y, 13, '#5cff9a', p.kick[i], '\u2191', 15));
    c.globalCompositeOperation = 'source-over'; c.textBaseline = 'alphabetic';
  }

  worldIcon(c, w, x, y, t, on) {
    c.save(); c.translate(x, y); if (!on) c.globalAlpha = 0.65;
    if (w === 'blocks') { c.drawImage(this.sprite('b:gem', () => blockSprite('gem', this.k)), -11, -11, 22, 22); }
    if (w === 'safari') { c.fillStyle = '#ffd23c'; c.beginPath(); c.arc(0, 4, 7, 0, TAU); for (const [a, b] of [[-8, -4], [-3, -9], [4, -9], [9, -3]]) { c.moveTo(a + 3, b); c.arc(a, b, 3.4, 0, TAU); } c.fill(); }
    if (w === 'boss') { c.fillStyle = '#ff4d6d'; c.beginPath(); c.ellipse(0, 3, 14, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#ffc8d8'; c.beginPath(); c.arc(0, 1, 7, PI, 0); c.fill(); }
    c.restore();
  }

  fixtures(c, g, t, S) {
    for (let i = 0; i < 5; i++) this.kick[i] *= Math.pow(0.86, S);
    if (g.world === 'space') {
      const tb = g.tb;
      if (tb.carousel) { c.strokeStyle = '#c8a050'; c.lineWidth = 7; c.beginPath(); for (const b of g.bumpers) { c.moveTo(tb.carousel.x, tb.carousel.y); c.lineTo(b.x, b.y); } c.stroke(); c.fillStyle = '#ffe8a8'; c.beginPath(); c.arc(tb.carousel.x, tb.carousel.y, 11, 0, TAU); c.fill(); }
      g.bumpers.forEach((b, i) => {
        const col = ['#ff3c8a', '#3ce6ff', '#ffe23c', '#7dff5c', '#c86aff'][i], q = this.kick[i], r = b.r * (1 + q * 0.16);
        c.globalCompositeOperation = 'lighter'; shine(c, col, b.x, b.y, 58 + q * 50, 0.35 + q * 0.65); c.globalCompositeOperation = 'source-over';
        c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.ellipse(b.x + 5, b.y + 9, r + 2, r + 1, 0, 0, TAU); c.fill();
        c.drawImage(this.sprite(`bump${i}`, () => this.bumperSprite(col)), b.x - r - 3, b.y - r - 3, r * 2 + 6, r * 2 + 6);
        c.save(); c.translate(b.x, b.y); c.rotate(t * (i % 2 ? -0.8 : 0.8) + q * 2); c.fillStyle = q > 0.3 ? '#fff' : tint(col, 0.55); star(c, 0, 0, 13 + q * 5); c.fill(); c.restore();
      });
      const s = T.SPINNER, a = g.spin.a, h = Math.cos(a) * 15;
      c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(s.x - 19, s.y + 6, 42, 5);
      c.fillStyle = h > 0 ? '#ffe23c' : '#ff5cc8'; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.rect(s.x - 20, s.y - Math.abs(h), 40, Math.max(2, Math.abs(h) * 2)); c.fill(); c.stroke();
      if (Math.abs(h) > 8) { c.fillStyle = '#2c0b52'; star(c, s.x, s.y, 9 * Math.abs(h) / 15); c.fill(); }
      const DY = tb.DOOR_Y;
      tb.DOOR.forEach((x, i) => {
        this.doorY[i] += ((g.door[i] ? 1 : 0) - this.doorY[i]) * 0.3 * S;
        const u = this.doorY[i]; if (u < 0.04) return;
        c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(x - 11, DY + 1, 26, 9 * u);
        const lg = c.createLinearGradient(0, DY - 13 * u, 0, DY + 5); lg.addColorStop(0, '#f0d0ff'); lg.addColorStop(0.4, '#b45cff'); lg.addColorStop(1, '#4a1c8a');
        c.fillStyle = lg; c.fillRect(x - 12.5, DY + 5 - 18 * u, 25, 18 * u); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.strokeRect(x - 12.5, DY + 5 - 18 * u, 25, 18 * u);
      });
      if (!g.door.some(Boolean)) this.portal(c, tb.PORTAL.x, tb.PORTAL.y + 4, 30, t);
      for (const [bank, list, col, dir] of [['bankL', tb.BANK_L, '#ffb03c', 1], ['bankR', tb.BANK_R, '#5cff9a', -1]]) list.forEach((b, i) => {
        const on = g.p[bank][i];
        if (on) { c.globalCompositeOperation = 'lighter'; shine(c, col, b.x + dir * 6, b.y, 40, 0.8); c.globalCompositeOperation = 'source-over'; }
        c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(b.x - 3, b.y - 14, 12, 36);
        c.fillStyle = on ? '#fff' : tint(col, -0.2); c.fillRect(b.x - 5, b.y - 18, 10, 36); c.strokeStyle = tint(col, 0.5); c.lineWidth = 2; c.strokeRect(b.x - 5, b.y - 18, 10, 36);
      });
    }
    if (g.world === 'safari') T.TREES.forEach((b, i) => {
      const q = this.kickAt?.kind === 'tree' && this.kickAt.i === i ? Math.max(0, 1 - (t - this.kickAt.t) * 4) : 0, r = b.r * (1.18 + q * 0.2);
      c.fillStyle = 'rgba(0,30,10,0.4)'; c.beginPath(); c.ellipse(b.x + 8, b.y + 14, r, r * 0.95, 0, 0, TAU); c.fill();
      for (const [m, col] of [[1, '#1f6a34'], [0.82, '#2f8f42'], [0.58, '#4db84e'], [0.3, '#86dc62']]) { c.fillStyle = col; c.beginPath(); for (let j = 0; j < 9; j++) { const a = j / 9 * TAU + i, d = r * m * 0.62; c.moveTo(b.x + Math.cos(a) * d + r * m * 0.42 - (1 - m) * 7, b.y + Math.sin(a) * d - (1 - m) * 9); c.arc(b.x + Math.cos(a) * d - (1 - m) * 7, b.y + Math.sin(a) * d - (1 - m) * 9, r * m * 0.42, 0, TAU); } c.fill(); }
      c.fillStyle = '#ff4d4d'; for (let j = 0; j < 5; j++) { const a = j * 1.3 + i; c.beginPath(); c.arc(b.x + Math.cos(a) * r * 0.55, b.y + Math.sin(a) * r * 0.55, 4, 0, TAU); c.fill(); }
    });
    if (g.world === 'arena') T.PYLONS.forEach((b) => { c.globalCompositeOperation = 'lighter'; shine(c, '#ff9a3c', b.x, b.y, 56 + Math.sin(t * 7) * 6, 0.8); c.globalCompositeOperation = 'source-over'; c.drawImage(this.sprite('pylon', () => this.bumperSprite('#ff9a3c')), b.x - 23, b.y - 23, 46, 46); });
    // slingshots light up when they fire
    for (const i of [0, 1]) {
      this.slingHit[i] *= Math.pow(0.82, S);
      const q = this.slingHit[i]; if (q < 0.05) continue;
      const s = (g.world === 'space' ? g.tb : T).SLINGS[i], d = i ? -1 : 1;
      c.globalCompositeOperation = 'lighter'; shine(c, '#ffffff', (s.a[0] + s.c[0]) / 2, (s.a[1] + s.c[1]) / 2, 80, q); c.globalCompositeOperation = 'source-over';
      c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.moveTo(...s.a); c.quadraticCurveTo((s.a[0] + s.c[0]) / 2 + d * 22 * q, (s.a[1] + s.c[1]) / 2 - 12 * q, ...s.c); c.stroke();
    }
    if (g.opts.post) { const y = 940 + (g.world === 'space' ? g.tb.dy : 0); c.globalCompositeOperation = 'lighter'; shine(c, '#5cff9a', 300, y, 32, 0.8); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#5cff9a'; c.beginPath(); c.arc(300, y, 9, 0, TAU); c.fill(); }
    // gate
    c.strokeStyle = fade(this.layers[g.world === 'space' ? g.tb.id : g.world].gate, 0.8); c.lineWidth = 3; c.setLineDash([7, 6]); c.lineDashOffset = -t * 40; c.beginPath(); for (const [x, y] of T.GATE) c.lineTo(x, y); c.stroke(); c.setLineDash([]);
    // plunger
    const pull = this.plunge * 44, y0 = T.PLUNGER_Y + 13 + pull;
    c.strokeStyle = '#c8d0e8'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 9; i++) c.lineTo(614 + (i % 2 ? 9 : -9), y0 + 8 + i * (996 - y0 - 8) / 9); c.stroke();
    c.fillStyle = this.plunge ? `rgb(255,${220 - this.plunge * 180},60)` : '#ff5c5c'; c.fillRect(601, y0, 26, 9); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(601, y0, 26, 2.5);
    if (this.plunge) { c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(601, 600, 26, 280); c.fillStyle = `hsl(${120 - this.plunge * 120} 100% 55%)`; c.fillRect(604, 877 - 274 * this.plunge, 20, 274 * this.plunge); }
  }

  bumperSprite(col) {
    const S = 100, cv = canvas(S * Math.max(1, this.k), S * Math.max(1, this.k)), c = cv.getContext('2d'); c.scale(cv.width / S, cv.width / S); c.translate(50, 50);
    let g = c.createRadialGradient(0, 0, 30, 0, 0, 48); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#a8b0c8'); g.addColorStop(1, '#3c4258'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 47, 0, TAU); c.fill();
    g = c.createRadialGradient(-12, -14, 3, 0, 0, 38); g.addColorStop(0, tint(col, 0.75)); g.addColorStop(0.45, col); g.addColorStop(1, tint(col, -0.55)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 37, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.fillStyle = '#fff'; c.beginPath(); c.arc(Math.cos(a) * 42, Math.sin(a) * 42, 2, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(-12, -20, 15, 7, -0.5, 0, TAU); c.fill();
    return cv;
  }

  portal(c, x, y, r, t) {
    c.globalCompositeOperation = 'lighter'; shine(c, '#c86aff', x, y, r * 2.1, 0.7 + 0.25 * Math.sin(t * 6));
    c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.strokeStyle = ['#c86aff', '#5ce1ff', '#ff5cc8', '#ffffff'][i]; c.beginPath(); c.arc(x, y, r * (0.95 - i * 0.22), t * (3 + i) + i, t * (3 + i) + i + 4); c.stroke(); }
    c.globalCompositeOperation = 'source-over';
  }

  flipper(c, f, g, side) {
    const hot = g.power.laser > 0, col = hot ? '#ff3c6a' : side ? '#3ce6ff' : '#ffd23c';
    const path = () => { const { px, py, a, len, r0, r1 } = f, nx = -Math.sin(a), ny = Math.cos(a), tx = px + Math.cos(a) * len, ty = py + Math.sin(a) * len; c.beginPath(); c.arc(px, py, r0, a + PI / 2, a - PI / 2); c.lineTo(tx - nx * r1, ty - ny * r1); c.arc(tx, ty, r1, a - PI / 2, a + PI / 2); c.lineTo(px + nx * r0, py + ny * r0); c.closePath(); };
    c.save(); c.translate(4, 8); c.fillStyle = 'rgba(0,0,0,0.45)'; path(); c.fill(); c.restore();
    if (f.on) { c.globalCompositeOperation = 'lighter'; shine(c, col, f.tip.x, f.tip.y, 46, 0.6); c.globalCompositeOperation = 'source-over'; }
    const lg = c.createLinearGradient(0, f.py - 14, 0, f.py + 16); lg.addColorStop(0, '#fff'); lg.addColorStop(0.35, tint(col, 0.3)); lg.addColorStop(1, tint(col, -0.45));
    c.fillStyle = lg; path(); c.fill(); c.strokeStyle = tint(col, -0.6); c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(f.px, f.py, 5.5, 0, TAU); c.fill(); c.fillStyle = tint(col, -0.5); c.beginPath(); c.arc(f.px, f.py, 2.6, 0, TAU); c.fill();
  }

  ball(c, g, b, t) {
    const skin = this.skin, fire = g.power.fire > 0, many = g.balls.length > 12;
    let tr = this.trails.get(b.id); if (!tr) this.trails.set(b.id, tr = []);
    tr.push(b.x, b.y); const keep = many ? 10 : 26; while (tr.length > keep) tr.splice(0, 2);
    const col = fire ? '#ff7a1c' : b.mini ? rainbow(b.id * 0.13) : skin.t === 'rainbow' ? rainbow(t * 0.7) : skin.t;
    if (!b.inLane || b.vy < -200) {
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = col;
      for (let i = 2; i < tr.length; i += 2) { const q = i / tr.length; if (Math.abs(tr[i] - tr[i - 2]) + Math.abs(tr[i + 1] - tr[i - 1]) > 120) continue; c.globalAlpha = q * 0.42; c.lineWidth = b.r * 1.7 * q; c.beginPath(); c.moveTo(tr[i - 2], tr[i - 1]); c.lineTo(tr[i], tr[i + 1]); c.stroke(); }
      c.globalAlpha = 1;
      if (!many) shine(c, col, b.x, b.y, 24, 0.5);
      if (fire && Math.random() < 0.7) this.puff(b.x, b.y, 15, Math.random() < 0.5 ? '#ff7a1c' : '#ffd23c', 0.35, 0.4);
      c.globalCompositeOperation = 'source-over';
    }
    const up = b.rail ? 1.12 : 1;
    if (!many) { c.fillStyle = 'rgba(0,0,0,0.42)'; c.beginPath(); c.ellipse(b.x + (b.rail ? 12 : 4), b.y + (b.rail ? 20 : 7), b.r, b.r * 0.92, 0, 0, TAU); c.fill(); }
    const s = this.sprite(`ball:${skin.id}`, () => ballSprite(skin, this.k * 1.2)), r = (b.r + 2 * b.r / 11) * up;
    if (['lava', 'disco', 'block', 'rainbow', 'orb', 'alien'].includes(skin.id) && !many) { c.save(); c.translate(b.x, b.y); c.rotate(b.x * 0.05 + b.y * 0.02); c.drawImage(s, -r, -r, r * 2, r * 2); c.restore(); } else c.drawImage(s, b.x - r, b.y - r, r * 2, r * 2);
    if (b.mini) { c.globalCompositeOperation = 'lighter'; shine(c, col, b.x, b.y, b.r * 1.5, 0.75); c.globalCompositeOperation = 'source-over'; }
  }

  beams(c, g) {
    c.globalCompositeOperation = 'lighter';
    for (const s of g.shots) { shine(c, '#ff3c6a', s.x, s.y, 26, 0.9); c.fillStyle = '#fff'; c.fillRect(s.x - 2, s.y - 16, 4, 34); c.fillStyle = 'rgba(255,60,106,0.8)'; c.fillRect(s.x - 4, s.y - 18, 8, 38); }
    c.globalCompositeOperation = 'source-over';
  }

  actors(c, g, t, high) {
    for (const a of g.actors) {
      const isHigh = !['block', 'hole', 'gem', 'arm', 'duck'].includes(a.type);
      if (isHigh !== high || a.gone) continue;
      const age = (g.tick - (a.born ?? 0)) / 60; if (age < 0) continue;
      const hurt = a.hurt !== undefined && g.tick - a.hurt < 8;
      this[`a_${a.type}`]?.(c, a, t, age, hurt, g);
    }
  }

  a_block(c, a, t, age) {
    const q = Math.min(1, age * 4), s = 40 * q, sp = this.sprite(`b:${a.kind}`, () => blockSprite(a.kind, this.k));
    c.drawImage(sp, a.x - s / 2, a.y - s / 2 - (1 - q) * 60, s + 0.4, s + 0.4);
    if (a.hp < a.max) { c.strokeStyle = 'rgba(0,0,0,0.75)'; c.lineWidth = 2; c.beginPath(); c.moveTo(a.x - 13, a.y - 15); c.lineTo(a.x - 2, a.y - 3); c.lineTo(a.x - 9, a.y + 8); c.moveTo(a.x - 2, a.y - 3); c.lineTo(a.x + 9, a.y + 2); c.lineTo(a.x + 15, a.y + 15); c.moveTo(a.x + 9, a.y + 2); c.lineTo(a.x + 13, a.y - 12); c.stroke(); }
    if (['gem', 'gold', 'ruby', 'chest'].includes(a.kind)) { const q2 = Math.sin(t * 3 + a.seed * 40); if (q2 > 0.82) { c.fillStyle = '#fff'; star(c, a.x - 8 + a.seed * 16, a.y - 7, 9 * (q2 - 0.8) * 5, 4, 0.2); c.fill(); } }
    if (a.kind === 'core') { c.globalCompositeOperation = 'lighter'; shine(c, '#c86aff', a.x, a.y, 58 + Math.sin(t * 5) * 9, 0.8); c.globalCompositeOperation = 'source-over'; }
  }

  a_boomling(c, a, t) { // a grumpy walking firework
    const lit = a.fuse && Math.floor(a.fuse / 4) % 2, s = a.fuse ? 1 + (38 - a.fuse) / 90 : 1, step = Math.sin(t * 12) * 3;
    c.save(); c.translate(a.x, a.y); c.scale(s, s);
    c.fillStyle = '#3c2a6a'; c.fillRect(-12, 12, 9, 7 + step); c.fillRect(3, 12, 9, 7 - step);
    c.fillStyle = lit ? '#fff' : '#8a5cf0'; c.fillRect(-15, -17, 30, 30); c.fillStyle = lit ? '#ffe0e0' : '#7448d8'; for (const [x, y] of [[-15, -17], [-3, -9], [7, -17], [-11, 3], [5, 5]]) c.fillRect(x, y, 7, 7);
    c.fillStyle = '#1c1030'; c.fillRect(-10, -8, 7, 7); c.fillRect(3, -8, 7, 7); c.fillRect(-5, 3, 10, 5); c.fillStyle = '#ffe23c'; c.fillRect(-8, -6, 3, 3); c.fillRect(5, -6, 3, 3);
    c.strokeStyle = '#c8b090'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -17); c.lineTo(4, -25); c.stroke(); c.restore();
    if (a.fuse) { this.spark(a.x + 4, a.y - 26, ['#ffe23c', '#ff7a1c'], 1, 120, 0.3); }
  }

  a_creature(c, a, t, age, hurt) {
    if (a.orb) { // inside the catch orb: it wobbles, and then...
      const w = Math.sin(a.orb / 32 * TAU) * Math.max(0, 1 - Math.abs((a.orb % 32) - 12) / 12) * 0.5, y = a.y + Math.max(0, 1 - a.orb / 14) * -34;
      c.globalCompositeOperation = 'lighter'; shine(c, '#ff5cc8', a.x, y, 48, 0.6); c.globalCompositeOperation = 'source-over';
      c.save(); c.translate(a.x, y); c.rotate(w); const s = this.sprite('orb', () => ballSprite(BALLS.find((b) => b.id === 'orb'), this.k * 1.6)); c.drawImage(s, -19, -19, 38, 38); c.restore(); return;
    }
    const q = Math.min(1, age * 3), hop = Math.abs(Math.sin(t * 5 + a.hop)) * (Math.abs(a.vx) > 8 ? 7 : 2);
    c.fillStyle = 'rgba(0,40,10,0.35)'; c.beginPath(); c.ellipse(a.x + 3, a.y + a.r * 0.95, a.r * 0.85, a.r * 0.28, 0, 0, TAU); c.fill();
    if (a.species.r >= 2) { c.globalCompositeOperation = 'lighter'; shine(c, a.species.r === 3 ? '#ffe23c' : '#b48cff', a.x, a.y, a.r * 2.1, 0.5 + 0.2 * Math.sin(t * 5)); c.globalCompositeOperation = 'source-over'; }
    c.save(); c.translate(a.x, a.y - hop); if (a.vx < 0) c.scale(-1, 1); if (hurt) c.scale(1.2, 0.8);
    drawCreature(c, a.species, a.r * q, t + a.seed * 9, { shiny: a.shiny, mood: hurt ? 'ouch' : '' }); c.restore();
    if (a.max > 1) for (let i = 0; i < a.max; i++) { c.fillStyle = i < a.hp ? '#ff4d6d' : 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(a.x + (i - (a.max - 1) / 2) * 11, a.y - a.r * 1.5 - 6, 4, 0, TAU); c.fill(); }
  }

  a_asteroid(c, a) {
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.arc(a.x + 7, a.y + 11, a.r, 0, TAU); c.fill();
    c.save(); c.translate(a.x, a.y); c.rotate(a.a);
    const g = c.createRadialGradient(-a.r * 0.4, -a.r * 0.4, 1, 0, 0, a.r * 1.1); g.addColorStop(0, '#e8c8a0'); g.addColorStop(0.5, '#a07850'); g.addColorStop(1, '#4a3020'); c.fillStyle = g;
    c.beginPath(); for (let i = 0; i < 9; i++) { const q = a.r * (0.86 + 0.2 * Math.abs(Math.sin(i * 7 + a.seed * 30))); c.lineTo(Math.cos(i / 9 * TAU) * q, Math.sin(i / 9 * TAU) * q); } c.closePath(); c.fill();
    c.fillStyle = 'rgba(50,28,16,0.55)'; for (const [x, y, r] of [[0.3, -0.2, 0.24], [-0.35, 0.3, 0.2], [0.1, 0.5, 0.13]]) { c.beginPath(); c.arc(x * a.r, y * a.r, r * a.r, 0, TAU); c.fill(); } c.restore();
  }

  a_alien(c, a, t, age) {
    const q = Math.min(1, age * 4), col = ['#ff5cc8', '#7dff5c', '#5ce1ff'][a.kind], f = Math.floor(t * 4) % 2, P = 3.4 * q;
    const art = [['..#..#..', '.######.', '##.##.##', '########', '.#.##.#.', '#.#..#.#'], ['#..##..#', '#.####.#', '###..###', '########', '.######.', '.#....#.'], ['..####..', '.######.', '#..##..#', '########', '..#..#..', '.#.##.#.']][a.kind];
    c.globalCompositeOperation = 'lighter'; shine(c, col, a.x, a.y, 34, 0.5); c.globalCompositeOperation = 'source-over'; c.fillStyle = col;
    art.forEach((r, y) => [...r].forEach((p, x) => { if (p === '#') c.fillRect(a.x + (x - 4) * P, a.y + (y - 3 + (y === 5 && f ? 0.6 : 0)) * P, P + 0.4, P + 0.4); }));
  }

  a_visitor(c, a, t) {
    const y = a.y + Math.sin(t * 4) * 5, d = Math.sign(a.vx);
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(a.x + 10, a.y + 34, 34, 9, 0, 0, TAU); c.fill();
    c.save(); c.translate(a.x, y);
    if (a.kind === 'santa') {
      c.scale(d, 1);
      c.fillStyle = '#8a5a34'; c.beginPath(); c.ellipse(46, 4, 15, 8, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(62, -7, 7, 0, TAU); c.fill(); c.strokeStyle = '#5c3a1c'; c.lineWidth = 2; c.beginPath(); c.moveTo(60, -13); c.lineTo(56, -23); c.moveTo(58, -18); c.lineTo(51, -20); c.moveTo(64, -13); c.lineTo(68, -23); c.moveTo(66, -18); c.lineTo(73, -20); const l = Math.sin(t * 14) * 5; c.moveTo(38, 10); c.lineTo(36 + l, 21); c.moveTo(54, 10); c.lineTo(56 - l, 21); c.stroke();
      c.fillStyle = '#ff2c2c'; c.beginPath(); c.arc(69, -6, 3.2, 0, TAU); c.fill(); c.strokeStyle = '#e8c86a'; c.beginPath(); c.moveTo(22, 2); c.lineTo(40, 0); c.stroke();
      c.fillStyle = '#c81c2c'; c.beginPath(); c.moveTo(-30, -4); c.quadraticCurveTo(-34, 17, -12, 17); c.lineTo(18, 17); c.quadraticCurveTo(30, 12, 22, -2); c.lineTo(8, 5); c.lineTo(-18, 5); c.closePath(); c.fill(); c.strokeStyle = '#ffe08a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, 23); c.lineTo(24, 23); c.quadraticCurveTo(32, 22, 31, 13); c.stroke();
      c.fillStyle = '#5c9a3c'; c.beginPath(); c.arc(-17, -5, 12, 0, TAU); c.fill(); c.fillStyle = '#e0202c'; c.beginPath(); c.arc(5, -4, 11, 0, TAU); c.fill(); c.fillStyle = '#ffd8b8'; c.beginPath(); c.arc(7, -17, 7, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(9, -12, 6, 0, TAU); c.fill(); c.fillStyle = '#e0202c'; c.beginPath(); c.moveTo(-1, -20); c.lineTo(14, -21); c.lineTo(-5, -33); c.fill(); c.fillStyle = '#fff'; c.fillRect(-1, -23, 15, 4); c.beginPath(); c.arc(-5, -33, 3.4, 0, TAU); c.fill();
    } else {
      c.globalCompositeOperation = 'lighter'; shine(c, '#7dff5c', 0, 14, 50, 0.6); c.globalCompositeOperation = 'source-over';
      c.fillStyle = 'rgba(180,255,220,0.85)'; c.beginPath(); c.arc(0, -4, 15, PI, 0); c.fill(); c.fillStyle = '#3c8a3c'; c.beginPath(); c.arc(0, -7, 6, 0, TAU); c.fill();
      const lg = c.createLinearGradient(0, -8, 0, 14); lg.addColorStop(0, '#e8f0ff'); lg.addColorStop(1, '#5c6a8a'); c.fillStyle = lg; c.beginPath(); c.ellipse(0, 3, 34, 11, 0, 0, TAU); c.fill();
      for (let i = -2; i <= 2; i++) { c.fillStyle = rainbow(t + i / 5); c.beginPath(); c.arc(i * 12, 5, 3.4, 0, TAU); c.fill(); }
    }
    c.restore();
  }

  a_gem(c, a, t, age) {
    const def = POWERS[a.kind], y = a.y + Math.sin(t * 4) * 4, fadeOut = age > 11 && Math.floor(t * 8) % 2;
    if (fadeOut) return;
    c.globalCompositeOperation = 'lighter'; shine(c, def.c, a.x, y, 58 + Math.sin(t * 7) * 6, 0.9); c.globalCompositeOperation = 'source-over';
    c.save(); c.translate(a.x, y); c.rotate(Math.sin(t * 2) * 0.2); c.fillStyle = tint(def.c, -0.35); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * PI / 3 + PI / 6) * 21, Math.sin(i * PI / 3 + PI / 6) * 21); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${def.i.length > 1 ? 16 : 22}px ${FONT}`; this.upright(c); c.fillText(def.i, 0, 1); c.textBaseline = 'alphabetic'; c.restore();
  }

  a_hole(c, a, t, age, hurt, g) {
    // it stays open, and in plain sight, for as long as a ball is going round it
    const busy = g.balls.some((b) => b.swirl?.h === a);
    const q = Math.min(1, age * 1.5, busy ? 1 : Math.max(0, (a.until - g.tick) / 30 + 0.15)), r = 34 * q;
    c.save(); c.translate(a.x, a.y);
    c.globalCompositeOperation = 'lighter'; shine(c, '#7a3cff', 0, 0, 135 * q, 0.75);
    for (let i = 0; i < 5; i++) { c.strokeStyle = ['#ff7a3c', '#ffd23c', '#ff5cc8', '#b48cff', '#5ce1ff'][i]; c.globalAlpha = 0.75 - i * 0.1; c.lineWidth = 5 - i * 0.6; const rr = r * (1.15 + i * 0.36), s = t * (5 - i * 0.7) + i; c.beginPath(); c.ellipse(0, 0, rr, rr * 0.9, 0, s, s + 3.6); c.stroke(); }
    // arrows going round, as far out as it can pull a ball from
    c.strokeStyle = c.fillStyle = '#d8c0ff'; c.lineWidth = 4; c.globalAlpha = 0.85 * q;
    for (let i = 0; i < 3; i++) {
      const R = HOLE_REACH * q, end = t * 1.6 + i * TAU / 3;
      c.beginPath(); c.arc(0, 0, R, end - 1.35, end); c.stroke();
      c.save(); c.rotate(end); c.translate(R, 0); c.beginPath(); c.moveTo(-10, -2); c.lineTo(10, -2); c.lineTo(0, 16); c.closePath(); c.fill(); c.restore();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.restore();
    if (Math.random() < 0.5) { const an = Math.random() * TAU; this.bits.push({ x: a.x + Math.cos(an) * 120, y: a.y + Math.sin(an) * 120, vx: -Math.cos(an) * 170 - Math.sin(an) * 120, vy: -Math.sin(an) * 170 + Math.cos(an) * 120, life: 0.6, t: 0, color: '#c8a0ff', w: 2, g: 0 }); }
  }

  a_shield(c, a, t) { c.globalCompositeOperation = 'lighter'; shine(c, '#5ce1ff', a.x, a.y, 42, 0.8); c.globalCompositeOperation = 'source-over'; c.drawImage(this.sprite('shield', () => this.bumperSprite('#3cb8ff')), a.x - 19, a.y - 19, 38, 38); }
  a_bolt(c, a) { c.globalCompositeOperation = 'lighter'; shine(c, '#ff3c4a', a.x, a.y, 34, 1); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(a.x, a.y, 6, 10, 0, 0, TAU); c.fill(); }

  a_boss(c, a, t, age, hurt, g) {
    const q = Math.min(1, age / 1.6), y = a.y - (1 - q) * 330, shields = g.shields;
    const jx = a.dying ? (Math.random() - 0.5) * 14 : 0;
    c.globalCompositeOperation = 'lighter'; shine(c, '#ff2c4a', a.x, y, 170, 0.55); shine(c, '#ff7a3c', a.x, y + 60, 70, 0.6 + 0.3 * Math.sin(t * 11)); c.globalCompositeOperation = 'source-over';
    c.save(); c.translate(a.x + jx, y); if (a.dying) c.rotate(Math.sin(t * 20) * 0.08);
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(10, 34, 108, 36, 0, 0, TAU); c.fill();
    const dome = c.createRadialGradient(-14, -42, 4, 0, -20, 52); dome.addColorStop(0, '#fff'); dome.addColorStop(0.4, '#ff9ab8'); dome.addColorStop(1, '#7a1c4a'); c.fillStyle = dome; c.beginPath(); c.arc(0, -14, 46, PI, 0); c.fill();
    // the pilot
    c.fillStyle = '#5cd85a'; c.beginPath(); c.ellipse(0, -28, 22, 24, 0, 0, TAU); c.fill(); c.fillStyle = '#10240c'; const look = Math.sin(t * 1.3) * 3; c.beginPath(); c.ellipse(-9 + look, -30, 6, hurt ? 2 : 9, -0.3, 0, TAU); c.ellipse(9 + look, -30, 6, hurt ? 2 : 9, 0.3, 0, TAU); c.fill(); c.strokeStyle = '#10240c'; c.lineWidth = 2.5; c.beginPath(); if (hurt || a.dying) c.arc(0, -10, 5, PI, 0); else c.arc(0, -17, 6, 0.2, PI - 0.2); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.arc(0, -14, 46, PI, 0); c.fill();
    const hull = c.createLinearGradient(0, -22, 0, 44); hull.addColorStop(0, '#f0e8f8'); hull.addColorStop(0.35, '#a87a9a'); hull.addColorStop(1, '#3a1030'); c.fillStyle = hurt ? '#fff' : hull; c.beginPath(); c.moveTo(-104, 8); c.quadraticCurveTo(-60, -26, 0, -24); c.quadraticCurveTo(60, -26, 104, 8); c.quadraticCurveTo(60, 46, 0, 48); c.quadraticCurveTo(-60, 46, -104, 8); c.fill(); c.strokeStyle = '#ff5c7a'; c.lineWidth = 3; c.stroke();
    for (let i = -4; i <= 4; i++) { c.fillStyle = Math.floor(t * 8 + i) % 3 ? '#7a2c4a' : '#ffe23c'; c.beginPath(); c.arc(i * 20, 9 + Math.abs(i) * -1.6, 5.5, 0, TAU); c.fill(); }
    c.restore();
    if (shields && !a.dying) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(92,225,255,${0.45 + 0.25 * Math.sin(t * 8)})`; c.lineWidth = 4; c.beginPath(); c.ellipse(a.x, y, 122, 92, 0, 0, TAU); c.stroke(); c.globalCompositeOperation = 'source-over'; }
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(a.x - 72, y - 92, 144, 12); c.fillStyle = shields ? '#5ce1ff' : '#ff3c4a'; c.fillRect(a.x - 70, y - 90, 140 * Math.max(0, a.hp / a.max), 8);
  }

  /** Undo the table's flip, so words still read the right way. */
  upright(c) { if (this.view === 'upside') c.rotate(PI); else if (this.view === 'mirror') c.scale(-1, 1); }

  effects(c, dt) {
    c.globalCompositeOperation = 'lighter';
    this.puffs = this.puffs.filter((p) => { p.t += dt; const q = p.t / p.life; if (q >= 1) return false; shine(c, p.color, p.x, p.y, p.r * (0.55 + q * p.grow * 0.5), (1 - q) * 0.95); return true; });
    this.rings = this.rings.filter((r) => { r.t += dt; const q = r.t / r.life; if (q >= 1) return false; c.globalAlpha = 1 - q; c.strokeStyle = r.color; c.lineWidth = r.w * (1 - q) + 0.5; c.beginPath(); c.arc(r.x, r.y, r.r * (1 - (1 - q) ** 3), 0, TAU); c.stroke(); return true; });
    c.globalAlpha = 1;
    const soft = this.bits;
    this.bits = soft.filter((p) => {
      p.t += dt; const q = p.t / p.life; if (q >= 1 || p.y > 1020) return false;
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985;
      if (p.sq) return true;
      c.globalAlpha = 1 - q; c.strokeStyle = p.color; c.lineWidth = p.w; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); c.stroke(); return true;
    });
    c.globalCompositeOperation = 'source-over';
    for (const p of this.bits) if (p.sq) { const q = p.t / p.life, s = p.w * (1 - q * 0.6), a = p.a + p.va * p.t; c.globalAlpha = Math.min(1, 2 - q * 2); c.fillStyle = p.color; const cs = Math.cos(a) * s / 2, sn = Math.sin(a) * s / 2; c.beginPath(); c.moveTo(p.x + cs, p.y + sn); c.lineTo(p.x - sn, p.y + cs); c.lineTo(p.x - cs, p.y - sn); c.lineTo(p.x + sn, p.y - cs); c.fill(); }
    c.globalAlpha = 1;
    if (this.confetti > 0) { this.confetti -= dt; for (let i = 0; i < 4 * this.light && this.bits.length < 420; i++) this.bits.push({ x: Math.random() * 640, y: -8, vx: Math.random() * 120 - 60, vy: 120 + Math.random() * 160, life: 2.4, t: 0, color: rainbow(Math.random()), w: 9, g: 60, sq: true, a: Math.random() * 6, va: Math.random() * 16 - 8 }); }
    c.textAlign = 'center'; c.lineJoin = 'round';
    this.pops = this.pops.filter((p) => {
      p.t += dt; const life = p.size > 20 ? 1.15 : 0.7, q = p.t / life; if (q >= 1) return false;
      const s = q < 0.12 ? 0.4 + q * 6.5 : q < 0.22 ? 1.18 - (q - 0.12) * 1.8 : 1;
      c.save(); c.translate(p.x, p.y - q * 34); this.upright(c); c.scale(s, s); c.globalAlpha = Math.min(1, (1 - q) * 3); c.font = `900 ${p.size}px ${FONT}`; c.lineWidth = p.size * 0.24; c.strokeStyle = '#1a0630'; c.strokeText(p.text, 0, 0); c.fillStyle = p.color; c.fillText(p.text, 0, 0); c.restore(); return true;
    });
  }

  snow(c, t) { c.fillStyle = 'rgba(225,235,255,0.38)'; for (let i = 0; i < 44; i++) { const s = 1 + (i % 4) * 0.6, y = (i * 97.3 + t * (26 + (i % 5) * 9)) % 1020, x = (i * 61.7 + Math.sin(t * 0.7 + i) * 22 + 640) % 640; c.beginPath(); c.arc(x, y - 10, s, 0, TAU); c.fill(); } }

  gasp(c, g, t) {
    const q = g.gasp.hits / g.gasp.need, y = 900;
    c.save(); c.translate(300, y - 190); this.upright(c); const s = 1 + 0.08 * Math.sin(t * 22); c.scale(s, s); c.textAlign = 'center'; c.font = `900 54px ${FONT}`; c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = '#1a0630'; c.strokeText('MASH!', 0, 0); c.fillStyle = Math.floor(t * 8) % 2 ? '#ffe23c' : '#ff5cc8'; c.fillText('MASH!', 0, 0); c.restore();
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(170, y - 160, 260, 26); c.fillStyle = '#5cff9a'; c.fillRect(174, y - 156, 252 * Math.min(1, q), 18); c.fillStyle = '#ff4d6d'; c.fillRect(174, y - 128, 252 * g.gasp.t / 100, 5);
    shine(c, '#ffffff', 300, 962, 60, 0.8);
  }

  /** Meteor Run, on a big screen lowered over the table. */
  meteor(c, v, t) {
    const X = 40, Y = 180, WW = 520, HH = 560;
    c.save(); c.translate(X, Y);
    c.fillStyle = '#0a0420'; c.fillRect(-10, -10, WW + 20, HH + 20); c.strokeStyle = '#ff5cc8'; c.lineWidth = 5; c.strokeRect(-10, -10, WW + 20, HH + 20);
    c.beginPath(); c.rect(0, 0, WW, HH); c.clip();
    if (this.view === 'upside') { c.translate(WW, HH); c.rotate(PI); } else if (this.view === 'mirror') { c.translate(WW, 0); c.scale(-1, 1); }
    c.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const z = 1 + i % 3; c.globalAlpha = 0.25 * z; c.fillRect((i * 83.7) % WW, (i * 57.1 + t * 130 * z) % HH, z, z * 5); } c.globalAlpha = 1;
    const px = (x) => WW / 2 + x * (WW / 2 - 40);
    for (const r of v.rocks) { if (r.star) { c.globalCompositeOperation = 'lighter'; shine(c, '#ffe23c', px(r.x), r.y * HH, 44, 0.8); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#ffe23c'; star(c, px(r.x), r.y * HH, 19, 5, 0.45, t * 3); c.fill(); } else { shine(c, '#ff7a1c', px(r.x), r.y * HH - 26, r.r * 300, 0.6); this.a_asteroid(c, { x: px(r.x), y: r.y * HH, r: r.r * 230, a: t * 2 + r.seed * 6, seed: r.seed }); } }
    if (!(v.hurt && v.t - v.hurt < 40 && Math.floor(v.t / 4) % 2)) { const x = px(v.x), y = HH * 0.86; c.globalCompositeOperation = 'lighter'; shine(c, '#5ce1ff', x, y + 28, 30 + Math.random() * 14, 1); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#ff5cc8'; c.beginPath(); c.moveTo(x - 30, y + 20); c.lineTo(x, y - 6); c.lineTo(x + 30, y + 20); c.fill(); c.fillStyle = '#f0f4ff'; c.beginPath(); c.moveTo(x, y - 32); c.quadraticCurveTo(x + 15, y, x + 10, y + 22); c.lineTo(x - 10, y + 22); c.quadraticCurveTo(x - 15, y, x, y - 32); c.fill(); c.fillStyle = '#3cb8ff'; c.beginPath(); c.ellipse(x, y - 6, 5, 9, 0, 0, TAU); c.fill(); }
    c.fillStyle = '#fff'; c.font = `900 22px ${FONT}`; c.textAlign = 'left'; c.fillText('\u2665'.repeat(Math.max(0, v.lives)), 12, 28); c.textAlign = 'right'; c.fillStyle = '#ffe23c'; c.fillText(`\u2605 ${v.stars}`, WW - 12, 28);
    c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(0, HH - 6, WW, 6); c.fillStyle = '#5cff9a'; c.fillRect(0, HH - 6, WW * v.t / v.len, 6);
    c.restore();
  }
}
Object.assign(View.prototype, ACTORS);
