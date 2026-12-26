// The happenings: something new on the table every ten seconds or so. Each is a class with
// its rules only (render/happen.js draws them), and the Director decides what comes when.
//
// A happening can have: step(input) each tick; pre(b), before a ball moves in each sub-step,
// which returns true to take the ball over; hit(a, b, speed) when one of its actors is hit;
// drained(b), returning true to keep a ball; end(). `full` ones stop the table and take the
// whole screen; `light` ones can run alongside anything.
import { DT, SUB, BALL_R, seg, circ, touching, bounce, Flipper } from './physics.js';
import { HAPPENINGS, FOES, PLANETS, short } from './data.js';
import * as BK from './breakout/game/breakout.js';

const TAU = Math.PI * 2;
const sec = (s) => Math.round(s * 60);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const G = 900;

class Hap {
  constructor(g, secs) { this.g = g; this.t = 0; this.len = sec(secs); this.score0 = g.p.score; }
  get def() { return HAPPENINGS[this.id]; }
  get left() { return Math.max(0, this.len - this.t); }
  /** Balls that are out on the table and free to be played with. */
  get free() { return this.g.balls.filter((b) => !b.held && !b.inLane && !b.rail && !b.swirl); }
  tick(input) { this.t++; this.step?.(input); if (!this.done && this.t >= this.len) this.finish(false); }
  finish(won) {
    if (this.done) return;
    this.done = true; this.won = won;
    for (const a of this.g.actors) if (a.hap === this && !a.gone) { a.gone = true; this.g.emit('poof', { x: a.x, y: a.y }); }
    this.end?.(won);
    this.g.emit('hapEnd', { id: this.id, won });
  }
  /** Points for a happening: there are a lot of them, so they are kept in proportion. */
  pay(n, ...o) { return this.g.add(n * 0.25, ...o); }
  win(points, title, trophy) {
    const g = this.g, n = this.pay(points * g.levelBonus, g.CX, 560, { big: true });
    g.emit('hapWon', { id: this.id, x: g.CX, y: 560 });
    g.msg(title, short(n), { kind: 'jackpot', ticks: 130 });
    if (trophy) g.trophy(trophy);
    this.finish(true);
  }
  actor(o) { const a = { hp: 1, e: 0.8, born: this.g.tick, hap: this, ...o }; this.g.actors.push(a); return a; }
}

// ======== the light ones ========

/** Coins rain down, and a ball draws them in. */
class Coins extends Hap {
  constructor(g) { super(g, 11); this.coins = []; this.got = 0; }
  step() {
    const { g } = this;
    if (this.t % 9 === 0 && this.left > 150) this.coins.push({ x: g.rand(80, 520), y: 60, vx: g.rand(-60, 60), vy: g.rand(20, 120), big: g.rng() < 0.12, a: g.rng() * 6 });
    for (const c of this.coins) {
      c.vy += 4; c.vx *= 0.995; c.x += c.vx / 60; c.y += c.vy / 60; c.a += 0.15;
      if (c.vy > 190) c.vy = 190;
      if (c.x < 40 || c.x > 560) { c.vx = -c.vx; c.x = clamp(c.x, 40, 560); }
      for (const b of g.balls) {
        if (b.held || b.inLane) continue;
        const dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx, dy);
        if (d < 110) { c.x += dx / d * 4.5; c.y += dy / d * 4.5; }
        if (d < 26) { c.gone = true; this.got++; this.pay(c.big ? 1e6 : 150e3, c.x, c.y, { big: c.big }); g.emit('coin', { x: c.x, y: c.y, n: this.got }); break; }
      }
      if (c.y > 880) c.gone = true;
    }
    this.coins = this.coins.filter((c) => !c.gone);
  }
  get foot() { return `${this.got} COINS`; }
}

/** Lightning leaps from the ball to something worth hitting. */
class Lightning extends Hap {
  constructor(g) { super(g, 11); }
  step() {
    const { g } = this;
    if (this.t % 48 !== 0) return;
    const b = g.pick(this.free); if (!b) return;
    const spots = [];
    if (g.world === 'space') {
      for (const m of g.bumpers) spots.push({ x: m.x, y: m.y, go: () => { g.emit('bumper', { i: m.i ?? 0, x: m.x, y: m.y, nx: 0, ny: 1, kind: 'bumper' }); g.bumped(m); } });
      for (const [bank, list] of [['bankL', g.tb.BANK_L], ['bankR', g.tb.BANK_R]]) list.forEach((t, i) => { if (!g.p[bank][i]) spots.push({ x: t.x, y: t.y, go: () => g.bankHit(bank, i, t.x, t.y) }); });
    }
    for (const a of g.actors) if (!a.soft && a.type !== 'gem') spots.push({ x: a.x, y: a.y, go: () => g.damage(a, 1, b) });
    if (!spots.length) return;
    const at = g.pick(spots.sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y)).slice(0, 5));
    g.emit('zapbolt', { fx: b.x, fy: b.y, x: at.x, y: at.y });
    this.pay(400e3, at.x, at.y);
    at.go();
  }
}

/** The ball leaves burning ground behind it. Cross your own fire and it flares up. */
class Blaze extends Hap {
  constructor(g) { super(g, 13); this.fires = []; this.rings = 0; this.wait = 0; g.power.fire = Math.max(g.power.fire, sec(13)); }
  step() {
    const { g } = this;
    if (this.wait) this.wait--;
    for (const b of this.free) {
      const last = this.fires.at(-1);
      if (!last || Math.hypot(last.x - b.x, last.y - b.y) > 15) this.fires.push({ x: b.x, y: b.y, t: this.t });
      if (this.wait) continue;
      const f = this.fires.find((o) => this.t - o.t > 40 && Math.hypot(o.x - b.x, o.y - b.y) < 15);
      if (f) { this.rings++; this.wait = 28; this.pay(300e3 + 100e3 * this.rings, f.x, f.y, { big: this.rings > 3 }); g.emit('flare', { x: f.x, y: f.y }); }
    }
    this.fires = this.fires.filter((f) => this.t - f.t < 170);
  }
  get foot() { return `CROSS YOUR FIRE  X${this.rings}`; }
}

/** The ball is a laser: no gravity, no slowing down, and it bounces off the bottom too. */
class Plasma extends Hap {
  constructor(g) { super(g, 8); this.path = new Map(); }
  pre(b) {
    if (b.inLane || b.rail || b.swirl || b.held) return false;
    b.vy -= this.g.gravity * DT;
    let v = Math.hypot(b.vx, b.vy);
    if (v < 60) { b.vx = 300; b.vy = -700; v = 760; }
    if (Math.abs(b.vy) < v * 0.22) b.vy = (b.vy < 0 ? -1 : 1) * v * 0.3;
    const k = 1300 / Math.hypot(b.vx, b.vy);
    b.vx *= k; b.vy *= k;
    if (b.y > 880 + this.g.tb.dy && b.vy > 0) { b.vy = -b.vy; this.g.emit('zap', { x: b.x, y: b.y }); }
    return false;
  }
  step() { if (this.t % 6 === 0) for (const b of this.free) this.pay(20e3); }
  end() { for (const b of this.g.balls) { b.vx *= 0.5; b.vy *= 0.5; } this.g.setSaver(2); }
}

/** Cat TV: a cartoon plays under the ball, and now and then a paw joins in. */
export const SKITS = ['laser', 'vase', 'piano', 'robot', 'conga', 'box'];
class Cats extends Hap {
  constructor(g) { super(g, 16); this.skit = SKITS[(g.p.seen.cats ?? 0) % SKITS.length]; this.saves = 1; }
  step() {
    const { g } = this;
    if (this.t === 1 || this.t === sec(8)) { if (this.t > 1) this.skit = SKITS[(SKITS.indexOf(this.skit) + 3) % SKITS.length]; g.emit('meow', { x: 300, y: 600 }); }
    if (this.t % 170 === 90) { const b = this.free.find((o) => o.y > 220 && o.y < 780); if (b) { this.paw = { t: 0, b, side: b.x < 300 ? -1 : 1, x: b.x, y: b.y }; } }
    const p = this.paw; if (!p) return;
    p.t++;
    if (p.t < 24) { p.x = p.b.x; p.y = p.b.y; }
    if (p.t === 24 && g.balls.includes(p.b) && !p.b.held && !p.b.rail) { p.b.vx = -p.side * g.rand(350, 650); p.b.vy = -g.rand(650, 1050); this.pay(500e3, p.b.x, p.b.y, { big: true }); g.emit('swat', { x: p.b.x, y: p.b.y }); }
    if (p.t > 48) this.paw = null;
  }
  drained(b) {
    if (!this.saves) return false;
    this.saves--;
    b.x = 300; b.y = 900; b.vx = this.g.rand(-80, 80); b.vy = -1400;
    this.paw = { t: 23, b, side: 1, x: 300, y: 930 };
    this.g.msg('NINE LIVES', 'SAVED BY THE CAT', { kind: 'big', ticks: 110 });
    this.g.emit('meow', { x: 300, y: 880 });
    return true;
  }
}

// ======== video games on the table: the flippers work both at once ========

export const MAZE = { x: 124, y: 482, cell: 32, rows: ['###########', '#.........#', '#.##.#.##.#', '#....#....#', '#.##.#.##.#', '#.........#', '###########'] };
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const open = (c, r) => MAZE.rows[r]?.[c] === '.';
export const mazeXY = (c, r) => ({ x: MAZE.x + (c + 0.5) * MAZE.cell, y: MAZE.y + (r + 0.5) * MAZE.cell });
/** He finds the dots himself; a flip sends him left or right. The ball eats dots and ghosts. */
class Muncher extends Hap {
  constructor(g) {
    super(g, 24);
    this.dots = [];
    MAZE.rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '.') this.dots.push({ c, r }); }));
    this.total = this.dots.length;
    this.me = { c: 1, r: 5, tc: 1, tr: 5, q: 1, d: 0 };
    this.ghosts = [[9, 1], [9, 5]].map(([c, r], i) => ({ c, r, tc: c, tr: r, q: 1, d: 0, i, out: 90 + i * 150 }));
    this.want = null;
  }
  at(o) { const a = mazeXY(o.c, o.r), b = mazeXY(o.tc, o.tr); return { x: a.x + (b.x - a.x) * o.q, y: a.y + (b.y - a.y) * o.q }; }
  /** The first step of the shortest way from o to anywhere `goal` accepts. */
  way(o, goal, shy) {
    const seen = new Set([o.c + o.r * 20]), line = [[o.c, o.r, -1]];
    for (const [c, r, first] of line) {
      if (first >= 0 && goal(c, r)) return first;
      WAYS.forEach(([dc, dr], i) => { const k = c + dc + (r + dr) * 20; if (open(c + dc, r + dr) && !seen.has(k) && !(shy && this.ghosts.some((h) => !h.out && Math.abs(h.tc - c - dc) + Math.abs(h.tr - r - dr) < 2))) { seen.add(k); line.push([c + dc, r + dr, first < 0 ? i : first]); } });
    }
    return shy ? this.way(o, goal) : Math.max(0, WAYS.findIndex(([dc, dr]) => open(o.c + dc, o.r + dr)));
  }
  go(o, speed, choose) {
    o.q += speed;
    if (o.q < 1) return;
    o.c = o.tc; o.r = o.tr; o.d = choose(); o.q = 0; o.tc = o.c + WAYS[o.d][0]; o.tr = o.r + WAYS[o.d][1];
  }
  eat(k, by) {
    const [d] = this.dots.splice(k, 1), at = mazeXY(d.c, d.r);
    this.pay(by ? 100e3 : 150e3, at.x, at.y); this.g.emit('munch', { x: at.x, y: at.y, n: this.total - this.dots.length });
  }
  step({ tapL, tapR }) {
    const { g, me } = this;
    if (tapL) this.want = { d: 2, t: this.t }; if (tapR) this.want = { d: 0, t: this.t };
    this.go(me, 0.115, () => {
      const w = this.want;
      if (w && this.t - w.t < 45 && open(me.c + WAYS[w.d][0], me.r)) { this.want = null; return w.d; }
      return this.way(me, (c, r) => this.dots.some((d) => d.c === c && d.r === r), true);
    });
    const k = this.dots.findIndex((d) => d.c === (me.q > 0.5 ? me.tc : me.c) && d.r === (me.q > 0.5 ? me.tr : me.r));
    if (k >= 0) this.eat(k);
    const here = this.at(me);
    for (const h of this.ghosts) {
      if (h.out) { if (--h.out === 0) Object.assign(h, { c: 9, r: 1, tc: 9, tr: 1, q: 1 }); continue; }
      this.go(h, 0.05, () => { if (g.rng() < 0.4) { const ok = [0, 1, 2, 3].filter((d) => open(h.c + WAYS[d][0], h.r + WAYS[d][1])); return g.pick(ok); } return this.way(h, (c, r) => c === me.tc && r === me.tr); });
      const p = this.at(h);
      if (Math.hypot(p.x - here.x, p.y - here.y) < 20) { g.emit('ghosted', here); g.msg('GHOSTED!', `${this.total - this.dots.length} DOTS EATEN`); return this.finish(false); }
      if (this.free.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < 26)) { h.out = 200; this.pay(1.5e6, p.x, p.y, { big: true }); g.emit('ghost', p); }
    }
    for (const b of this.free) { const i = this.dots.findIndex((d) => { const p = mazeXY(d.c, d.r); return Math.hypot(p.x - b.x, p.y - b.y) < 18; }); if (i >= 0) this.eat(i, b); }
    if (!this.dots.length) this.win(10e6, 'ALL MUNCHED', 'muncher');
  }
  get foot() { return `FLIP TO TURN  ${this.dots.length} LEFT`; }
}

export const COURT = { x0: 110, x1: 490, y0: 492, y1: 742, w: 46 };
/** Your bat slides the way of the flipper you hold, and the pinball can knock the square ball. */
class Pong extends Hap {
  constructor(g) { super(g, 26); this.you = 300; this.cpu = 300; this.pts = [0, 0]; this.serve(1); }
  serve(way) { this.wait = 40; this.b = { x: 300, y: 617, vx: this.g.rand(-150, 150), vy: 190 * way }; }
  step({ left, right }) {
    const { g, b } = this, C = COURT;
    this.you = clamp(this.you + ((right ? 1 : 0) - (left ? 1 : 0)) * 6.5, C.x0 + C.w, C.x1 - C.w);
    this.cpu = clamp(this.cpu + clamp(b.x - this.cpu, -2.3, 2.3), C.x0 + C.w, C.x1 - C.w);
    if (this.wait) { this.wait--; return; }
    b.x += b.vx / 60; b.y += b.vy / 60;
    if (b.x < C.x0 + 8) { b.x = C.x0 + 8; b.vx = Math.abs(b.vx); g.emit('pong', b); } if (b.x > C.x1 - 8) { b.x = C.x1 - 8; b.vx = -Math.abs(b.vx); g.emit('pong', b); }
    for (const [bat, y, way] of [[this.you, C.y1 - 12, -1], [this.cpu, C.y0 + 12, 1]]) if (Math.abs(b.y - y) < 12 && Math.abs(b.x - bat) < C.w + 8 && b.vy * way < 0) { b.vy = way * Math.min(480, Math.abs(b.vy) * 1.1); b.vx = clamp((b.x - bat) * 6 + b.vx * 0.3, -330, 330); g.emit('pong', b); if (way < 0) this.pay(100e3, b.x, b.y); }
    if (!(this.t < this.knock)) for (const o of this.free) if (Math.hypot(o.x - b.x, o.y - b.y) < 24) { b.vy = -Math.max(320, Math.abs(b.vy)); b.vx = clamp(o.vx * 0.4 + (b.x - o.x) * 8, -330, 330); this.knock = this.t + 25; this.pay(500e3, b.x, b.y, { big: true }); g.emit('clack', { x: b.x, y: b.y, speed: 500 }); }
    const out = b.y < C.y0 - 10 ? 0 : b.y > C.y1 + 10 ? 1 : -1;
    if (out < 0) return;
    this.pts[out]++;
    g.emit(out ? 'pongLost' : 'pongPoint', { x: b.x, y: clamp(b.y, C.y0, C.y1) });
    if (!out) this.pay(1.5e6, b.x, C.y0 + 20, { big: true });
    if (this.pts[0] === 3) return this.win(9e6, 'PONG CHAMPION', 'pong');
    if (this.pts[1] === 3) { g.msg('CPU WINS', 'REMATCH LATER'); return this.finish(false); }
    this.serve(out ? -1 : 1);
  }
  get foot() { return `HOLD TO SLIDE  ${this.pts[0]}-${this.pts[1]}`; }
}

export const WELL = { x: 180, y: 482, cell: 30, cols: 8, rows: 8 };
const PIECES = [[[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [0, 1], [1, 1], [2, 1]], [[2, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]]];
/** Falling blocks: flips slide the piece, full lines clear, and the ball smashes whatever it touches. */
class Blocks extends Hap {
  constructor(g) { super(g, 25); this.cells = new Map(); this.lines = 0; this.smashed = 0; this.next(); }
  next() { const k = Math.floor(this.g.rng() * 7), wide = Math.max(...PIECES[k].map(([x]) => x)); this.p = { k, cells: PIECES[k], x: Math.floor(this.g.rng() * (WELL.cols - wide)), y: 0 }; if (this.stuck(0, 0)) { this.g.emit('boom', { x: 300, y: 600, size: 2.4, color: '#5ce1ff', loud: true }); this.pay(this.cells.size * 100e3, 300, 600, { big: true }); this.cells.clear(); } }
  stuck(dx, dy) { return this.p.cells.some(([x, y]) => { const c = this.p.x + x + dx, r = this.p.y + y + dy; return c < 0 || c >= WELL.cols || r >= WELL.rows || this.cells.has(c + r * 20); }); }
  step({ tapL, tapR }) {
    const { g, p } = this;
    if (tapL && !this.stuck(-1, 0)) p.x--; if (tapR && !this.stuck(1, 0)) p.x++;
    if (this.t % 15 === 0) {
      if (!this.stuck(0, 1)) p.y++;
      else {
        for (const [x, y] of p.cells) this.cells.set(p.x + x + (p.y + y) * 20, p.k);
        g.emit('drop', { x: 300, y: 600 });
        for (let r = 0; r < WELL.rows; r++) {
          if (![...Array(WELL.cols).keys()].every((c) => this.cells.has(c + r * 20))) continue;
          const kept = new Map(); for (const [k, v] of this.cells) { const kr = Math.floor(k / 20); if (kr !== r) kept.set(kr < r ? k + 20 : k, v); } this.cells = kept;
          this.lines++; this.pay(3e6 * this.lines, 300, WELL.y + r * WELL.cell, { big: true }); g.emit('line', { x: 300, y: WELL.y + (r + 0.5) * WELL.cell });
          if (this.lines === 3) return this.win(8e6, 'THREE LINES', 'blocks');
        }
        this.next();
      }
    }
    for (const b of this.free) {
      const c = Math.floor((b.x - WELL.x) / WELL.cell), r = Math.floor((b.y - WELL.y) / WELL.cell), k = c + r * 20;
      if (c < 0 || c >= WELL.cols || !this.cells.has(k)) continue;
      this.cells.delete(k); this.smashed++; this.pay(150e3, b.x, b.y); g.emit('break', { x: b.x, y: b.y, kind: 'stone', color: '#5ce1ff' });
    }
  }
  get foot() { return `FLIP TO SLIDE  ${this.lines} LINES`; }
}

// ======== things that turn up on the table ========

/** An express full of treasure crosses the table. */
class Train extends Hap {
  constructor(g) {
    super(g, 13); this.s = 0; this.way = g.rng() < 0.5 ? 1 : -1;
    this.cars = Array.from({ length: 6 }, (_, i) => this.actor({ type: 'train', i, x: -99, y: 600, r: 21, hp: i ? 1 : 3 }));
    this.wrecked = 0;
    this.step();
  }
  static y(x) { return 602 + 28 * Math.sin(x / 80); }
  step() {
    this.s += 1.35;
    for (const a of this.cars) { const q = this.s - 40 - a.i * 47; a.x = this.way > 0 ? q : 600 - q; a.y = Train.y(a.x); a.dir = Math.atan2(28 / 80 * Math.cos(a.x / 80) * this.way, this.way); if (q > 650) a.gone = true; }
    if (this.t % 40 === 1) this.g.emit('chuff');
    if (this.s > 40 + 6 * 47 + 640) this.finish(false);
  }
  hit(a) {
    const { g } = this;
    if (g.tick - (a.hurt ?? -99) < 12) return;
    a.hurt = g.tick;
    if (--a.hp > 0) { g.emit('clang', { x: a.x, y: a.y, speed: 400 }); this.pay(200e3, a.x, a.y); return; }
    a.gone = true; this.wrecked++;
    g.emit('loot', { x: a.x, y: a.y }); this.pay(1.2e6 * this.wrecked, a.x, a.y, { big: true });
    if (this.wrecked === 6) this.win(12e6, 'GREAT TRAIN ROBBERY', 'train');
  }
  get foot() { return `SMASH THE CARS  ${this.wrecked}/6`; }
}

/** Tentacles rise through the floor. One will grab the ball: mash the flippers to break free. */
class Kraken extends Hap {
  constructor(g) { super(g, 26); this.arms = [[130, 660, -1], [230, 560, 1], [370, 560, -1], [470, 660, 1]].map(([x, y, w], i) => this.actor({ type: 'arm', i, bx: x, by: y + 70, x, y, w, r: 17, hp: 2, born: g.tick + 30 + i * 14 })); this.dead = 0; this.calm = 60; }
  step({ tapL, tapR }) {
    const { g } = this, t = this.t / 60;
    for (const a of this.arms) { const up = clamp((g.tick - a.born) / 40, 0, 1); a.x = a.bx + Math.sin(t * 1.7 + a.i * 2) * 46; a.y = a.by - 70 * up + Math.cos(t * 1.3 + a.i) * 24; }
    if (this.calm) this.calm--;
    const h = this.held; if (!h) return;
    const { b, a } = h;
    if (!g.balls.includes(b)) { this.held = null; return; }
    b.x = b.px = a.x + Math.sin(h.t) * 4; b.y = b.py = a.y - 20; b.vx = b.vy = 0; b.still = 0; h.t++;
    if (tapL || tapR) { h.mash++; g.emit('mash', { n: h.mash }); }
    if (h.mash >= 6) { this.release(1250); g.msg('BROKE FREE', '', { ticks: 60 }); this.kill(a); } else if (h.t > 230) this.release(-520);
  }
  release(v) { const { b } = this.held; b.grabbed = false; b.vy = -v; b.vx = this.g.rand(-160, 160); this.held = null; this.calm = 150; this.g.emit('sling-shot', { x: b.x, y: b.y }); }
  pre(b) { return !!b.grabbed; }
  hit(a, b) {
    const { g } = this;
    if (b?.vx !== undefined && b.id && !this.held && !this.calm && this.dead < 3 && !b.grabbed && !b.rail) {
      this.held = { a, b, t: 0, mash: 0 }; b.grabbed = true;
      g.emit('grab', { x: a.x, y: a.y }); g.msg('IT HAS GOT YOU', 'MASH THE FLIPPERS', { kind: 'big', ticks: 100, color: '#ff5cc8' }); return;
    }
    if (g.tick - (a.hurt ?? -99) < 15 || this.held?.a === a) return;
    a.hurt = g.tick; g.emit('bonk', { x: a.x, y: a.y, hp: a.hp }); this.pay(400e3, a.x, a.y);
    if (--a.hp <= 0) this.kill(a);
  }
  kill(a) {
    if (a.gone) return;
    const { g } = this;
    a.gone = true; this.dead++; this.pay(2e6, a.x, a.y, { big: true }); g.emit('boom', { x: a.x, y: a.y, size: 1.4, color: '#c83cff', loud: true });
    if (this.dead === 4) this.win(14e6, 'KRAKEN DEFEATED', 'kraken');
  }
  end() { if (this.held) this.release(700); }
  get foot() { return this.held ? 'MASH! MASH! MASH!' : `${4 - this.dead} TENTACLES LEFT`; }
}

/** Water rises over the table. Balls float, and the flippers make waves. */
class Flood extends Hap {
  constructor(g) { super(g, 17); this.level = 1010; this.waves = 0; this.fish = []; this.duck = this.actor({ type: 'duck', x: 300, y: 1010, r: 24, hp: 3 }); this.quacks = 0; }
  surface(x) { return this.level + Math.sin(x / 55 + this.t * 0.07) * (5 + this.waves * 0.16); }
  pre(b) {
    if (b.inLane || b.rail || b.swirl || b.grabbed) return false;
    const deep = b.y - this.surface(b.x);
    if (deep < -6) return false;
    b.vy -= (this.g.gravity + 260 + 620 * Math.min(1, (deep + 6) / 50)) * Math.min(1, (deep + 6) / 14) * DT;
    b.vx *= 1 - 0.9 * DT; b.vy *= 1 - 2.4 * DT;
    return false;
  }
  step({ tapL, tapR }) {
    const { g } = this;
    this.level += ((this.left < 130 ? 1060 : 560) - this.level) * (this.left < 130 ? 0.03 : 0.022);
    this.waves *= 0.97;
    if (tapL || tapR) { this.waves = 90; g.emit('splash', { x: tapL ? 150 : 450, y: this.surface(tapL ? 150 : 450) }); for (const b of this.free) if (b.y > this.surface(b.x) - 26) { b.vy -= g.rand(380, 640); b.vx += (tapL ? 1 : -1) * g.rand(120, 260); } }
    const d = this.duck; if (!d.gone) { d.x = 300 + Math.sin(this.t * 0.012) * 170; d.y = this.surface(d.x) - 12; d.tilt = Math.sin(this.t * 0.07 + d.x / 55) * 0.25; }
    if (this.t % 55 === 0 && this.left > 200) { const l = g.rng() < 0.5; this.fish.push({ x: l ? 0 : 600, y: g.rand(this.level + 40, 800), v: (l ? 1 : -1) * g.rand(1.2, 2.4), c: Math.floor(g.rng() * 5) }); }
    for (const f of this.fish) { f.x += f.v; if (f.y < this.surface(f.x) + 16) f.y += 2; if (f.x < -30 || f.x > 630) f.gone = true; if (this.free.some((b) => Math.hypot(b.x - f.x, b.y - f.y) < 32)) { f.gone = true; this.pay(700e3, f.x, f.y, { big: true }); g.emit('coin', { x: f.x, y: f.y, n: 3 }); } }
    this.fish = this.fish.filter((f) => !f.gone);
  }
  hit(a) { const { g } = this; if (g.tick - (a.hurt ?? -99) < 20) return; a.hurt = g.tick; this.quacks++; g.emit('quack', { x: a.x, y: a.y }); this.pay(1.5e6 * this.quacks, a.x, a.y, { big: true }); if (this.quacks === 5) g.trophy('duck'); }
  drained(b) { b.y = 1000; b.vy = -700; return this.left > 130; }
  end() { this.g.setSaver(2); }
  get foot() { return 'FLIP TO MAKE WAVES'; }
}

/** A giant walks over the table. Its shadow gives it away; its toes are ticklish. */
class Giant extends Hap {
  constructor(g) { super(g, 21); this.toes = 0; this.n = 0; this.aim(); }
  aim() { this.at = 0; this.foot_ = null; this.x = 300; this.y = 560; }
  step() {
    const { g } = this; this.at++;
    for (const b of g.balls) if (b.flat && --b.flat === 0) { b.vy = -g.rand(800, 1050); b.vx = g.rand(-200, 200); g.emit('boing', { x: b.x, y: b.y }); }
    if (this.at < 70) { const b = this.free[0]; if (b) { this.x += (clamp(b.x, 90, 510) - this.x) * 0.07; this.y += (clamp(b.y, 200, 700) - this.y) * 0.07; } }
    if (this.at === 88) {
      this.n++;
      g.emit('stomp', { x: this.x, y: this.y });
      for (const b of this.free) { if (Math.hypot(b.x - this.x, b.y - this.y) < 66) { b.flat = 40; b.vx = b.vy = 0; this.pay(300e3, b.x, b.y); } else { b.vy -= 260; b.vx += g.rand(-90, 90); } }
      if (g.world === 'space' && g.door.some(Boolean)) g.knockDoor(g.door.indexOf(true), { x: g.tb.PORTAL.x, y: g.tb.DOOR_Y });
      this.foot_ = this.actor({ type: 'foot', x: this.x, y: this.y, r: 50, hp: 99, soft: true });
    }
    if (this.foot_ && this.at === 125) this.foot_.soft = false; // solid once anything under it has sprung out
    if (this.at === 215) { this.foot_.gone = true; g.emit('poof', this.foot_); if (this.left < 180) this.finish(false); else this.aim(); }
  }
  pre(b) { return b.flat > 0; }
  hit(a) { const { g } = this; if (g.tick - (a.hurt ?? -99) < 14) return; a.hurt = g.tick; this.toes++; g.emit('tickle', { x: a.x, y: a.y }); this.pay(800e3, a.x, a.y, { big: true }); if (this.toes === 5) this.win(9e6, 'TICKLED PINK', 'giant'); }
  end() { for (const b of this.g.balls) if (b.flat) { b.flat = 0; b.vy = -700; } }
  get foot() { return `TICKLE THE TOES  ${this.toes}/5`; }
}

/** Another ball, not yours, after the same five stars. */
class Rival extends Hap {
  constructor(g) {
    super(g, 22);
    const spots = [[120, 560], [300, 560], [480, 560], [200, 640], [400, 640], [300, 700], [90, 620], [510, 620], [230, 520], [370, 520]].sort(() => g.rng() - 0.5).slice(0, 7);
    this.stars = spots.map(([x, y]) => ({ x, y })); this.pts = [0, 0];
    this.r = this.actor({ type: 'rival', x: 300, y: 610, r: 13, hp: 99, e: 1, born: g.tick + 40 }); this.stun = 60; this.v = { x: 0, y: 0 };
  }
  step() {
    const { g, r, v } = this;
    if (this.stun) { this.stun--; v.x *= 0.94; v.y *= 0.94; } else {
      const s = [...this.stars].sort((a, b) => Math.hypot(a.x - r.x, a.y - r.y) - Math.hypot(b.x - r.x, b.y - r.y))[0], d = Math.hypot(s.x - r.x, s.y - r.y) || 1;
      v.x += ((s.x - r.x) / d * 1.35 - v.x) * 0.05; v.y += ((s.y - r.y) / d * 1.35 - v.y) * 0.05;
    }
    r.x = clamp(r.x + v.x, 40, 560); r.y = clamp(r.y + v.y, 500, 720);
    for (const s of this.stars) {
      const mine = this.free.some((b) => Math.hypot(b.x - s.x, b.y - s.y) < 34), its = !this.stun && Math.hypot(r.x - s.x, r.y - s.y) < 18;
      if (!mine && !its) continue;
      s.gone = true; this.pts[mine ? 0 : 1]++;
      if (mine) this.pay(1.2e6, s.x, s.y, { big: true });
      g.emit(mine ? 'star' : 'rivalStar', { x: s.x, y: s.y });
    }
    this.stars = this.stars.filter((s) => !s.gone);
    if (this.pts[0] > 3) return this.win(9e6, 'YOU BEAT YOUR RIVAL', 'rival');
    if (this.pts[1] > 3) { g.msg('RIVAL WINS', 'BUMP HIM NEXT TIME'); this.finish(false); }
  }
  hit(a, b) { const { g } = this; if (this.stun > 40) return; this.stun = 100; const d = Math.hypot(a.x - (b?.x ?? 300), a.y - (b?.y ?? 0)) || 1; this.v = { x: (a.x - (b?.x ?? 300)) / d * 6, y: (a.y - (b?.y ?? 0)) / d * 6 }; this.pay(500e3, a.x, a.y); g.emit('bonk', { x: a.x, y: a.y, hp: 1 }); }
  get foot() { return `YOU ${this.pts[0]}  RIVAL ${this.pts[1]}`; }
}

/** Time stops. An arrow swings round the ball: flip to fire it that way. Three shots. */
class Freeze extends Hap {
  constructor(g) { super(g, 24); this.shots = 3; this.gap = 20; this.hits = 0; }
  get full() { return !!this.aim; }
  step({ tapL, tapR }) {
    const { g } = this, a = this.aim;
    if (a) {
      this.t--; a.t++; // the clock stops too
      a.a = Math.sin(a.t * 0.035) * 1.25;
      if ((tapL || tapR) && a.t > 12 || a.t > 240) {
        const { b } = a; b.vx = Math.sin(a.a) * 1600; b.vy = -Math.cos(a.a) * 1600; b.sure = 34; b.still = 0;
        this.aim = null; this.gap = 110; this.shots--; g.lastSide = tapR ? 1 : 0;
        g.emit('timeshot', { x: b.x, y: b.y }); this.pay(300e3, b.x, b.y);
      }
      return;
    }
    for (const b of g.balls) if (b.sure) b.sure--;
    if (!this.shots) { if (--this.gap < 40) this.finish(false); return; }
    if (this.gap > 0) { this.gap--; return; }
    const b = this.free.find((o) => o.y > 520 && o.y < 830);
    if (b) { this.aim = { b, t: 0, a: 0 }; g.emit('freeze', { x: b.x, y: b.y }); }
  }
  pre(b) { if (b.sure) b.vy -= this.g.gravity * DT; return false; } // fired balls fly straight
  get foot() { return `${this.shots} TIME SHOTS`; }
}

// ======== grenades, and what lies over the edge ========

class Grenade extends Hap {
  constructor(g) { super(g, 40); this.fuse = this.full_ = 240; this.n = 0; }
  step() {
    const { g } = this;
    if (this.breach) return this.fly();
    if (!this.free.length && this.fuse < 60) return; // it waits for the ball to be out where it can do damage
    if (--this.fuse % 30 === 0) g.emit('fuseTick', { q: 1 - this.fuse / this.full_ });
    if (this.fuse <= 0) this.bang();
  }
  bang() {
    const { g } = this, b = this.free[0]; if (!b) { this.fuse = 30; return; }
    this.n++;
    g.emit('boom', { x: b.x, y: b.y, size: 2 + this.n * 0.6, color: '#ffb03c', loud: true });
    this.pay(1e6 * this.n, b.x, b.y, { big: true });
    for (const a of [...g.actors]) if (a.type !== 'gem' && !a.soft && Math.hypot(a.x - b.x, a.y - b.y) < 170) g.damage(a, 3, b);
    if (g.world === 'space') for (const [bank, list] of [['bankL', g.tb.BANK_L], ['bankR', g.tb.BANK_R]]) list.forEach((s, i) => { if (!g.p[bank][i] && Math.hypot(s.x - b.x, s.y - b.y) < 210) g.bankHit(bank, i, s.x, s.y); });
    if (this.n < 3) { b.vy = -1150; b.vx = g.rand(-420, 420); this.fuse = this.full_ = 240 - this.n * 45; return; }
    // the third one takes the side of the table off
    const side = b.x < 300 ? -1 : 1;
    this.breach = { b, t: 0, side, x: side < 0 ? 8 : 632, y: clamp(b.y, 380, 720), fx: b.x, fy: b.y };
    g.power.topsy = 0;
    g.emit('breach', { x: this.breach.x, y: this.breach.y, side });
    g.msg('HULL BREACH', 'HOLD ON!', { kind: 'big', ticks: 120 });
  }
  get full() { return !!this.breach; }
  fly() {
    const h = this.breach, q = ++h.t / 90, e = q * q;
    h.b.x = h.fx + (h.x + h.side * 60 - h.fx) * e; h.b.y = h.fy + (h.y - h.fy) * q - Math.sin(q * Math.PI) * 60;
    if (q < 1) return;
    this.finish(true);
    this.g.begin('space', h.b);
  }
  drained() { if (this.breach) return false; const b = this.g.balls.find((o) => o.y > 1000); if (b) { b.y = 940; b.x = clamp(b.x, 60, 540); } this.fuse = 0; this.bang(); return true; } // blown straight back up
  get foot() { return `FUSE ${Math.max(0, Math.ceil(this.fuse / 60))}   BANG ${this.n + 1} OF 3`; }
}

/** Pinball on a table the size of the solar system: planets are the bumpers. */
export const SOLAR = { W: 1000, H: 1700, sun: { x: 500, y: 640, r: 74 }, R: 17 };
const SOLAR_WALLS = [
  seg(0, 200, 0, 1440), seg(1000, 200, 1000, 1440), seg(0, 200, 200, 0), seg(1000, 200, 800, 0), seg(200, 0, 800, 0),
  seg(0, 1400, 322, 1550), seg(1000, 1400, 678, 1550),
];
class Space extends Hap {
  constructor(g, ball) {
    super(g, 42); this.full = true; this.home = ball ?? null;
    this.L = new Flipper(330, 1560, 148, 1, { r0: 20, r1: 13 }); this.R = new Flipper(670, 1560, 148, -1, { r0: 20, r1: 13 });
    this.b = { x: 500, y: 1500, vx: 60, vy: -1500, r: SOLAR.R, px: 500, py: 1500 };
    this.planets = PLANETS.map((p, i) => ({ ...p, i, hit: false, at: -99, a: i * 2.4, x: 0, y: 0 })); this.found = 0; this.sunAt = -99; this.lost = 0;
    this.orbit();
  }
  orbit() { for (const p of this.planets) { p.a += p.v / 60; p.x = SOLAR.sun.x + Math.cos(p.a) * p.rx; p.y = SOLAR.sun.y + Math.sin(p.a) * p.ry; } }
  step({ left, right, tapL, tapR }) {
    const { g, b } = this;
    if (tapL || tapR) g.emit('flip', { side: tapL ? 0 : 1 });
    this.L.on = left; this.R.on = right;
    this.orbit();
    if (this.lost) { if (--this.lost === 0) Object.assign(b, { x: 500, y: 1500, vx: g.rand(-140, 140), vy: -1500 }); return; }
    for (let i = 0; i < SUB; i++) {
      this.L.update(DT); this.R.update(DT);
      const dx = SOLAR.sun.x - b.x, dy = SOLAR.sun.y - b.y, d = Math.hypot(dx, dy) || 1;
      b.vy += 640 * DT;
      if (d < 330) { b.vx += dx / d * 520 * (1 - d / 330) * DT; b.vy += dy / d * 520 * (1 - d / 330) * DT; }
      const v = Math.hypot(b.vx, b.vy); if (v > 1900) { b.vx *= 1900 / v; b.vy *= 1900 / v; }
      b.x += b.vx * DT; b.y += b.vy * DT;
      for (const w of SOLAR_WALLS) { const h = touching(b, w); if (h) bounce(b, h.nx, h.ny, h.pen, 0.6); }
      for (const f of [this.L, this.R]) f.collide(b);
      this.knock(SOLAR.sun, true);
      for (const p of this.planets) this.knock(p);
      b.x = clamp(b.x, 14, 986);
    }
    if (b.y > 1690) { this.lost = 50; this.t = Math.min(this.len - 1, this.t + 180); g.emit('drain', { x: 300 }); }
  }
  knock(p, sun) {
    const { g, b } = this, dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1, pen = p.r + b.r - d;
    if (pen <= 0) return;
    const nx = dx / d, ny = dy / d; bounce(b, nx, ny, pen, 0.7);
    const out = b.vx * nx + b.vy * ny, want = sun ? 1050 : 820; if (out < want) { b.vx += nx * (want - out); b.vy += ny * (want - out); }
    if (sun) { if (this.t - this.sunAt > 8) { this.sunAt = this.t; this.pay(800e3); g.emit('bumper', { i: 0, x: -200, y: -200, nx, ny, kind: 'sun' }); } return; }
    if (this.t - p.at < 8) return;
    p.at = this.t;
    if (p.hit) { this.pay(400e3); g.emit('bumper', { i: p.i, x: -200, y: -200, nx, ny, kind: 'planet' }); return; }
    p.hit = true; this.found++; this.pay(1.5e6 + 500e3 * this.found); g.emit('planet', { n: this.found, i: p.i }); g.msg(p.name, `${this.found} OF 8 PLANETS`, { ticks: 60, color: p.c });
    if (this.found === 8) { this.win(25e6, 'GRAND TOUR', 'tour'); }
  }
  end() { const { g } = this; g.trophy('space'); g.comeHome(this.home); if (!this.won) g.msg('SPLASHDOWN', `TOTAL ${short(g.p.score - this.score0)}`, { ticks: 120 }); }
  get foot() { return `PLANETS ${this.found}/8`; }
}

// ======== tunnels to other dimensions ========

/** A tunnel's mouth wanders the table until the ball falls in. */
class Tunnel extends Hap {
  constructor(g) { super(g, 40); this.m = { x: g.rand(180, 420), y: g.rand(560, 640) }; }
  get full() { return !!this.ride; }
  step({ left, right }) {
    const { g, m } = this;
    if (this.ride) return this.fall(left, right);
    const b = this.free[0]; if (!b) return;
    const eager = this.t > sec(6) ? 1 + (this.t - sec(6)) / 60 : 0, dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy) || 1;
    if (eager) { m.x = clamp(m.x + dx / d * eager, 90, 510); m.y = clamp(m.y + dy / d * eager, 200, 800); }
    if (this.t < 45 || d > 34 + Math.min(20, eager * 4)) return;
    this.ride = { b, t: 0, a: Math.PI / 2, va: 0, z: 0, things: [], got: 0, hurt: -99, style: Math.floor(g.rng() * 4) };
    g.power.topsy = 0;
    g.emit('tunnel', { x: m.x, y: m.y });
  }
  fall(left, right) {
    const { g } = this, r = this.ride;
    r.t++; r.va = (r.va + ((left ? 1 : 0) - (right ? 1 : 0)) * 0.0085) * 0.9; r.a += r.va;
    if (r.t % 17 === 0 && r.t < sec(8)) { const bad = g.rng() < 0.4, a = bad ? r.a + g.rand(-0.7, 0.7) : r.line = (r.line ?? r.a) + g.rand(-0.7, 0.7); r.things.push({ a, z: 1, bad, seed: g.rng() }); }
    for (const o of r.things) {
      o.z -= 0.0125 + r.t / 90000;
      if (o.z > 0.1) continue;
      o.gone = true;
      const d = Math.abs(((o.a - r.a) % TAU + TAU + Math.PI) % TAU - Math.PI);
      if (o.bad ? d < 0.3 : d < 0.45) { if (o.bad) { r.hurt = r.t; r.got = 0; g.emit('crash'); } else { r.got++; this.pay(300e3 * Math.min(8, r.got)); g.emit('munch', { x: -99, y: -99, n: r.got }); } }
    }
    r.things = r.things.filter((o) => !o.gone);
    if (r.t < sec(9.5)) return;
    this.finish(true); g.trophy('tunnel');
    g.comeHome(r.b); g.begin('dimension');
  }
  get foot() { return this.ride ? 'FLIPPERS STEER' : 'DROP THE BALL IN'; }
}

export const DIMENSIONS = ['retro', 'negative', 'noir', 'hyper'];
/** The other end of the tunnel: the same table, but the rules of nature have changed. */
class Dimension extends Hap {
  constructor(g) { super(g, 20); this.kind = DIMENSIONS[(g.p.dims = (g.p.dims ?? Math.floor(g.rng() * 4)) + 1) % 4]; const [name, hint] = { retro: ['RETRO DIMENSION', '1 9 8 9'], negative: ['ANTI DIMENSION', 'GRAVITY SWINGS'], noir: ['SILENT MOVIE', 'IN SLOW MOTION'], hyper: ['HYPERSPACE', 'LIGHT AS A FEATHER'] }[this.kind]; this.name = name; this.hint = hint; g.msg(name, `${hint}  2X`, { kind: 'mission', ticks: 130, color: '#5cff9a' }); }
  get gravity() { return { retro: 1, negative: 0.9, noir: 0.62, hyper: 0.42 }[this.kind]; }
  pre(b) { if (this.kind === 'negative' && !b.inLane && !b.rail && !b.swirl) b.vx += Math.sin(this.t * 0.03) * 420 * DT; return false; }
  get foot() { return '2X SCORES'; }
}

// ======== the fight ========

const MOVES = { punch: { len: 18, at: 6, reach: 132, dmg: 7 }, kick: { len: 30, at: 13, reach: 164, dmg: 13 }, special: { len: 34, at: 14 } };
/** Tap left to punch, right to kick; hold left to block, right to advance; both for a fireball. */
class Fight extends Hap {
  constructor(g) {
    super(g, 34); this.full = true; g.power.topsy = 0;
    this.foe = FOES[(g.p.fights ?? 0) % FOES.length]; this.level = g.p.fights ?? 0; g.p.fights = this.level + 1;
    const f = (x, face) => ({ x, face, hp: 100, act: null, at: 0, stun: 0, block: false, walk: 0, power: 0 });
    this.a = f(110, 1); this.z = f(410, -1); this.shots = []; this.hold = [0, 0]; this.intro = 100; this.over = 0; this.mind = 40;
    g.emit('fight');
  }
  act(o, name) { if (o.act || o.stun) return; o.act = name; o.at = 0; o.block = false; this.g.emit('swing', { kind: name }); }
  hurt(o, by, dmg) {
    const { g } = this;
    if (o.block) { o.hp -= dmg * 0.2; o.x -= o.face * 7; g.emit('clang', { x: -99, y: -99, speed: 300 }); return; }
    o.hp -= dmg; o.stun = 16; o.act = null; o.x -= o.face * 18; o.hitAt = this.t; by.power = Math.min(3, by.power + 1);
    g.emit('punch', { dmg }); if (by === this.a) { by.combo = this.t - (by.last ?? -99) < 70 ? by.combo + 1 : 1; by.last = this.t; this.pay(250e3 * by.combo); }
  }
  step({ left, right, tapL, tapR }) {
    const { g, a, z } = this;
    if (this.intro) { this.t--; if (--this.intro === 0) g.emit('gong'); return; }
    if (this.over) { this.t--; if (++this.over > 130) this.settle(); return; }
    this.hold = [left ? this.hold[0] + 1 : 0, right ? this.hold[1] + 1 : 0];
    if (left && right && a.power >= 3 && Math.min(...this.hold) < 8) { a.act = null; a.stun = 0; this.act(a, 'special'); a.power = 0; }
    else if (tapL) this.act(a, 'punch'); else if (tapR) this.act(a, 'kick');
    a.block = this.hold[0] > 14 && !right && !a.act; a.walk = a.block ? -0.7 : !a.act && this.hold[1] > 14 ? 2.8 : !a.act && z.x - a.x > 145 ? 1.5 : 0;
    // the other one thinks
    if (--this.mind <= 0 && !z.stun && !z.act) {
      const d = z.x - a.x, u = g.rng(); z.block = false; z.walk = 0;
      this.mind = g.rand(20, 52) - Math.min(14, this.level * 4);
      if (d > 150) { z.walk = 1.9; if (u < 0.12 && z.power >= 2) { z.power = 0; this.act(z, 'special'); } } else if (u < 0.36) this.act(z, 'punch'); else if (u < 0.58) this.act(z, 'kick'); else if (u < 0.78) z.block = true; else z.walk = -1.6;
    }
    for (const [o, other] of [[a, z], [z, a]]) {
      if (o.stun) { o.stun--; continue; }
      if (o.act) {
        const m = MOVES[o.act]; o.at += o === z ? 0.72 : 1; // his moves can be seen coming
        if (o.at >= m.at && !o.done) { o.done = true; if (o.act === 'special') { this.shots.push({ x: o.x + o.face * 70, v: o.face * 6.5, by: o }); g.emit('laser', { x: -99, y: -99 }); } else if (Math.abs(other.x - o.x) < m.reach) this.hurt(other, o, m.dmg * (o === z ? 0.75 : 1)); }
        if (o.at >= m.len) { o.act = null; o.done = false; }
      } else { o.done = false; o.x += o.walk * o.face; }
    }
    for (const s of this.shots) { s.x += s.v; const o = s.by === a ? z : a; if (Math.abs(o.x - s.x) < 48) { s.gone = true; this.hurt(o, s.by, 26); g.emit('boom', { x: -400, y: -400, size: 1.4, color: '#5ce1ff', loud: true }); } if (s.x < -20 || s.x > 540) s.gone = true; }
    this.shots = this.shots.filter((s) => !s.gone);
    if (z.x - a.x < 100) { const m = (a.x + z.x) / 2; a.x = m - 50; z.x = m + 50; }
    a.x = clamp(a.x, 20, 400); z.x = clamp(z.x, 120, 500);
    if (a.hp <= 0 || z.hp <= 0 || this.left < 2) { this.over = 1; this.ko = a.hp <= 0 || z.hp <= 0; this.good = z.hp < a.hp; g.emit(this.ko ? 'ko' : 'gong'); }
  }
  settle() { if (this.good) this.win(12e6, `${this.foe.name} DEFEATED`, 'fight'); else { this.g.msg('KNOCKED OUT', 'HE WILL BE BACK'); this.finish(false); } }
  end() { this.g.setSaver(2); }
  get foot() { return this.a.power >= 3 ? 'BOTH FLIPPERS = FIREBALL' : 'L PUNCH   R KICK'; }
}

// ======== the Breakout bonus stage ========

/** The Breakout game's own wall, points and speed-ups (src/breakout is a copy of that game), with no bat. */
class Wall extends BK.Breakout {
  /** One row of each colour, with gaps between for the ball to rattle about in: a quick game. */
  constructor(seed) { super({ players: 1, seed }); this.autoServe = 0; this.bricks.forEach((_, i, all) => { if (Math.floor(i / BK.COLS) % 2 === 0) all[i] = 0; }); }
  get paddleWidth() { return 0; }
}
/** Breakout's picture is 240 x 320; the ball and flippers move in pixels K times that size. */
const K = 8 / 3, BK_FLIP = { r0: 9, r1: 6.5 };
const BK_WALLS = [
  seg(BK.FIELD_L * K - 3, 0, BK.FIELD_L * K - 3, 660, { side: true }), seg(BK.FIELD_R * K + 3, 0, BK.FIELD_R * K + 3, 660, { side: true }),
  seg(BK.FIELD_L * K, 655, 64 * K, 733), seg(BK.FIELD_R * K, 655, 176 * K, 733),
];
class Bricks extends Hap {
  constructor(g, ball) {
    super(g, 20); this.full = true; this.home = ball ?? null; g.power.topsy = 0;
    this.wall = new Wall(Math.floor(g.rng() * 1e9)); this.last = this.wall.bricks.slice(); this.total = this.last.filter(Boolean).length;
    this.L = new Flipper(64 * K, 278 * K, 55 * K, 1, BK_FLIP); this.R = new Flipper(176 * K, 278 * K, 55 * K, -1, BK_FLIP);
    this.balls = []; this.lives = 2; this.wait = 40; this.broken = 0; this.through = false;
  }
  /** As in Breakout, a ball is served downwards from below the wall. */
  serve() {
    const w = this.wall; w.mode = 'serve'; w.serve();
    const { x, y, dx } = w.ball;
    this.balls.push({ x: (x + 2) * K, y: (y + 2) * K, vx: dx * 170, vy: 330, r: 2 * K, ignore: new Set() });
  }
  step({ left, right, tapL, tapR }) {
    const { g, wall } = this;
    if (tapL || tapR) g.emit('flip', { side: tapL ? 0 : 1 });
    this.L.on = left; this.R.on = right; wall.frameNo++;
    if (this.wait) { this.t--; if (--this.wait === 0) this.serve(); }
    // the ball gets quicker as it does in Breakout: after 4 hits, after 12, and at the orange and red rows
    const top = 1250 + 90 * wall.speedLevel;
    for (let i = 0; i < SUB && !this.done; i++) {
      this.L.update(DT); this.R.update(DT);
      for (const b of this.balls) {
        b.vy += 900 * DT;
        const v = Math.hypot(b.vx, b.vy); if (v > top) { b.vx *= top / v; b.vy *= top / v; }
        b.x += b.vx * DT; b.y += b.vy * DT;
        for (const s of BK_WALLS) { const h = touching(b, s); if (h && bounce(b, h.nx, h.ny, h.pen, s.side ? 0.95 : 0.4) > 120) g.emit('bkWall'); }
        for (const f of [this.L, this.R]) if (f.collide(b)?.speed > 250) g.emit('bkPaddle');
        if (b.y - b.r < BK.TOP * K) {
          b.y = BK.TOP * K + b.r; b.vy = Math.abs(b.vy); g.emit('bkWall');
          if (!this.through) { this.through = true; this.pay(6e6 * g.levelBonus, 320, 300, { big: true }); g.trophy('breakout'); g.msg('BREAKTHROUGH', 'EXTRA BALL', { ticks: 80, color: '#ff4d4d' }); this.split(b); }
        }
        this.knock(b);
        if (this.done) return;
      }
      if (this.extra) { this.balls.push(...this.extra); this.extra = null; }
    }
    const n = this.balls.length;
    this.balls = this.balls.filter((b) => b.y < 900);
    if (n && !this.balls.length) {
      g.emit('bkLost');
      if (--this.lives) { this.wait = 45; wall.player.ball++; wall.newBall(); } else this.finish(false);
    }
  }
  split(b) { if (this.balls.length + (this.extra?.length ?? 0) < 5) (this.extra ??= []).push({ ...b, vx: -b.vx + this.g.rand(-90, 90), ignore: new Set(b.ignore) }); }
  /** Breakout decides what the ball has hit and turns it back; one brick a bounce. */
  knock(b) {
    const { g, wall, last } = this;
    wall.ball = { x: b.x / K - 2, y: b.y / K - 2, dx: 0, dy: b.vy < 0 ? -1 : 1 }; wall.ignore = b.ignore; wall.events.length = 0;
    const was = wall.ball.dy; wall.hitBricks();
    if (wall.ball.dy !== was) b.vy = -b.vy;
    if (!wall.events.includes('brick')) return;
    const i = wall.bricks.findIndex((on, j) => !on && last[j]); last[i] = 0;
    const row = Math.floor(i / BK.COLS), col = i % BK.COLS;
    this.broken++; this.pay(BK.ROW_POINTS[row] * 120e3 * g.levelBonus);
    g.emit('bkBrick', { x: (BK.FIELD_L + (col + 0.5) * BK.BRICK_W) * K, y: (BK.BRICK_TOP + (row + 0.5) * BK.BRICK_H) * K, row });
    if (this.broken === this.total) this.win(40e6, 'WALL CLEARED', 'wall');
    else if (this.broken % 8 === 0) { this.split(b); g.msg('EXTRA BALL', '', { ticks: 50 }); }
  }
  end() { const { g } = this; g.comeHome(this.home); if (!this.won) g.msg(`${this.broken} BRICKS`, `TOTAL ${short(g.p.score - this.score0)}`, { ticks: 120 }); }
  get foot() { return `${this.broken} BRICKS   BALL ${Math.min(2, 3 - this.lives)}`; }
}

const KINDS = { coins: Coins, lightning: Lightning, blaze: Blaze, plasma: Plasma, cats: Cats, muncher: Muncher, pong: Pong, blocks: Blocks, train: Train, kraken: Kraken, flood: Flood, giant: Giant, rival: Rival, freeze: Freeze, grenade: Grenade, space: Space, tunnel: Tunnel, dimension: Dimension, fight: Fight, breakout: Bricks };
for (const [id, C] of Object.entries(KINDS)) C.prototype.id = id;
export const make = (id, g, o) => new KINDS[id](g, o);

// ======== what happens when ========

/** Starts small and builds: gentle things first, then games and beasts, then other dimensions.
    Whatever has been seen least comes next. After every few, the whole table is rebuilt. */
export class Director {
  constructor(g) { this.g = g; this.clock = 0; this.next = sec(5); }
  /** Can the big ones come out, or is the player busy with something? */
  get calm() { const { g } = this; return !g.mission && !g.multi && !g.mystery && !g.hole && !g.power.antigrav && g.balls.length === 1 && !g.balls[0].held && !g.balls[0].inLane && !g.balls[0].swirl; }
  tick(running) {
    const { g } = this;
    if (!running || g.w || g.wizard || g.storm || g.tilted || g.balls.length > 6 || ++this.clock < this.next) return;
    const p = g.p, big = g.haps.some((h) => !h.def.light), light = g.haps.some((h) => h.def.light), calm = this.calm && !big;
    if (calm && !light && p.since >= 6) { g.upgrade(); this.next = this.clock + sec(5); return; }
    const tier = p.haps < 2 ? 1 : p.haps < 5 ? 2 : 3;
    const can = Object.keys(HAPPENINGS).filter((id) => { const d = HAPPENINGS[id]; return d.tier <= tier && d.tier > 0 && (d.light ? !light : calm) && !(id === 'plasma' && g.haps.some((h) => h.id === 'flood')); });
    // light ones keep a busy table moving, but when the coast is clear it is time for a big one
    const wide = can.some((id) => !HAPPENINGS[id].light) && (this.lastLight || g.rng() < 0.6) ? can.filter((id) => !HAPPENINGS[id].light) : can;
    if (!wide.length) { this.next = this.clock + 40; return; }
    const rank = (id) => (p.seen[id] ?? 0) * 100 + Math.min(20, g.save.seen?.[id] ?? 0) + g.rng() * 3;
    const id = wide.map((k) => [k, rank(k)]).sort((a, b) => a[1] - b[1])[0][0];
    this.lastLight = HAPPENINGS[id].light;
    g.begin(id);
    this.next = this.clock + sec(g.rand(9, 12));
  }
}
