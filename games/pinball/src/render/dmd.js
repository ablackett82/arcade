// The dot-matrix display: a 160 x 40 picture shown as glowing dots.
import { GLYPHS } from '../font.js';
import { MISSIONS, WORLDS, POWERS, BLOCKS, CREATURES, commas, short } from '../data.js';
import { drawCreature } from './creatures.js';
import { canvas, rainbow, TAU, star, tint } from './util.js';

export const DW = 160, DH = 40;
const adv = (ch) => (ch === ',' || ch === '.' || ch === '!' || ch === ':' ? 4 : ch === ' ' ? 4 : 6);
export const widthOf = (s) => [...String(s)].reduce((n, ch) => n + adv(ch), -1);

export class Dmd {
  constructor(el) { this.el = el; this.ctx = el.getContext('2d', { alpha: false }); this.small = canvas(DW, DH); this.c = this.small.getContext('2d'); this.queue = []; this.now = null; this.t = 0; this.shown = 0; this.hintAt = 0; this.hint = 0; }

  resize(dot) {
    if (dot === this.dot) return;
    this.dot = dot; this.el.width = DW * dot; this.el.height = DH * dot;
    const m = this.mask = canvas(DW * dot, DH * dot), c = m.getContext('2d'), tile = canvas(dot, dot), tc = tile.getContext('2d');
    tc.fillStyle = '#07040c'; tc.fillRect(0, 0, dot, dot); tc.globalCompositeOperation = 'destination-out'; tc.beginPath(); tc.arc(dot / 2, dot / 2, dot * 0.44, 0, TAU); tc.fill();
    c.fillStyle = c.createPattern(tile, 'repeat'); c.fillRect(0, 0, m.width, m.height);
  }

  text(s, x, y, color, k = 1, shadow) {
    s = String(s).toUpperCase();
    if (shadow) this.text(s, x + 1, y + 1, shadow, k);
    this.c.fillStyle = color;
    for (const ch of s) {
      const g = GLYPHS[ch.charCodeAt(0) - 32];
      if (g) for (let i = 0; i < 5; i++) for (let j = 0, col = g[i]; col; j++, col >>= 1) if (col & 1) this.c.fillRect(Math.round(x + i * k - (adv(ch) === 4 ? k : 0)), Math.round(y + j * k), Math.ceil(k), Math.ceil(k));
      x += adv(ch) * k;
    }
  }
  mid(s, y, color, k = 1, shadow) { s = String(s); while (k > 1 && widthOf(s) * k > DW - 2) k -= 0.5; this.text(s, Math.round((DW - widthOf(s) * k) / 2), y, color, k, shadow); return k; }

  consume(events) {
    for (const e of events) {
      if (e.t === 'msg') { const m = { ...e, t0: this.t, len: (e.ticks ?? 100) / 60 }; const rank = (x) => (x?.kind === 'jackpot' || x?.kind === 'big' ? 2 : x?.kind === 'mission' ? 3 : 1); if (this.now && this.t - this.now.t0 < 0.5 && rank(this.now) > rank(m)) { if (this.queue.length < 2) this.queue.push(m); } else this.now = m; }
      if (e.t === 'ball' || e.t === 'gameover') this.queue = [];
    }
  }

  draw(g, dt, info) {
    const c = this.c; this.t += dt;
    c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, DW, DH);
    if (this.now && this.t - this.now.t0 > this.now.len) { this.now = this.queue.shift() ?? null; if (this.now) this.now.t0 = this.t; }
    const target = g.p.score; this.shown += (target - this.shown) * Math.min(1, dt * 9); if (Math.abs(target - this.shown) < 50 || target < this.shown) this.shown = target;
    if (g.demo) this.attract(info);
    else if (g.mystery) this.reels(g.mystery);
    else if (this.now) this.message(this.now);
    else if (g.phase === 'bonus') this.bonus(g.bonus);
    else this.score(g);
    this.show();
  }

  show() {
    const x = this.ctx, w = this.el.width, h = this.el.height;
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.imageSmoothingEnabled = false; x.drawImage(this.small, 0, 0, w, h);
    x.drawImage(this.mask, 0, 0);
    x.imageSmoothingEnabled = true; x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.28; x.drawImage(this.small, 0, 0, w, h);
    // the faint grid of unlit dots
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  }

  rays(col1, col2, speed = 1) { const c = this.c; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + this.t * speed; c.fillStyle = i % 2 ? col1 : col2; c.beginPath(); c.moveTo(80, 20); c.lineTo(80 + Math.cos(a) * 120, 20 + Math.sin(a) * 120); c.lineTo(80 + Math.cos(a + 0.4) * 120, 20 + Math.sin(a + 0.4) * 120); c.fill(); } }
  bursts(age, color) { const c = this.c; for (let i = 0; i < 3; i++) { const q = (age * 1.4 + i / 3) % 1, x = [30, 128, 80][i], y = [12, 26, 20][i]; c.fillStyle = i % 2 ? '#fff' : color; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; c.globalAlpha = 1 - q; c.fillRect(Math.round(x + Math.cos(a) * q * 26), Math.round(y + Math.sin(a) * q * 18), 2, 2); } } c.globalAlpha = 1; }

  message(m) {
    const c = this.c, age = this.t - m.t0, on = Math.floor(age * 6) % 2, col = m.color ?? '#ffb03c';
    if (m.creature) {
      c.fillStyle = '#143a1c'; c.fillRect(0, 0, 42, DH); c.save(); c.translate(21, 24); drawCreature(c, m.creature, 12.5, this.t, { shiny: m.shiny }); c.restore();
      let k = 2; while (k > 1 && widthOf(m.big) * k > 112) k -= 0.5; this.text(m.big, 47, 8, '#ffe23c', k); this.text(m.small, 47, 27, '#fff'); return;
    }
    if (m.kind === 'jackpot') { this.rays('#5a1c00', '#7a3c00', 1.5); this.bursts(age, '#ffe23c'); const slam = Math.max(0, 1 - age * 5); this.mid(m.big, 4 - slam * 24, on ? '#fff' : '#ffe23c', widthOf(m.big) > 78 ? 1.5 : 2, '#c81c3c'); this.mid(m.small, 24, '#5cff9a', 2, '#043c1c'); return; }
    if (m.kind === 'big') { this.rays('#2c0052', '#52007a', -2); this.bursts(age, '#5ce1ff'); const k = widthOf(m.big) <= 52 ? 3 : 2, slam = Math.max(0, 1 - age * 6); this.mid(m.big, (m.small ? 5 : 12 - k * 2) + slam * 30, rainbow(this.t * 1.2), k, '#000'); if (m.small) this.mid(m.small, 30, '#fff'); return; }
    if (m.kind === 'mission') { for (let i = 0; i < 26; i++) { c.fillStyle = i % 3 ? '#3c2c6a' : '#8a7cff'; c.fillRect(Math.round(((i * 37 - this.t * 90 * (1 + i % 3)) % DW + DW) % DW), (i * 11) % DH, 4 + i % 3 * 3, 1); } const slide = Math.max(0, 1 - age * 4) * DW; const big = widthOf(m.big) > 78 ? 1.5 : 2; c.save(); c.translate(-slide, 0); this.mid(m.big, 7, col, big, '#000'); c.restore(); c.save(); c.translate(slide, 0); this.mid(m.small, 27, on ? '#fff' : '#ffe23c'); c.restore(); return; }
    this.mid(m.big, m.small ? 6 : 13, col, 2, '#301400'); if (m.small) this.mid(m.small, 27, '#fff');
  }

  bar(q, color, y = 36) { const c = this.c; c.fillStyle = '#2c2c3c'; c.fillRect(4, y, 152, 3); c.fillStyle = color; c.fillRect(4, y, Math.round(152 * Math.max(0, Math.min(1, q))), 3); }

  score(g) {
    const c = this.c, p = g.p, s = commas(this.shown), secs = (n) => String(Math.max(0, Math.ceil(n / 60)));
    const top = (l, r, lc = '#ff9a3c', rc = '#ffe23c') => { this.text(l, 2, 1, lc); this.text(r, DW - 1 - widthOf(r), 1, rc); };
    let main = 11, foot = null;
    if (g.phase === 'ended') { top('GAME OVER', g.players.length > 1 ? `PLAYER ${g.cur + 1}` : ''); }
    else if (g.w) {
      const w = g.w, def = WORLDS[w.name]; top(def.name, g.w.outro ? '' : secs(w.time), def.color, w.time < 600 && Math.floor(this.t * 4) % 2 ? '#ff3c4a' : '#fff');
      if (w.name === 'blocks') foot = () => { let x = 6; for (const k of ['coal', 'iron', 'gold', 'ruby', 'gem']) { c.fillStyle = k === 'coal' ? '#8a8a9a' : BLOCKS[k].c; c.fillRect(x, 31, 6, 6); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(x, 31, 2, 2); this.text(w.found[k] ?? 0, x + 9, 31, '#fff'); x += 31; } };
      if (w.name === 'safari') foot = () => { this.text(`CAUGHT ${w.caught.length}`, 3, 31, '#fff'); w.caught.slice(-5).forEach((k, i) => { c.save(); c.translate(80 + i * 17, 33); drawCreature(c, CREATURES.find((s2) => s2.id === k.id), 5.5, 0, k); c.restore(); }); };
      if (w.name === 'boss') foot = () => { this.text(g.shields ? 'SHIELD' : 'HULL', 3, 30, '#fff'); c.fillStyle = '#3c1420'; c.fillRect(44, 31, 112, 6); c.fillStyle = g.shields ? '#5ce1ff' : '#ff3c4a'; c.fillRect(44, 31, 112 * Math.max(0, g.boss.hp / g.boss.max), 6); };
    } else if (this.hap(g)) {
      const h = this.hap(g), secsLeft = secs(h.left); top(h.name ?? h.def.name, h.id === 'freeze' || h.id === 'tunnel' || h.id === 'grenade' ? '' : secsLeft, h.def.c, '#fff'); foot = () => this.mid(h.foot ?? h.def.hint, 31, Math.floor(this.t * 3) % 2 ? '#fff' : h.def.c);
    } else if (g.mission) {
      const m = g.mission; top(m.name, secs(m.time), m.color, m.time < 600 && Math.floor(this.t * 4) % 2 ? '#ff3c4a' : '#fff');
      foot = () => { this.mid(m.goal === 100 ? `POWER ${Math.min(100, m.done)}` : `${m.hint}  ${m.done}/${m.goal}`, 27, '#fff'); this.bar(m.done / m.goal, m.color); };
    } else if (g.video) { top('METEOR RUN', '', '#ff5cc8'); foot = () => this.mid('DODGE ROCKS, GRAB STARS', 30, '#fff'); }
    else if (g.wizard) { top('SUPERNOVA', secs(g.wizard.time), rainbow(this.t), '#fff'); foot = () => this.mid('EVERY SHOT IS A JACKPOT', 30, rainbow(this.t + 0.5)); }
    else if (g.storm) { top('BALL STORM', `${g.balls.length} BALLS`, rainbow(this.t * 2), '#fff'); foot = () => this.bar(1 - g.storm.t / g.storm.len, '#5ce1ff', 34); }
    else if (g.multi) { top('MULTIBALL', `${g.balls.length} BALLS`, '#ff5c8a', '#fff'); foot = () => this.mid(g.multi.super ? 'PORTAL = SUPER JACKPOT' : `${g.multi.lit.size} RED ARROWS LIT`, 30, Math.floor(this.t * 4) % 2 ? '#ffe23c' : '#fff'); }
    else {
      top(g.players.length > 1 ? `PLAYER ${g.cur + 1}` : g.buddies ? 'BUDDIES' : `BALL ${p.ball}`, g.players.length > 1 ? `BALL ${p.ball}` : p.extra ? 'EXTRA BALL' : p.bonusX > 1 ? `BONUS ${p.bonusX}X` : '');
      if (this.t > this.hintAt) { this.hintAt = this.t + 3; this.hint++; }
      const h = g.waiting ? ['HOLD, THEN LET GO TO LAUNCH', 'HIT THE FLASHING LETTER'] : g.hints(); foot = () => this.mid(h[this.hint % h.length], 31, '#5ce1ff');
    }
    let k = 2; while (k > 1 && widthOf(s) * k > DW - 2) k -= 0.5;
    const hot = target => (Math.abs(target - this.shown) > 200000 ? '#fff' : '#ffb03c');
    this.text(s, Math.round((DW - widthOf(s) * k) / 2), main, hot(p.score), k); foot?.();
    // power-ups running, as little bars round the edge
    let y = 11; for (const kind in g.power) if (g.power[kind] > 0) { c.fillStyle = POWERS[kind].c; const h = Math.ceil(16 * g.power[kind] / (POWERS[kind].secs * 60)); c.fillRect(0, y + 16 - h, 2, h); c.fillRect(DW - 2, y + 16 - h, 2, h); break; }
  }

  /** The happening to show: a big one, or a light one if nothing else is going on. */
  hap(g) { return g.haps.find((h) => !h.def.light) ?? (g.mission || g.multi || g.wizard || g.storm || g.video ? null : g.haps[0]); }

  bonus(b) {
    if (b.shown < 0) { this.mid('END OF BALL', 8, '#ffb03c', 2); this.mid('BONUS', 27, '#fff'); return; }
    if (b.shown < b.lines.length) { const [name, n, v] = b.lines[b.shown]; this.mid(`${n} ${name}`, 5, '#5ce1ff', 1.5); this.mid(commas(n * v), 21, '#ffe23c', 2); return; }
    this.rays('#1c1c52', '#2c2c7a', 1); this.mid(b.total ? `${short(b.base)} X ${b.x}` : 'NO BONUS', 4, '#fff', 1.5); if (b.total) this.mid(commas(b.total), 21, '#5cff9a', 2, '#000');
  }

  reels(m) {
    const c = this.c, kinds = Object.keys(POWERS), stops = [40, 65, 95];
    this.text('MYSTERY', 3, 2, rainbow(this.t)); this.text('PRIZE', 3, 12, '#fff');
    for (let i = 0; i < 3; i++) {
      const x = 52 + i * 36, spin = m.t < stops[i], kind = spin ? kinds[(Math.floor(this.t * 16) + i * 3) % kinds.length] : m.prize;
      c.fillStyle = spin ? '#1c1c2c' : '#3c3c5c'; c.fillRect(x, 3, 32, 33); const def = POWERS[kind] ?? (kind === 'cash' ? { i: '$$', c: '#5cff9a' } : { i: 'LK', c: '#ffe23c' });
      c.fillStyle = tint(def.c, -0.5); c.fillRect(x + 2, 5, 28, 29); const w = widthOf(def.i) * 2; this.text(def.i, x + 16 - w / 2, 12 + (spin ? Math.floor(this.t * 40) % 8 - 4 : 0), '#fff', 2);
    }
    if (m.t > 95 && Math.floor(this.t * 8) % 2) { c.strokeStyle = '#ffe23c'; c.lineWidth = 2; c.strokeRect(50, 1, 109, 37); }
  }

  attract({ scores = [], last = 0 }) {
    const c = this.c, page = Math.floor(this.t / 4) % 5, q = this.t % 4;
    for (let i = 0; i < 40; i++) { c.fillStyle = ['#2c2c4c', '#5c5c8a', '#a8a8d8'][i % 3]; c.fillRect(Math.round(((i * 41 - this.t * 26 * (1 + i % 3)) % DW + DW) % DW), (i * 13) % DH, 1 + i % 3, 1); }
    if (page === 0 || page === 3) { const s = 'SUPERNOVA', y = 8; let x = 80 - widthOf(s) * 1.4; for (const [i, ch] of [...s].entries()) { this.text(ch, x, y + Math.sin(this.t * 4 + i * 0.6) * 4, rainbow(this.t * 0.4 + i / 14), 3); x += 16.8; } if (q > 1) this.mid('TAP TO PLAY', 32, Math.floor(this.t * 3) % 2 ? '#fff' : '#ff5cc8'); return; }
    if (page === 1 && scores.length) { this.mid('HIGH SCORES', 1, '#ff5cc8'); scores.slice(0, 3).forEach((s, i) => { this.text(`${i + 1} ${s.name}`, 8, 11 + i * 10, ['#ffe23c', '#dfe8f5', '#ff9a3c'][i]); const n = commas(s.score); this.text(n, 152 - widthOf(n), 11 + i * 10, '#fff'); }); return; }
    if (page === 2) { const s = CREATURES[Math.floor(this.t / 4) % CREATURES.length]; c.save(); c.translate(24, 24); drawCreature(c, s, 13, this.t); c.restore(); this.text('CATCH', 52, 6, '#fff'); this.text(s.name, 52, 18, '#ffe23c', widthOf(s.name) * 2 > 106 ? 1.5 : 2); return; }
    if (page === 4 && last) { this.mid('LAST GAME', 5, '#ff9a3c'); this.mid(commas(last), 18, '#fff', 2); return; }
    this.mid('DIG! CATCH! BLAST!', 8, '#5cff9a', 1); this.mid('THREE SECRET WORLDS', 22, '#5ce1ff');
  }
}
