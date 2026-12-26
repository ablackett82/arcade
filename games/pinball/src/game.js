// The rules. No drawing, sound or browser in here: step() moves everything on by
// 1/60 s, and what happened is left in `events` for the screen and the speakers.
import { SUB, DT, BALL_R, MAX_SPEED, circ, touching, touchingBox, bounce, ballBall, Flipper } from './physics.js';
import * as T from './table.js';
import { make, Director } from './happen.js';
import { HAPPENINGS, MISSIONS, WORLDS, NEEDS, CREATURES, RARITY, BLOCKS, POWERS, short } from './data.js';

const G = 900;                 // how steep the table is
const FLOAT = -230;            // and in antigravity, when everything drifts up
export const STORM_BALLS = 81; // the most balls a ball storm may make: 1, 3, 9, 27, 81
const MINI_R = 7;
export const HOLE_REACH = 135;
const HOLE_CATCH = 66;
const sec = (s) => Math.round(s * 60);
const SHOTS = ['orbitL', 'rampL', 'rampR', 'orbitR'];
const HELPER_POSTS = Object.fromEntries(T.TABLES.map((t) => [t.id, circ(T.CX, 940 + t.dy, 9, { hit: 'helper', e: 0.85 })]));
const DEG = Math.PI / 180;
const SENSE_L = [T.ARC.x + 287 * Math.cos(-135 * DEG), T.ARC.y + 287 * Math.sin(-135 * DEG)];
const SENSE_R = [T.ARC.x + 251 * Math.cos(-42 * DEG), T.ARC.y + 251 * Math.sin(-42 * DEG)];

export const freshSave = () => ({ caught: {}, shiny: {}, trophies: {}, unlocked: {}, seen: {} });

function newPlayer(n) {
  return {
    n, owed: [], score: 0, ball: 1, extra: 0, extrasGiven: 0, bonusX: 1, nova: [false, false, false, false],
    bankL: [false, false, false], bankR: [false, false, false], kick: [true, true],
    count: { blocks: 0, safari: 0, boss: 0 }, visits: { blocks: 0, safari: 0, boss: 0 }, lit: { blocks: false, safari: false, boss: false },
    locks: 0, lockLit: false, multis: 0, mission: 0, played: 0, won: 0, wizards: 0, spins: 0, bossLevel: 0,
    tally: null, credit: [0, 0],
    level: 0, haps: 0, since: 0, seen: {}, // the table being played, and the happenings so far
  };
}

export class Game {
  /** only: play just one bonus world. demo: the attract mode, which saves nothing. */
  constructor({ players = 1, balls = 3, buddies = false, only = null, demo = false, post = false, longSaver = false, rng = Math.random, save = freshSave(), december = false } = {}) {
    Object.assign(this, { balls3: balls, buddies, only, demo, rng, save, december });
    this.opts = { post, longSaver };
    this.players = Array.from({ length: players }, (_, i) => newPlayer(i));
    this.cur = 0;
    this.tick = 0;
    this.events = [];
    this.world = 'space';
    this.haps = []; this.director = new Director(this); this.CX = T.CX;
    this.setTable();
    this.balls = [];
    this.actors = [];
    this.shots = [];       // laser bolts
    this.blasts = [];
    this.later = [];
    this.over = false;
    this.timeScale = 1;
    this.door = [true, true, true]; // up
    this.spin = { a: 0, v: 0 };
    this.tiltMeter = 0;
    this.power = { fire: 0, double: 0, laser: 0, topsy: 0, antigrav: 0 };
    this.was = { left: false, right: false };
    this.lastSide = 0;
    if (only) { this.resetBall(); this.p.visits[only] = 0; this.enterWorld(only); } else this.startBall();
  }

  /** The table being played on: a new one every so often. */
  get tb() { return T.TABLES[this.p.level % T.TABLES.length]; }
  setTable() { this.setFlippers(this.tb.flippers); }
  setFlippers(list) { this.flips = list.map((f) => Object.assign(new Flipper(f.x, f.y, f.len, f.side, f), { home: f.x })); [this.L, this.R] = this.flips; }
  get bumpers() { return this.tb.carousel ? this.tb.movers : this.tb.BUMPERS; }
  /** Wins are worth more on later tables. */
  get levelBonus() { return 1 + 0.25 * Math.min(8, this.p.level); }
  /** Each new table leans a little more than the last, and so does any table the longer one ball lasts,
   *  so that a good player's game still comes to an end and nobody waits too long for their turn. */
  get steep() { return this.opts.longSaver || this.w ? 1 : Math.min(1.5, 1 + 0.06 * Math.min(6, this.p.level) + 0.05 * Math.max(0, (this.tick - (this.ballAt ?? 0)) / 3600 - 2)); }
  get gravity() { let k = this.power.antigrav > 0 ? FLOAT : G * this.steep; for (const h of this.haps) if (h.gravity) k *= h.gravity; return k; }

  get p() { return this.players[this.cur]; }
  emit(t, data = {}) { this.events.push({ t, ...data }); }
  msg(big, small = '', o = {}) { this.emit('msg', { big, small, ...o }); }
  rand(a, b) { return a + this.rng() * (b - a); }
  pick(list) { return list[Math.floor(this.rng() * list.length)]; }
  after(ticks, fn) { this.later.push({ at: this.tick + ticks, fn }); }
  trophy(id) { if (!this.demo && !this.save.trophies[id]) { this.save.trophies[id] = 1; this.emit('trophy', { id }); } }

  // ---- scoring ----
  get multiplier() { return (this.stormy ? 2 : 1) * (this.power.double ? 2 : 1) * (this.power.topsy ? 3 : 1) * (this.power.antigrav ? 2 : 1) * (this.haps.some((h) => h.id === 'dimension') ? 2 : 1); }
  add(n, x, y, o = {}) {
    n = Math.round(n * this.multiplier / 10) * 10;
    const p = this.p, before = p.score;
    p.score += n;
    p.credit[this.lastSide] += n;
    if (x !== undefined) this.emit('score', { x, y, n, ...o });
    if (!this.only) for (const [i, at] of [150e6, 1e9].entries()) if (before < at && p.score >= at && p.extrasGiven <= i) this.extraBall();
    if (p.score >= 100e6) this.trophy('m100');
    if (p.score >= 500e6) this.trophy('m500');
    if (p.score >= 1e9) this.trophy('billion');
    if (this.buddies && p.score >= 50e6) this.trophy('buddies');
    return n;
  }

  extraBall() {
    this.p.extra++; this.p.extrasGiven++;
    this.emit('extra');
    this.msg('EXTRA BALL', '', { kind: 'big', ticks: 150 });
  }

  // ---- balls ----
  resetBall() {
    this.balls = []; this.actors = []; this.shots = []; this.blasts = []; this.later = []; this.haps = [];
    this.director = new Director(this);
    this.door = [true, true, true]; this.doorShut = 0;
    this.mission = null; this.multi = null; this.wizard = null; this.w = null; this.video = null; this.gasp = null; this.mystery = null;
    this.tilted = false; this.tiltMeter = 0; this.gasped = false;
    for (const k in this.power) this.power[k] = 0;
    this.storm = null;
    this.holeAt = this.tick + sec(this.rand(30, 50));
    this.combo = 0; this.comboAt = -999; this.best = 0;
    this.visitorAt = this.tick + sec(this.rand(25, 45));
    this.gemHits = 0;
    this.phase = 'play';
    this.p.tally = { ramps: 0, orbits: 0, bumps: 0, caught: 0, blocks: 0 };
    this.saver = 0; this.saverReady = true;
  }

  startBall() {
    this.ballAt = this.tick;
    this.world = 'space';
    this.resetBall(); this.setTable();
    const p = this.p;
    p.kick = [true, true];
    p.bonusX = 1;
    this.skill = { lane: Math.floor(this.rng() * 4) };
    this.newLaneBall(false);
    this.emit('ball', { player: this.cur, ball: p.ball });
    this.msg(this.players.length > 1 ? `PLAYER ${this.cur + 1}` : `BALL ${p.ball}`, this.players.length > 1 ? `BALL ${p.ball}` : 'PULL BACK TO LAUNCH', { ticks: 120 });
  }

  makeBall(x, y, vx, vy) {
    const b = { x, y, px: x, py: y, vx, vy, r: BALL_R, inLane: false, rail: null, held: 0, spin: 0, still: 0, orbitAt: -99, swirl: null, freeUntil: 0, lane: -1, fresh: false, mini: false, auto: 0, hidden: false, then: null, id: (this.ballId = (this.ballId ?? 0) + 1) };
    this.balls.push(b);
    return b;
  }

  newLaneBall(auto) {
    const b = this.makeBall(T.LANE_X, T.PLUNGER_Y - 30, 0, 0);
    b.inLane = true;
    if (auto) b.auto = 25;
    return b;
  }

  get waiting() { return this.balls.find((b) => b.inLane && !b.auto && b.y > T.PLUNGER_Y - 14 && Math.abs(b.vy) < 60); }

  launch(power) {
    const b = this.waiting;
    if (!b) return;
    b.vy = -(900 + 850 * Math.max(0, Math.min(1, power)));
    b.vx = 0;
    this.emit('launch', { power });
  }

  setSaver(s) { this.saver = Math.max(this.saver, sec(s)); }

  nudge(dir) {
    if (this.tilted || this.phase !== 'play' || this.video) return;
    for (const b of this.balls) if (!b.inLane && !b.held && !b.rail && !b.swirl) { b.vx += dir * 170; b.vy -= 110; }
    this.tiltMeter += 1;
    this.emit('nudge', { dir });
    if (this.w || this.wizard) return; // no tilting in the bonus rounds
    if (this.tiltMeter > 3.6) {
      this.tilted = true; this.saver = 0; this.emit('tilt'); this.msg('TILT', '', { kind: 'big', ticks: 180 }); this.trophy('tilt');
    } else if (this.tiltMeter > 2.4) this.msg('CAREFUL!', 'TILT WARNING', { ticks: 60 });
  }

  // ---- one tick ----
  step(input = {}) {
    if (this.over) return;
    this.tick++;
    const due = this.later.filter((l) => l.at <= this.tick);
    if (due.length) { this.later = this.later.filter((l) => l.at > this.tick); for (const l of due) l.fn(); }

    const left = !!input.left, right = !!input.right;
    const tapL = left && !this.was.left, tapR = right && !this.was.right;
    this.was = { left, right };

    if (this.phase === 'bonus') { this.stepBonus(tapL && right || tapR && left); return; }
    if (this.phase === 'ended') return;
    if (this.video) { this.stepVideo(left, right); return; }
    if (this.gasp) { this.stepGasp(tapL || tapR); return; }
    const hands = { left, right, tapL, tapR }, whole = this.haps.find((h) => h.full);
    if (whole) { whole.tick(hands); this.haps = this.haps.filter((h) => !h.done); return; }

    for (const f of this.flips) f.on = (f.side > 0 ? left : right) && !this.tilted;
    if (!this.tilted) {
      if (tapL) { this.emit('flip', { side: 0 }); this.turnNova(-1); this.fire(this.L); }
      if (tapR) { this.emit('flip', { side: 1 }); this.turnNova(1); this.fire(this.R); }
    }
    if (input.nudge) this.nudge(input.nudge);
    if (input.launch !== undefined && input.launch !== null) this.launch(input.launch);
    this.tiltMeter = Math.max(0, this.tiltMeter - 0.011);

    const running = this.balls.some((b) => !b.inLane && !b.held);
    if (running) {
      if (this.saver) this.saver--;
      for (const k in this.power) if (this.power[k] && --this.power[k] === 0) this.emit('powerEnd', { kind: k });
      if (this.storm) this.stepStorm();
    }
    if (this.world === 'space') {
      if (this.tb.carousel) T.turn(this.tb, this.tick / 60);
      if (this.tb.slide) for (const f of this.flips) f.px = f.home + Math.sin(this.tick / 55) * this.tb.slide;
    }

    for (let i = 0; i < SUB; i++) this.substep(i);
    this.stepActors();
    this.stepShots();
    this.stepBlasts();
    this.stepBalls();
    this.stepSpinner();
    this.stepDoor();
    if (this.w) this.stepWorld();
    else {
      if (this.mission && running) this.stepMission();
      if (this.wizard) this.stepWizard();
      this.stepVisitors(running);
    }
    if (this.haps.length) { for (const h of [...this.haps]) { h.tick(hands); if (h.full) break; } this.haps = this.haps.filter((h) => !h.done); }
    this.director.tick(running);
    this.checkDrained();
  }

  // ---- the happenings (happen.js) ----
  begin(id, o) {
    const def = HAPPENINGS[id], p = this.p;
    this.emit('hap', { id, name: def.name, hint: def.hint, c: def.c, light: !!def.light });
    this.msg(def.name, def.hint, { kind: 'mission', ticks: 110, color: def.c });
    const h = make(id, this, o);
    this.haps.push(h);
    p.seen[id] = (p.seen[id] ?? 0) + 1;
    if (def.tier) { p.haps++; p.since++; }
    if (!this.demo) { this.save.seen ??= {}; this.save.seen[id] = (this.save.seen[id] ?? 0) + 1; }
    return h;
  }
  /** Bring them to an early end: all of them, or just the big ones. */
  hush(all) { for (const h of this.haps) if (all || !h.def.light) h.finish(false); this.haps = this.haps.filter((h) => !h.done); }

  /** Back from somewhere else, by way of the portal. */
  comeHome(b) {
    if (!b || !this.balls.includes(b)) b = this.balls.find((o) => !o.inLane) ?? this.makeBall(0, 0, 0, 0);
    Object.assign(b, { rail: null, swirl: null, grabbed: false, flat: 0, inLane: false });
    this.hold(b, 40, () => { this.eject(b); this.setSaver(3); });
    this.emit('home');
  }

  /** The whole table is taken apart and built again as the next one. */
  upgrade() {
    const from = this.tb, p = this.p;
    this.hush(true);
    p.level++; p.since = 0;
    this.actors = []; this.shots = []; this.blasts = [];
    this.door = [true, true, true]; this.doorShut = 0;
    this.setTable();
    if (p.level >= T.TABLES.length - 1) this.trophy('builder');
    this.emit('morph', { from: from.id, to: this.tb.id });
    const n = this.add(3e6 * p.level);
    this.msg(this.tb.name, `TABLE ${p.level + 1}  ${short(n)}`, { kind: 'big', ticks: 170 });
    this.balls.filter((b) => !b.inLane).forEach((b, i) => { b.rail = b.swirl = null; b.grabbed = false; b.flat = 0; this.hold(b, 130 + i * 30, () => { this.eject(b); this.setSaver(5); }); });
  }

  turnNova(d) {
    const n = this.p.nova;
    if (d < 0) n.push(n.shift()); else n.unshift(n.pop());
    if (this.skill) this.skill.lane = (this.skill.lane + d + 4) % 4;
  }

  substep(n) {
    const balls = this.balls, { actors, flips, haps } = this, hole = this.hole, main = this.world === 'space', tb = this.tb, key = main ? tb.id : this.world;
    const pull = this.gravity, post = this.opts.post && HELPER_POSTS[main ? tb.id : 'space'];
    for (const f of flips) f.update(DT);
    for (let k = 0; k < balls.length; k++) {
      const b = balls[k];
      if (b.held) continue;
      if (b.rail) { this.ride(b); continue; }
      if (b.swirl) { this.swirl(b); continue; }
      if (haps.length) { let taken = false; for (const h of haps) if (h.pre?.(b)) taken = true; if (taken) continue; }
      b.vy += (b.inLane ? G : pull) * DT;
      if (hole) this.pull(b);
      const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (v > MAX_SPEED) { b.vx *= MAX_SPEED / v; b.vy *= MAX_SPEED / v; }
      b.px = b.x; b.py = b.y;
      b.x += b.vx * DT; b.y += b.vy * DT;
      for (const c of T.nearby(key, b.x, b.y)) {
        if (c.gate && b.inLane) continue;
        if (c.hit === 'door' && !this.door[c.i]) continue;
        const h = touching(b, c);
        if (h) this.struck(b, c, h.nx, h.ny, h.pen);
      }
      if (main && tb.carousel) for (const c of tb.movers) { const h = touching(b, c); if (h) this.struck(b, c, h.nx, h.ny, h.pen); }
      if (post) { const h = touching(b, post); if (h) { const s = bounce(b, h.nx, h.ny, h.pen, 0.85); if (s > 60) this.emit('post', { x: b.x, y: b.y, speed: s }); } }
      if (b.y > 540) for (const f of flips) {
        const h = f.collide(b);
        if (!h) continue;
        b.combo = 0;
        if (f.on) this.lastSide = f.side > 0 ? 0 : 1;
        if (h.speed > 250) this.emit('thwack', { x: b.x, y: b.y, speed: h.speed });
      }
      for (let i = 0; i < actors.length; i++) { const a = actors[i]; if (!a.gone && !a.soft) this.meet(b, a); }
      this.keepIn(b);
      this.sensors(b);
    }
    if (n % 2) return; // balls meet each other half as often: plenty, and it keeps a storm smooth
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j];
        if (a.held || b.held || a.rail || b.rail || a.swirl || b.swirl) continue;
        const s = ballBall(a, b);
        if (s > 80) this.emit('clack', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, speed: s });
      }
    }
  }

  /** The walls hold a ball by themselves; this is for a crowd of them, all pushing. */
  keepIn(b) {
    const { x: ax, y: ay, R } = T.ARC;
    if (b.y < ay) {
      const dx = b.x - ax, dy = b.y - ay, d2 = dx * dx + dy * dy, m = R - b.r + 1;
      if (d2 > m * m) { const k = (R - b.r - 4) / Math.sqrt(d2); b.x = ax + dx * k; b.y = ay + dy * k; }
    } else if (b.x < 8 + b.r - 1) b.x = 8 + b.r + 3;
    else if (b.x > 632 - b.r + 1) b.x = 632 - b.r - 3;
    if (b.x > 598 && b.y > 340 && !b.inLane) { b.inLane = true; b.auto = 25; } // shoved into the plunger lane
  }

  // ---- the black hole ----
  /** Looked up among the actors, so clearing the table can't leave one pulling unseen. */
  get hole() { return this.actors.find((a) => a.type === 'hole' && !a.gone) ?? null; }

  openHole() {
    const h = { type: 'hole', soft: true, x: this.rand(200, 400), y: this.rand(575, 640), r: 30, born: this.tick, until: this.tick + sec(12), rides: 0 };
    this.actors.push(h);
    this.emit('hole', { x: h.x, y: h.y });
    this.msg('BLACK HOLE', 'RIDE THE SLINGSHOT', { ticks: 100, color: '#b48cff' });
  }

  /** Near the hole a ball is drawn in; closer still it is caught, and circles. */
  pull(b) {
    const h = this.hole;
    if (b.inLane || this.tick < (b.freeUntil ?? 0) || this.tick - h.born < 40 || this.tick > h.until) return;
    const dx = h.x - b.x, dy = h.y - b.y, d = Math.hypot(dx, dy) || 1;
    if (d > HOLE_REACH) return;
    b.vx += dx / d * 1300 * DT; b.vy += (dy / d * 1300 - G * 0.7) * DT;
    if (d > HOLE_CATCH) return;
    const way = dx * b.vy - dy * b.vx > 0 ? -1 : 1; // keep going round the way it came in
    b.swirl = { h, a: Math.atan2(-dy, -dx), d, way, t: 0, turns: 0 };
    this.emit('swirl', { x: h.x, y: h.y });
  }

  swirl(b) {
    const s = b.swirl;
    s.t += DT;
    const v = 330 + s.t * 260;
    s.d += (34 + Math.sin(s.t * 5) * 8 - s.d) * 1.1 * DT;
    const da = v / s.d * DT;
    s.a += da * s.way; s.turns += da / (Math.PI * 2);
    b.px = b.x; b.py = b.y;
    b.x = s.h.x + Math.cos(s.a) * s.d; b.y = s.h.y + Math.sin(s.a) * s.d;
    b.vx = -Math.sin(s.a) * s.way * v; b.vy = Math.cos(s.a) * s.way * v;
    if (s.turns >= 1) { s.turns--; this.add(100e3, s.h.x, s.h.y - 40); this.emit('orbitRound', { n: s.t }); }
    if (s.t < 2.4 && !s.h.gone) return;
    // flung out, always up the table
    const out = this.rand(-0.55, 0.55);
    b.swirl = null; b.freeUntil = this.tick + 150;
    if (++s.h.rides >= 2) s.h.until = Math.min(s.h.until, this.tick + 5); // two rides and it closes
    b.x = s.h.x + Math.sin(out) * 40; b.y = s.h.y - Math.cos(out) * 40;
    b.vx = Math.sin(out) * 1250; b.vy = -Math.cos(out) * 1250;
    this.add(1.5e6, s.h.x, s.h.y - 70, { big: true });
    this.emit('sling-shot', { x: b.x, y: b.y }); this.trophy('hole');
  }

  // ---- the ball storm: every ball becomes three, every second ----
  /** From the start of a storm until most of its balls have gone. Nothing else may butt in: it is worth too much. */
  get stormy() { return !!this.storm || (this.world === 'space' && !this.multi && !this.wizard && this.balls.length > 6); }

  startStorm() {
    if (this.storm || this.w) return;
    this.hush(true); this.power.antigrav = 0; if (this.hole) this.hole.until = 0;
    this.multi = null; // one storm to a multiball, or they would feed each other for ever
    this.storm = { t: 0, len: sec(12), peak: 1 };
    this.setSaver(12);
    this.door = [true, true, true];
    this.emit('storm');
    this.msg('BALL STORM', 'DOUBLE SCORES!', { kind: 'big', ticks: 130 });
  }

  stepStorm() {
    const s = this.storm;
    s.t++;
    if (s.t % 60 === 0 && s.t <= s.len - 60) {
      let made = 0;
      for (const b of [...this.balls]) {
        if (b.held || b.inLane || b.rail || b.swirl || b.y > 960) continue;
        b.r = MINI_R;
        for (const side of [-1, 1]) {
          if (this.balls.length >= STORM_BALLS) break;
          const c = this.makeBall(b.x + side * 6, b.y, b.vx + side * this.rand(120, 260), b.vy - this.rand(40, 240));
          c.r = MINI_R; c.mini = true; made++;
        }
      }
      s.peak = Math.max(s.peak, this.balls.length);
      if (made) this.emit('split', { n: this.balls.length });
      if (s.peak >= STORM_BALLS) this.trophy('storm');
    }
    if (s.t < s.len) return;
    this.storm = null;
    this.setSaver(5);
    this.emit('stormEnd');
    this.msg(`${s.peak} BALLS`, 'WHAT A STORM', { ticks: 100 });
  }

  /** Riding a ramp or wire: gravity along the track; too slow and it rolls back out. */
  ride(b) {
    const { rail } = b, track = this.tb.RAILS[rail.i];
    const at = track.at(rail.s);
    rail.v += G * 0.85 * at.ty * DT - rail.v * 0.05 * DT;
    if (rail.s > track.crest) rail.v = Math.max(170, Math.min(900, rail.v));
    rail.s += rail.v * DT;
    const now = track.at(rail.s);
    b.px = b.x; b.py = b.y;
    b.x = now.x; b.y = now.y;
    b.vx = now.tx * rail.v; b.vy = now.ty * rail.v;
    if (!rail.made && rail.s > track.crest) { rail.made = true; this.shot(rail.i ? 'rampR' : 'rampL', b); }
    if (rail.s >= track.len) { b.rail = null; b.vx = 0; b.vy = 260; this.emit('railEnd', { x: b.x, y: b.y }); }
    else if (rail.s <= 0 && rail.v < 0) { b.rail = null; b.vx = 0; b.vy = Math.max(80, -rail.v); b.y += 2; this.emit('rampFail', { x: b.x, y: b.y }); }
  }

  /** Ball b hit part of the table. */
  struck(b, c, nx, ny, pen) {
    const speed = bounce(b, nx, ny, pen, c.e);
    if (speed <= 0) return;
    const p = this.p;
    if (c.hit === 'bumper' || c.hit === 'tree' || c.hit === 'pylon') {
      const out = b.vx * nx + b.vy * ny, want = c.hit === 'bumper' ? 640 : 560;
      if (out < want) { b.vx += nx * (want - out); b.vy += ny * (want - out); }
      b.vx += this.rand(-25, 25);
      this.emit('bumper', { i: c.i, x: c.x, y: c.y, nx, ny, kind: c.hit });
      if (c.hit === 'bumper') this.bumped(c, b);
      else this.add(100e3, b.x, b.y);
      return;
    }
    if (c.hit === 'sling' && speed > 110) {
      const out = b.vx * nx + b.vy * ny;
      if (out < 430) { b.vx += nx * (430 - out); b.vy += ny * (430 - out); }
      this.emit('sling', { side: c.side, x: b.x, y: b.y });
      this.add(10e3);
      return;
    }
    if (speed > 70) {
      if (c.hit === 'door') { this.knockDoor(c.i, b); return; }
      if (c.hit === 'bankL' || c.hit === 'bankR') { this.bankHit(c.hit, c.i, b.x, b.y); return; }
    }
    if (speed > 130) this.emit('wall', { x: b.x - nx * b.r, y: b.y - ny * b.r, speed, kind: c.hit });
  }

  bumped(c) {
    const p = this.p;
    p.tally.bumps++;
    this.add(p.tally.bumps > 30 ? 75e3 : 30e3, c.x, c.y);
    this.progress('boss', 1);
    if (this.mission?.id === 'warp') this.missionPoint(1);
    if (++this.gemHits >= 18) { this.gemHits = 0; this.dropGem(); }
  }

  /** One more towards lighting a bonus world. */
  progress(world, n) {
    const p = this.p;
    if (p.lit[world] || this.w || this.wizard) return;
    p.count[world] += n;
    const need = this.need(world);
    if (p.count[world] < need) return;
    p.lit[world] = true;
    this.emit('lit', { world });
    this.msg(WORLDS[world].name, 'IS LIT! SHOOT THE PORTAL', { ticks: 150, color: WORLDS[world].color });
  }
  need(world) { return NEEDS[world][Math.min(2, this.p.visits[world])]; }

  bankHit(bank, i, x, y) {
    const lamps = this.p[bank];
    const fresh = !lamps[i];
    lamps[i] = true;
    this.emit('target', { bank, i, x, y, fresh });
    this.add(fresh ? 100e3 : 25e3, x, y);
    if (!lamps.every(Boolean)) return;
    lamps.fill(false);
    this.add(750e3, x, y, { big: true });
    this.emit('bank', { bank });
    if (bank === 'bankL') { this.p.kick[0] = true; this.progress('blocks', 1); if (!this.p.lit.blocks) this.msg('PICKAXES!', `${this.need('blocks') - this.p.count.blocks} MORE FOR BLOCK WORLD`); }
    else {
      this.p.kick[1] = true;
      if (!this.multi && !this.wizard && !this.p.lockLit) { this.p.lockLit = true; this.msg('LOCK IS LIT', 'SHOOT THE PORTAL', { color: '#5cff9a' }); }
    }
  }

  // ---- the portal and its doors ----
  get portalReady() {
    const { lit } = this.p;
    if (this.stormy) return false;
    if (this.wizard) return true;
    if (this.multi) return this.multi.super;
    return this.p.lockLit || this.wizardLit || (!this.mission && (lit.blocks || lit.safari || lit.boss));
  }
  /** The first multiball comes from one lock, the next from two, then three. */
  get locksNeeded() { return 1 + Math.min(2, this.p.multis); }
  get wizardLit() { const v = this.p.visits; return v.blocks > this.p.wizards && v.safari > this.p.wizards && v.boss > this.p.wizards && this.p.played >= 3 * (this.p.wizards + 1); }

  knockDoor(i, b) {
    this.door[i] = false;
    this.add(150e3, b.x, b.y);
    this.emit('door', { i, x: this.tb.DOOR[i], y: this.tb.DOOR_Y });
    if (this.door.filter(Boolean).length === 1) { // two will do it: the last one falls by itself
      const last = this.door.indexOf(true);
      this.door[last] = false;
      this.emit('door', { i: last, x: this.tb.DOOR[last], y: this.tb.DOOR_Y });
    }
    if (!this.door.some(Boolean)) this.msg('PORTAL OPEN', 'SHOOT THE MIDDLE', { color: '#c86aff' });
  }

  stepDoor() {
    if (this.world !== 'space') return;
    if (this.doorShut) {
      const near = this.balls.some((b) => !b.held && !b.rail && Math.abs(b.x - this.tb.PORTAL.x) < 60 && b.y > this.tb.PORTAL.y - 36 && b.y < this.tb.PORTAL.y + 74);
      if (!near && --this.doorShut === 0) { if (!this.portalReady) { this.door = [true, true, true]; this.emit('doorUp'); } }
    } else if (this.portalReady && this.door.some(Boolean)) { this.door = [false, false, false]; this.emit('doorOpen'); }
  }

  /** Hide ball b in the portal, then do something with it. */
  hold(b, ticks, then) { b.held = ticks; b.hidden = true; b.vx = b.vy = 0; b.x = this.tb.PORTAL.x; b.y = this.tb.PORTAL.y; b.then = then; }

  eject(b) {
    b.held = 0; b.hidden = false; b.inLane = false; b.sureUntil = this.tick + 90;
    b.x = b.px = this.tb.PORTAL.x; b.y = b.py = this.tb.PORTAL.y + 22;
    b.vx = (this.rng() < 0.5 ? -1 : 1) * this.rand(105, 135); b.vy = 250;
    this.doorShut = 40; this.door = [false, false, false];
    if (!this.multi && !this.wizard) this.setSaver(3);
    this.emit('eject', { x: b.x, y: b.y });
  }

  enterPortal(b) {
    const p = this.p;
    this.emit('portal', { x: this.tb.PORTAL.x, y: this.tb.PORTAL.y });
    this.shot('portal', b);
    const out = () => this.eject(b);
    // a storm may break out while the ball is being held: then whatever this was can wait
    const then = (t, go, undo) => this.hold(b, t, () => { if (!this.stormy) return go(); undo?.(); out(); });
    if (this.wizard) return this.hold(b, 20, out);
    if (this.multi) {
      if (this.multi.super) {
        const n = this.add(20e6 + 10e6 * this.multi.supers, T.CX, 440, { big: true });
        this.multi.supers++; this.multi.super = false; this.multi.lit = new Set(SHOTS);
        this.emit('super'); this.trophy('super');
        this.after(170, () => this.multi && this.startStorm()); // the grand finale
        this.msg('SUPER JACKPOT', short(n), { kind: 'jackpot', ticks: 150 });
      }
      return this.hold(b, 40, out);
    }
    if (this.haps.some((h) => !h.def.light)) { // whatever is going on comes first
      this.add(1e6, this.tb.PORTAL.x, this.tb.PORTAL.y, { big: true });
      return this.hold(b, 30, out);
    }
    if (this.wizardLit) return then(60, () => this.startWizard(b));
    if (p.lockLit) {
      p.lockLit = false; p.locks++;
      this.add(2e6, T.CX, 440, { big: true });
      const need = this.locksNeeded;
      if (p.locks >= need) return then(130, () => { p.locks = 0; this.startMulti(b); }, () => { p.locks--; p.lockLit = true; });
      this.emit('lock', { n: p.locks });
      this.msg(`BALL ${p.locks} LOCKED`, `${need - p.locks} MORE FOR MULTIBALL`, { color: '#5cff9a', ticks: 120 });
      return this.hold(b, 90, out);
    }
    if (this.mission) {
      this.mission.time += sec(12);
      this.add(1e6, T.CX, 440, { big: true });
      this.msg('TIME WARP', '+12 SECONDS');
      return this.hold(b, 50, out);
    }
    for (const w of ['blocks', 'safari', 'boss']) if (p.lit[w]) return then(70, () => this.enterWorld(w));
    return this.startMission(b);
  }

  // ---- ramps, orbits and combos ----
  shot(name, b) {
    const p = this.p;
    this.combo = this.storm ? 1 : this.tick - this.comboAt < sec(6) ? Math.min(10, this.combo + 1) : 1;
    this.comboAt = this.tick;
    const ramp = name.startsWith('ramp'), orbit = name.startsWith('orbit');
    const at = this.tb.SHOTS[name];
    if (ramp) { p.tally.ramps++; this.progress('safari', 1); }
    if (orbit) p.tally.orbits++;
    this.emit('shot', { name, combo: this.combo, x: b.x, y: b.y });
    this.add((ramp ? 500e3 : orbit ? 400e3 : 250e3) * this.combo, at.x, at.y - 40, { big: this.combo > 1 });
    if (this.combo >= 2) { this.emit('combo', { n: this.combo }); this.msg(`${this.combo}X COMBO`, short(this.combo * 500e3), { ticks: 70 }); }
    if (this.combo >= 5) this.trophy('combo');
    if (this.combo === 3 && !this.stormy) this.dropGem();
    if (this.combo === 4 && !this.wizard && !this.stormy) this.usePower('antigrav', T.CX, 500);
    if (this.wizard && name !== 'portal') this.jackpot(5e6 + 0.5e6 * this.wizard.hits++, at);
    else if (this.multi && this.multi.lit.delete(name)) {
      this.jackpot(4e6 + 1e6 * this.multi.jackpots++, at);
      if (!this.multi.lit.size) { this.multi.super = true; this.msg('SUPER JACKPOT', 'SHOOT THE PORTAL', { color: '#ffe23c', ticks: 120 }); }
    }
    if (this.mission?.id === 'comet' && name === this.mission.target) { this.emit('comet', at); this.mission.target = this.pick(SHOTS.filter((s) => s !== name)); this.missionPoint(1, at); }
    if (this.mission?.id === 'warp' && name !== 'portal') this.missionPoint(20, at);
  }

  jackpot(n, at) {
    n = this.add(n, at.x, at.y - 60, { big: true });
    this.emit('jackpot', { x: at.x, y: at.y - 40 });
    this.msg('JACKPOT', short(n), { kind: 'jackpot', ticks: 90 });
  }

  startMulti(b) {
    this.hush();
    this.p.multis++;
    this.multi = { lit: new Set(SHOTS), jackpots: 0, super: false, supers: 0 };
    this.emit('multiball'); this.trophy('multi');
    this.msg('MULTIBALL', 'SHOOT EVERYTHING!', { kind: 'big', ticks: 170 });
    this.setSaver(18);
    this.eject(b);
    for (let i = 1; i < 3; i++) this.after(i * 45, () => { this.eject(this.makeBall(this.tb.PORTAL.x, this.tb.PORTAL.y, 0, 0)); });
  }

  // ---- the finale ----
  startWizard(b) {
    this.hush(true);
    this.p.wizards++;
    this.mission = null; this.storm = null;
    this.wizard = { time: sec(50), hits: 0, from: this.p.score };
    this.emit('wizard'); this.trophy('wizard');
    this.msg('SUPERNOVA', 'EVERYTHING IS A JACKPOT', { kind: 'big', ticks: 240 });
    this.eject(b);
    for (let i = 1; i < 5; i++) this.after(i * 35, () => this.wizard && this.eject(this.makeBall(this.tb.PORTAL.x, this.tb.PORTAL.y, 0, 0)));
  }

  stepWizard() {
    const w = this.wizard;
    this.saver = 2;
    if (this.tick % 40 === 0) this.emit('boom', { x: this.rand(60, 540), y: this.rand(80, 640), size: 1, color: this.pick(['#ff5cc8', '#5ce1ff', '#ffe23c', '#ff7a1c']) });
    if (--w.time > 0) return;
    this.wizard = null; this.saver = sec(8);
    const total = this.p.score - w.from;
    this.emit('bigbang', { x: T.CX, y: 400 });
    this.msg('SUPERNOVA TOTAL', short(total), { kind: 'jackpot', ticks: 240 });
    const keep = this.balls.find((b) => !b.held && !b.rail) ?? this.balls[0];
    this.balls = keep ? [keep] : [];
    if (!keep) this.newLaneBall(true);
  }

  // ---- missions ----
  startMission(b) {
    const def = MISSIONS[this.p.mission % MISSIONS.length];
    this.hush();
    this.p.mission++; this.p.played++;
    this.emit('mission', { id: def.id });
    this.msg(def.name, def.hint, { kind: 'mission', ticks: 170, color: def.color });
    if (def.video) return this.hold(b, 150, () => { this.hold(b, 1e9, null); this.startVideo(b); });
    this.hold(b, 150, () => {
      this.mission = { ...def, time: sec(def.secs), done: 0, total: sec(def.secs) };
      if (def.id === 'comet') this.mission.target = this.pick(SHOTS);
      if (def.id === 'aliens') this.landAliens();
      this.eject(b);
      this.setSaver(8);
    });
  }

  missionPoint(n, at) {
    const m = this.mission;
    if (!m) return;
    m.done += n;
    this.add(300e3 * (n > 10 ? 3 : 1), at?.x, at?.y);
    if (m.done >= m.goal) this.endMission(true);
  }

  endMission(won) {
    const m = this.mission;
    this.mission = null;
    this.clearActors(['asteroid', 'alien']);
    if (!won) { this.emit('missionLost'); this.msg('TIME UP', `${Math.min(m.done, m.goal)} OF ${m.goal}`); return; }
    this.p.won++;
    this.trophy('mission');
    if (this.p.won >= 4) this.trophy('missions');
    const n = this.add(12e6 + 200e3 * Math.ceil(m.time / 60), T.CX, 560, { big: true });
    this.emit('missionWon', { x: T.CX, y: 560 });
    this.msg('MISSION COMPLETE', short(n), { kind: 'jackpot', ticks: 170 });
  }

  stepMission() {
    const m = this.mission;
    if (m.id === 'asteroids' && this.tick % 50 === 0 && this.actors.filter((a) => a.type === 'asteroid').length < 5) {
      this.actors.push({ type: 'asteroid', x: this.rng() < 0.5 ? 40 : 555, y: this.rand(530, 655), r: this.rand(20, 27), vx: this.rand(-70, 70), vy: this.rand(-40, 40), a: 0, va: this.rand(-2, 2), e: 0.6, hp: 1, area: [30, 520, 565, 665], seed: this.rng() });
    }
    if (--m.time <= 0) this.endMission(false);
    else if (m.time <= 300 && m.time % 60 === 0) this.emit('tickdown', { n: m.time / 60 });
  }

  landAliens() {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) this.actors.push({ type: 'alien', kind: r, x: 180 + c * 60, y: 545 + r * 42, ox: 180 + c * 60, r: 16, hp: 1, e: 0.5, born: this.tick + (r * 5 + c) * 4 });
  }

  // ---- Meteor Run: steer a ship with the flippers ----
  startVideo(b) {
    this.video = { b, t: 0, x: 0, lives: 3, stars: 0, rocks: [], len: sec(22) };
    this.emit('video');
  }

  stepVideo(left, right) {
    const v = this.video;
    v.t++;
    v.x = Math.max(-1, Math.min(1, v.x + ((right ? 1 : 0) - (left ? 1 : 0)) * 0.034));
    const every = Math.max(9, 26 - Math.floor(v.t / 80));
    if (v.t % every === 0 && v.t < v.len - 70) v.rocks.push({ x: this.rand(-1, 1), y: -0.1, v: this.rand(0.010, 0.016) + v.t / 2.2e5, r: this.rand(0.07, 0.13), star: this.rng() < 0.3, seed: this.rng() });
    for (const r of v.rocks) {
      r.y += r.v;
      if (r.hit || Math.abs(r.y - 0.86) > 0.06 || Math.abs(r.x - v.x) > (r.star ? 0.2 : r.r + 0.07)) continue;
      r.hit = true;
      if (r.star) { v.stars++; this.add(500e3); this.emit('star'); }
      else { v.lives--; v.hurt = v.t; this.emit('crash'); }
    }
    v.rocks = v.rocks.filter((r) => r.y < 1.1 && !r.hit);
    if (v.lives > 0 && v.t < v.len) return;
    const won = v.lives > 0;
    const n = this.add((won ? 8e6 : 2e6) + v.stars * 500e3);
    if (won) { this.p.won++; this.trophy('meteor'); this.trophy('mission'); if (this.p.won >= 4) this.trophy('missions'); }
    this.emit(won ? 'missionWon' : 'missionLost', { x: T.CX, y: 500 });
    this.msg(won ? 'YOU MADE IT' : 'CRASH LANDING', short(n), { kind: won ? 'jackpot' : '', ticks: 130 });
    this.video = null;
    this.hold(v.b, 80, () => { this.eject(v.b); this.setSaver(6); });
  }

  // ---- bonus worlds ----
  enterWorld(name) {
    const def = WORLDS[name], p = this.p;
    p.lit[name] = false; p.count[name] = 0; p.visits[name]++;
    if (!this.demo && !this.save.unlocked[name]) { this.save.unlocked[name] = 1; this.emit('unlock', { world: name }); }
    this.balls = []; this.actors = []; this.shots = []; this.power.topsy = this.power.antigrav = 0;
    this.hush(true); this.setFlippers(T.TABLES[0].flippers);
    this.world = name === 'boss' ? 'arena' : name;
    this.w = { name, time: sec(def.secs), total: sec(def.secs), intro: 170, outro: 0, from: p.score, found: {}, caught: [], spawnIn: 0 };
    this.emit('world', { name });
    this.msg(def.name, def.hint, { kind: 'mission', ticks: 170, color: def.color });
    if (name === 'blocks') this.buildBlocks();
    if (name === 'boss') this.buildBoss();
  }

  dropIn() {
    const b = this.makeBall(T.CX, 610, this.rand(-160, 160), -650);
    this.emit('eject', { x: b.x, y: b.y });
  }

  stepWorld() {
    const w = this.w;
    if (w.intro) {
      if (--w.intro === 0) { this.dropIn(); this.after(70, () => this.w === w && !w.outro && this.dropIn()); w.spawnIn = 90; }
      return;
    }
    if (w.outro) {
      if (--w.outro === 0) this.leaveWorld();
      return;
    }
    if (this.balls.length < WORLDS[w.name].balls && w.spawnIn && --w.spawnIn === 0 && w.time > 60) this.dropIn();
    if (!w.spawnIn) w.spawnIn = 60;
    if (w.name === 'safari') this.stepSafari();
    if (w.name === 'boss') this.stepBoss();
    if (w.name === 'blocks') this.stepBlocks();
    w.time--;
    if (w.time > 0 && w.time <= 300 && w.time % 60 === 0) this.emit('tickdown', { n: w.time / 60 });
    if (w.time <= 0) this.endWorld(false);
  }

  endWorld(won) {
    const w = this.w;
    if (w.outro) return;
    w.outro = won ? 230 : 170; w.won = won;
    if (won) this.add(10e6, T.CX, 400, { big: true });
    this.balls = [];
    this.emit('worldEnd', { won });
    this.after(won ? 90 : 5, () => this.msg(won ? 'WORLD CONQUERED' : "TIME'S UP", `TOTAL ${short(this.p.score - w.from)}`, { kind: won ? 'jackpot' : '', ticks: 140 }));
  }

  leaveWorld() {
    this.w = null; this.actors = []; this.shots = []; this.blasts = [];
    if (this.only) { this.finish(); return; }
    this.world = 'space'; this.setTable();
    this.emit('home');
    this.eject(this.makeBall(this.tb.PORTAL.x, this.tb.PORTAL.y, 0, 0));
    this.setSaver(10);
    this.visitorAt = this.tick + sec(20);
  }

  // -- Block World --
  buildBlocks() {
    const level = this.p.visits.blocks;
    for (let r = 0; r < T.GRID.rows; r++) {
      for (let c = 0; c < T.GRID.cols; c++) {
        if (!T.blockFits(c, r)) continue;
        const core = r === 1 && c === 6, near = Math.abs(c - 6) <= 1 && r <= 2;
        const u = this.rng(), depth = 9 - r; // 0 at the bottom, where the ball starts
        let kind;
        if (core) kind = 'core';
        else if (near) kind = u < 0.5 ? 'gem' : 'ruby';
        else if (u < 0.15) continue; // a cave
        else if (u < 0.22) kind = 'tnt';
        else if (u < 0.25) kind = 'chest';
        else if (depth === 0) kind = 'grass';
        else if (depth <= 2) kind = u < 0.45 ? 'wood' : 'dirt';
        else if (u < 0.4) kind = 'coal';
        else if (u < 0.5) kind = 'iron';
        else if (depth > 4 && u < 0.6) kind = 'gold';
        else if (depth > 5 && u < 0.68) kind = 'ruby';
        else if (depth > 6 && u < 0.74) kind = 'gem';
        else kind = 'stone';
        this.actors.push({ type: 'block', kind, box: true, x: T.GRID.x + c * T.CELL + 20, y: T.GRID.y + r * T.CELL + 20, w: 19.5, h: 19.5, hp: BLOCKS[kind].hp + (level > 1 && kind === 'stone' ? 1 : 0), max: BLOCKS[kind].hp, e: 0.7, seed: this.rng(), born: this.tick + 30 + c * 3 + r * 7 });
      }
    }
  }

  stepBlocks() {
    if (this.actors.filter((a) => a.type === 'boomling').length < 2 && this.tick % 150 === 0) {
      const left = this.rng() < 0.5;
      this.actors.push({ type: 'boomling', x: left ? 40 : 560, y: this.rand(540, 620), r: 18, vx: left ? 55 : -55, vy: 0, hp: 1, e: 0.4, area: [35, 500, 565, 660], born: this.tick, fuse: 0 });
    }
  }

  // -- Monster Safari --
  spawnCreature(legendary) {
    const found = this.save.caught;
    const pool = [];
    for (const s of CREATURES) {
      if ((s.r === 3) !== !!legendary) continue;
      const weight = legendary ? 1 : RARITY[s.r].weight * (found[s.id] ? 1 : 1.8);
      pool.push([s, weight]);
    }
    let u = this.rng() * pool.reduce((n, [, w]) => n + w, 0);
    const species = (pool.find(([, w]) => (u -= w) < 0) ?? pool[0])[0];
    let x, y, tries = 0;
    do { x = this.rand(70, 530); y = this.rand(150, 610); } while (++tries < 20 && (this.actors.some((a) => Math.hypot(a.x - x, a.y - y) < 80) || T.TREES.some((t) => Math.hypot(t.x - x, t.y - y) < 80)));
    this.actors.push({
      type: 'creature', species, shiny: this.rng() < 1 / 20, x, y, r: legendary ? 40 : 25 + species.r * 3, hp: RARITY[species.r].hp, max: RARITY[species.r].hp,
      vx: this.rand(-50, 50), vy: this.rand(-30, 30), e: 0.8, area: [50, 130, 550, 640], born: this.tick, hop: this.rng() * 60, seed: this.rng(),
    });
    this.emit('appear', { x, y, legendary: !!legendary });
  }

  stepSafari() {
    const w = this.w, here = this.actors.filter((a) => a.type === 'creature');
    if (here.length < 5 && this.tick % 35 === 0) this.spawnCreature(false);
    if (w.caught.length >= 6 && !w.legend) { w.legend = true; this.spawnCreature(true); this.msg('A LEGENDARY', 'HAS APPEARED!', { kind: 'big', ticks: 130 }); w.time += sec(15); this.emit('legend'); }
    for (const a of here) {
      if (!a.orb) { if (this.rng() < 0.012) { a.vx = this.rand(-70, 70); a.vy = this.rand(-45, 45); } continue; }
      a.orb++;
      if (a.orb % 32 === 0 && a.orb < 100) this.emit('wobble', { x: a.x, y: a.y });
      if (a.orb < 110) continue;
      if (this.rng() < 0.12 && a.species.r) { a.orb = 0; a.soft = false; a.hp = 1; this.emit('escape', { x: a.x, y: a.y }); this.msg('IT BROKE FREE', a.species.name); continue; }
      a.gone = true;
      this.caught(a);
    }
  }

  caught(a) {
    const { species } = a, isNew = !this.save.caught[species.id];
    this.w.caught.push({ id: species.id, shiny: a.shiny });
    this.p.tally.caught++;
    if (!this.demo) {
      this.save.caught[species.id] = (this.save.caught[species.id] ?? 0) + 1;
      if (a.shiny) { this.save.shiny[species.id] = 1; this.trophy('shiny'); }
      const kinds = Object.keys(this.save.caught).length;
      this.trophy('catch1');
      if (kinds >= 12) this.trophy('catch12');
      if (kinds >= CREATURES.length) this.trophy('catchall');
      if (species.r === 3) this.trophy('legend');
    }
    const n = this.add(RARITY[species.r].pts * (a.shiny ? 5 : 1) * (isNew ? 2 : 1), a.x, a.y, { big: true });
    this.emit('caught', { x: a.x, y: a.y, species, shiny: a.shiny, isNew });
    this.msg(species.name, `${a.shiny ? 'SHINY! ' : isNew ? 'NEW! ' : 'CAUGHT! '}${short(n)}`, { ticks: 90, creature: species, shiny: a.shiny });
    if (species.r === 3) this.endWorld(true);
  }

  // -- the Mothership --
  buildBoss() {
    const level = this.p.bossLevel;
    this.boss = { type: 'boss', x: T.CX, y: 215, r: 62, hp: 8 + level * 3, max: 8 + level * 3, e: 0.9, born: this.tick, level, hurt: -99 };
    this.actors.push(this.boss);
    this.raiseShields(4 + level);
  }

  raiseShields(n) {
    for (let i = 0; i < n; i++) this.actors.push({ type: 'shield', x: 0, y: 0, r: 17, hp: 1, e: 0.8, a: i / n * Math.PI * 2, born: this.tick });
    this.emit('shields');
  }
  get shields() { return this.actors.filter((a) => a.type === 'shield' && !a.gone).length; }

  stepBoss() {
    const b = this.boss, t = this.tick - b.born;
    if (b.dying) {
      if (b.dying % 9 === 0) this.blasts.push({ x: b.x + this.rand(-70, 70), y: b.y + this.rand(-50, 50), R: 60, t: 1, show: true });
      if (++b.dying > 110) { b.gone = true; this.emit('bigbang', { x: b.x, y: b.y }); this.endWorld(true); }
      return;
    }
    if (this.tick % Math.max(50, 100 - b.level * 15) === 0) {
      this.actors.push({ type: 'bolt', x: b.x + this.rand(-30, 30), y: b.y + 55, r: 10, vx: this.rand(-60, 60), vy: 190, hp: 1, e: 0.9, born: t });
      this.emit('bolt', { x: b.x, y: b.y + 50 });
    }
  }

  bossHit(b, a, speed) {
    if (a.dying) return;
    if (this.shields) { this.emit('clang', { x: b.x, y: b.y, speed }); this.add(50e3, b.x, b.y); return; }
    a.hp--; a.hurt = this.tick;
    this.add(1.5e6, b.x, b.y, { big: true });
    this.emit('bossHit', { x: b.x, y: b.y, hp: a.hp, max: a.max });
    if (a.hp === Math.floor(a.max / 2)) { this.raiseShields(3); this.msg('SHIELDS UP', 'BREAK THEM AGAIN'); }
    if (a.hp > 0) return;
    a.dying = 1;
    this.clearActors(['shield', 'bolt']);
    this.p.bossLevel++;
    this.add(25e6, a.x, a.y, { big: true });
    this.emit('bossDead', { x: a.x, y: a.y }); this.trophy('boss');
    this.msg('MOTHERSHIP DOWN', '25M', { kind: 'big', ticks: 170 });
  }

  // ---- things on the table ----
  meet(b, a) {
    if (a.born > this.tick || b.inLane) return;
    const h = a.box ? touchingBox(b, a.x, a.y, a.w, a.h) : this.touchRound(b, a);
    if (!h) return;
    const { nx, ny, pen } = h;
    if (a.type === 'gem') { this.takeGem(a); return; }
    if (a.hap && this.tick < (b.sureUntil ?? 0) && a.type !== 'train') return; // nothing gets in the way of a ball just back in play
    if (a.type === 'train' && (b.vy < -150 || this.tick < (b.sureUntil ?? 0))) { a.hap.hit(a, b, 500); return; } // from below it ploughs through, not back down the drain
    if (a.hap) { const v = bounce(b, nx, ny, pen, a.e, 0, 0, 0); if (v > 35 || a.type === 'arm') a.hap.hit(a, b, v); return; }
    if (this.power.fire && a.type !== 'boss' && a.type !== 'creature' && a.kind !== 'core') { this.damage(a, 9, b); return; }
    const speed = bounce(b, nx, ny, pen, a.e, 0, 0, 0);
    if (speed < 35) return;
    if (a.type === 'boss') { this.bossHit(b, a, speed); return; }
    if (a.type === 'creature') { a.vx = -nx * 140; a.vy = -ny * 140; }
    if (a.type === 'boomling' && !a.fuse) { a.fuse = 38; a.vx = -nx * 200; a.vy = Math.min(-300, -ny * 420); a.area = null; this.emit('fuse', { x: a.x, y: a.y }); this.add(200e3, a.x, a.y); return; }
    this.damage(a, 1, b);
  }

  touchRound(b, a) {
    const dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r;
    if (dx > m || dx < -m || dy > m || dy < -m) return null;
    const d = Math.sqrt(dx * dx + dy * dy) || 1e-6, pen = m - d;
    return pen > 0 ? { nx: dx / d, ny: dy / d, pen } : null;
  }

  damage(a, n, by) {
    if (a.gone || a.soft) return;
    if (a.hap) { a.hap.hit(a, by, 500); return; }
    a.hp -= n; a.hurt = this.tick;
    if (a.type === 'boss') { a.hp += n; this.bossHit(by ?? a, a, 500); return; }
    if (a.type === 'creature') {
      this.emit('bonk', { x: a.x, y: a.y, hp: a.hp });
      this.add(200e3, a.x, a.y);
      if (a.hp <= 0) { a.soft = true; a.orb = 1; a.vx = a.vy = 0; this.emit('orb', { x: a.x, y: a.y }); }
      return;
    }
    if (a.type === 'boomling') { if (!a.fuse) a.fuse = 12; return; }
    if (a.hp > 0) { this.emit('crack', { x: a.x, y: a.y, kind: a.kind }); return; }
    a.gone = true;
    const { x, y } = a;
    if (a.type === 'block') this.broke(a);
    else if (a.type === 'asteroid') {
      this.emit('boom', { x, y, size: a.r / 22, color: '#ff9a3c' }); this.missionPoint(1, a);
      if (a.r > 18 && this.mission) for (const s of [-1, 1]) this.actors.push({ ...a, gone: false, hp: 1, r: a.r * 0.6, vx: s * 90, vy: this.rand(-60, 60), x: x + s * 12, born: this.tick + 6, seed: this.rng() });
    } else if (a.type === 'alien') { this.emit('boom', { x, y, size: 0.8, color: '#7dff5c' }); this.missionPoint(1, a); }
    else if (a.type === 'shield') { this.emit('boom', { x, y, size: 1, color: '#5ce1ff' }); this.add(1e6, x, y); if (!this.shields) this.msg('SHIELDS DOWN', 'HIT THE MOTHERSHIP', { color: '#ff4d6d' }); }
    else if (a.type === 'bolt') { this.emit('boom', { x, y, size: 0.5, color: '#ff4d6d' }); this.add(200e3, x, y); }
    else if (a.type === 'visitor') this.startMystery(a);
  }

  broke(a) {
    const def = BLOCKS[a.kind], w = this.w;
    this.p.tally.blocks++;
    this.emit('break', { x: a.x, y: a.y, kind: a.kind, color: def.c });
    this.add(def.pts, a.x, a.y, { big: def.pts > 5e5 });
    if (this.blasting !== undefined && ++this.blasting >= 12) this.trophy('tnt');
    if (!w) return;
    if (['coal', 'iron', 'gold', 'ruby', 'gem'].includes(a.kind)) w.found[a.kind] = (w.found[a.kind] ?? 0) + 1;
    if (a.kind === 'tnt') this.blasts.push({ x: a.x, y: a.y, R: 85, t: 14 });
    if (a.kind === 'chest') {
      if (this.rng() < 0.5) { w.time += sec(8); this.msg('TREASURE', '+8 SECONDS'); } else { this.power.fire = sec(8); this.emit('power', { kind: 'fire', x: a.x, y: a.y }); this.msg('TREASURE', 'FIREBALL!'); }
    }
    if (a.kind === 'core') { this.trophy('core'); this.emit('bigbang', { x: a.x, y: a.y }); for (const o of this.actors) if (o.type === 'block' && !o.gone) this.after(5 + Math.hypot(o.x - a.x, o.y - a.y) / 9 | 0, () => { if (!o.gone && this.w) { o.gone = true; this.broke({ ...o, kind: o.kind === 'tnt' ? 'stone' : o.kind }); } }); this.endWorld(true); }
  }

  clearActors(types) { for (const a of this.actors) if (types.includes(a.type) && !a.gone) { a.gone = true; this.emit('poof', { x: a.x, y: a.y }); } }

  stepActors() {
    const dt = 1 / 60;
    for (const a of this.actors) {
      if (a.type === 'hole') { if (this.tick > a.until && !this.balls.some((b) => b.swirl && b.swirl.t < 2)) { a.gone = true; this.emit('holeEnd', { x: a.x, y: a.y }); } }
      else if (a.type === 'shield') {
        a.a += 1.1 * dt;
        const grow = Math.min(1, (this.tick - a.born) / 50);
        a.x = this.boss.x + Math.cos(a.a) * 112 * grow; a.y = this.boss.y + Math.sin(a.a) * 88 * grow;
      } else if (a.type === 'boss') { a.x = T.CX + Math.sin((this.tick - a.born) / (110 - Math.min(40, a.level * 12))) * (a.dying ? 0 : 150); if (a.dying) a.x = a.dx ??= a.x; else a.dx = a.x; a.y = 215 + Math.sin(this.tick / 47) * 22; }
      else if (a.type === 'alien') { const t = (this.tick - a.born) / 60; a.x = a.ox + Math.sin(t * 0.9) * 75; }
      else if (a.vx !== undefined && !a.orb) {
        a.x += a.vx * dt; a.y += a.vy * dt;
        if (a.va) a.a += a.va * dt;
        if (a.area) {
          const [x0, y0, x1, y1] = a.area;
          if (a.x < x0) { a.x = x0; a.vx = Math.abs(a.vx); } if (a.x > x1) { a.x = x1; a.vx = -Math.abs(a.vx); }
          if (a.y < y0) { a.y = y0; a.vy = Math.abs(a.vy); } if (a.y > y1) { a.y = y1; a.vy = -Math.abs(a.vy); }
        }
        if (a.type === 'creature') {
          a.vx *= 0.985; a.vy *= 0.985;
          for (const t of T.TREES) { const d = Math.hypot(a.x - t.x, a.y - t.y) || 1, m = t.r + a.r; if (d < m) { a.x = t.x + (a.x - t.x) / d * m; a.y = t.y + (a.y - t.y) / d * m; } }
        }
        if (a.fuse && --a.fuse === 0) { a.gone = true; this.blasts.push({ x: a.x, y: a.y, R: 105, t: 1 }); }
        if (a.type === 'bolt' && a.y > 700) a.gone = true;
        if (a.type === 'visitor' && (a.x < -60 || a.x > 660)) a.gone = true;
        if (a.type === 'gem' && this.tick - a.born > sec(14)) { a.gone = true; this.emit('poof', { x: a.x, y: a.y }); }
      }
    }
    if (this.actors.some((a) => a.gone)) this.actors = this.actors.filter((a) => !a.gone);
  }

  stepBlasts() {
    if (!this.blasts.length) { this.blasting = undefined; return; }
    this.blasting ??= 0;
    for (const b of this.blasts) {
      if (--b.t > 0) continue;
      b.done = true;
      this.emit('boom', { x: b.x, y: b.y, size: b.R / 45, color: '#ffb03c', loud: true });
      if (b.show) continue;
      for (const a of [...this.actors]) if (a !== this.boss && a.type !== 'gem' && Math.hypot(a.x - b.x, a.y - b.y) < b.R + 12) this.damage(a, 2, a);
      for (const o of this.balls) { const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < b.R + 30 && !o.held && !o.rail) { o.vx += dx / d * 260; o.vy += dy / d * 260; } }
    }
    this.blasts = this.blasts.filter((b) => !b.done);
  }

  // ---- lasers ----
  fire(f) {
    if (!this.power.laser) return;
    const { x, y } = f.tip;
    this.shots.push({ x, y: y - 14 });
    this.emit('laser', { x, y });
  }

  stepShots() {
    for (const s of this.shots) {
      for (let i = 0; i < 4 && !s.gone; i++) {
        s.y -= 7;
        const a = this.actors.find((o) => !o.gone && !o.soft && o.type !== 'gem' && !(o.born > this.tick) && Math.abs(o.x - s.x) < (o.w ?? o.r) + 3 && Math.abs(o.y - s.y) < (o.h ?? o.r) + 6);
        if (a) { this.damage(a, 1, { x: s.x, y: s.y }); s.gone = true; }
        else if (this.world === 'space' && s.y < this.tb.DOOR_Y + 6 && s.y > this.tb.DOOR_Y - 8) { const d = this.tb.DOOR.findIndex((x, k) => this.door[k] && Math.abs(x - s.x) < 14); if (d >= 0) { this.knockDoor(d, s); s.gone = true; } }
        if (s.y < 20) s.gone = true;
      }
      if (s.gone) this.emit('zap', { x: s.x, y: s.y });
    }
    this.shots = this.shots.filter((s) => !s.gone);
  }

  // ---- power-ups, visitors and the mystery reels ----
  dropGem() {
    if (this.world !== 'space' || this.wizard || this.actors.some((a) => a.type === 'gem')) return;
    const kind = this.pick(Object.keys(POWERS).filter((k) => k !== 'antigrav' && (k !== 'storm' || this.rng() < 0.4)));
    this.actors.push({ type: 'gem', kind, x: this.rand(150, 450), y: this.rand(570, 650), r: 20, vx: this.rand(-40, 40), vy: 0, area: [110, 560, 490, 660], hp: 1, born: this.tick });
    this.emit('gem', { kind });
  }

  takeGem(a) { if (a.gone) return; a.gone = true; this.usePower(a.kind, a.x, a.y); }

  usePower(kind, x, y) {
    const def = POWERS[kind];
    if (this.stormy) { // kept for when the storm has blown over
      if (this.p.owed.length < 3) this.p.owed.push(kind);
      this.add(500e3, x, y); this.msg(def.name, 'SAVED FOR LATER', { ticks: 70, color: def.c }); return;
    }
    this.emit('power', { kind, x, y });
    this.add(500e3, x, y);
    this.msg(def.name, def.hint ?? '', { ticks: 100, color: def.c });
    if (kind === 'topsy') this.view = this.view === 'upside' ? 'mirror' : 'upside';
    if (kind === 'antigrav') { this.setSaver(def.secs + 4); this.trophy('antigrav'); if (this.hole) this.hole.until = 0; }
    if (kind === 'storm') { this.startStorm(); return; }
    if (kind in this.power) this.power[kind] = sec(def.secs);
    else if (kind === 'saver') this.setSaver(def.secs);
    else if (kind === 'multi') { if (this.balls.length < 5) { this.newLaneBall(true); this.setSaver(8); } }
    else if (kind === 'bomb') {
      this.emit('boom', { x, y, size: 4, color: '#ffe23c', loud: true });
      for (const o of [...this.actors]) if (o.type !== 'gem') this.damage(o, 3, o);
      if (this.world === 'space') { this.door = [false, false, false]; for (const [bank, list] of [['bankL', this.tb.BANK_L], ['bankR', this.tb.BANK_R]]) list.forEach((t, i) => { if (!this.p[bank][i]) this.after(8 + i * 6, () => this.bankHit(bank, i, t.x, t.y)); }); }
    }
  }

  stepVisitors(running) {
    if (this.mystery) {
      const m = this.mystery;
      if (++m.t === 40 || m.t === 65 || m.t === 95) this.emit('reel', { n: m.t === 40 ? 0 : m.t === 65 ? 1 : 2 });
      if (m.t < 120) return;
      this.mystery = null;
      if (POWERS[m.prize]) this.usePower(m.prize, T.CX, 600);
      else if (m.prize === 'cash') { const n = this.add(8e6, T.CX, 600, { big: true }); this.emit('jackpot', { x: T.CX, y: 600 }); this.msg('JACKPOT', short(n), { kind: 'jackpot' }); }
      else if (m.prize === 'lock') { this.p.lockLit = true; this.msg('LOCK IS LIT', 'SHOOT THE PORTAL'); }
      return;
    }
    if (this.p.owed.length && running && !this.stormy && !this.wizard && !this.mission && !this.power.antigrav && !this.haps.length && this.tick > (this.owedAt ?? 0)) { this.owedAt = this.tick + sec(3); this.usePower(this.p.owed.shift(), T.CX, 600); }
    if (running && !this.wizard && !this.stormy && !this.power.antigrav && this.tick > this.holeAt) { this.holeAt = this.tick + sec(this.rand(45, 75)); this.openHole(); }
    if (!running || this.mission || this.multi || this.wizard || this.stormy || this.tick < this.visitorAt) return;
    this.visitorAt = this.tick + sec(this.rand(35, 55));
    const left = this.rng() < 0.5;
    this.actors.push({ type: 'visitor', kind: this.december ? 'santa' : 'ufo', x: left ? -40 : 640, y: this.rand(560, 630), r: 28, vx: left ? 95 : -95, vy: 0, hp: 1, e: 0.7, born: this.tick });
    this.emit('visitor', { kind: this.december ? 'santa' : 'ufo' });
  }

  startMystery(a) {
    this.emit('boom', { x: a.x, y: a.y, size: 1.6, color: a.kind === 'santa' ? '#ff4d4d' : '#7dff5c', loud: true });
    if (a.kind === 'santa') { this.trophy('santa'); this.emit('presents', { x: a.x, y: a.y }); }
    this.add(2e6, a.x, a.y, { big: true });
    this.mystery = { t: 0, prize: this.pick(['fire', 'double', 'laser', 'multi', 'saver', 'bomb', 'topsy', 'storm', 'cash', 'cash', this.multi || this.p.lockLit ? 'cash' : 'lock']) };
    this.emit('mystery', { prize: this.mystery.prize });
  }

  // ---- sensors: lanes, orbits, ramps, portal, kickbacks ----
  sensors(b) {
    const p = this.p;
    if (b.inLane) {
      // out once it is past the gate, or has dropped through it on a gentle launch
      const past = b.y < T.ARC.y && b.x < 470 && Math.atan2(b.y - T.ARC.y, b.x - T.ARC.x) < T.GATE_CLEAR;
      if (past || (b.x - T.ARC.x) ** 2 + (b.y - T.ARC.y) ** 2 < 258 * 258) {
        b.inLane = false; b.fresh = true; b.sureUntil = this.tick + 90;
        if (this.saverReady && !this.w) { this.saverReady = false; this.setSaver(this.opts.longSaver ? 40 : Math.max(6, 18 - 2.5 * this.p.level)); }
      }
      return;
    }
    // the way out at the sides
    if (b.y > 850 && b.vy > 0 && this.saver >= 0) {
      const side = b.x < 52 ? 0 : b.x > 548 && b.x < 594 ? 1 : -1;
      if (side >= 0 && (p.kick[side] || this.w) && !this.tilted) {
        if (!this.w) p.kick[side] = false;
        b.vy = -1280; b.vx = 0; b.x = side ? 569 : 32;
        this.emit('kickback', { x: b.x, y: b.y });
        this.add(100e3, b.x, b.y - 60);
        return;
      }
    }
    if (this.world !== 'space') return;
    if (b.y < 142 && b.y > 112) {
      const i = T.NOVA.findIndex((n) => Math.abs(b.x - n.x) < 20);
      if (i >= 0 && b.lane !== i) { b.lane = i; this.rollover(i, b); }
    } else b.lane = -1;
    if (b.x < 60 && (b.py - T.SPINNER.y) * (b.y - T.SPINNER.y) < 0 && Math.abs(b.vy) > 90) { this.spin.v = Math.max(this.spin.v, Math.min(26, Math.abs(b.vy) / 42)); }
    if (this.tick - b.orbitAt > 50) {
      if (Math.hypot(b.x - SENSE_L[0], b.y - SENSE_L[1]) < 30 && b.vx > 60 && b.vy < 0) { b.orbitAt = this.tick; this.shot('orbitL', b); }
      else if (Math.hypot(b.x - SENSE_R[0], b.y - SENSE_R[1]) < 30 && b.vx < -60 && b.vy < 0) { b.orbitAt = this.tick; this.shot('orbitR', b); }
    }
    for (let i = 0; i < 2; i++) {
      const m = this.tb.RAMP_MOUTHS[i];
      if (Math.abs(b.x - m.x) < 25 && b.y < 460 && b.y > 430 && b.vy < 0) { b.rail = { i, s: 2, v: -b.vy, made: false }; this.emit('rampIn', { x: m.x, y: 455 }); return; }
    }
    if (Math.abs(b.x - this.tb.PORTAL.x) < 36 && b.y > this.tb.PORTAL.y - 26 && b.y < this.tb.PORTAL.y + 18) {
      if (this.stormy) { b.vy = 420; b.vx = this.rand(-90, 90); b.y = this.tb.PORTAL.y + 20; this.add(250e3, b.x, b.y); } else this.enterPortal(b);
    }
  }

  rollover(i, b) {
    const p = this.p;
    if (this.skill && b.fresh) {
      const hit = i === this.skill.lane;
      this.skill = null;
      if (hit) {
        const n = this.add(3e6, b.x, b.y, { big: true });
        this.emit('skill', { x: b.x, y: b.y }); this.trophy('skill');
        this.msg('SKILL SHOT', short(n), { kind: 'jackpot', ticks: 110 });
      }
    }
    this.emit('roll', { i, fresh: !p.nova[i] });
    this.add(p.nova[i] ? 25e3 : 100e3, b.x, b.y);
    p.nova[i] = true;
    if (!p.nova.every(Boolean)) return;
    p.nova = [false, false, false, false];
    p.bonusX = Math.min(10, p.bonusX + 1);
    this.add(1e6, T.CX, 170, { big: true });
    this.emit('nova');
    this.msg(`BONUS ${p.bonusX}X`, 'N O V A', { ticks: 90 });
    this.dropGem();
  }

  stepSpinner() {
    const s = this.spin, before = Math.floor(s.a / Math.PI);
    s.a += s.v / 20; s.v *= 0.982;
    if (s.v < 0.4) s.v = 0;
    for (let n = Math.floor(s.a / Math.PI) - before; n > 0; n--) {
      this.p.spins++;
      this.add(20e3, T.SPINNER.x, T.SPINNER.y);
      this.emit('spin', { v: s.v });
      if (this.p.spins >= 100) this.trophy('spin');
      if (this.mission?.id === 'warp') this.missionPoint(1);
    }
  }

  // ---- looking after the balls ----
  stepBalls() {
    for (const b of [...this.balls]) {
      if (b.held) { if (b.held < 1e8 && --b.held === 0) { b.hidden = false; const f = b.then; b.then = null; f?.(); } continue; }
      if (b.auto && b.inLane && b.y > T.PLUNGER_Y - 14 && --b.auto === 0) { b.vy = -this.rand(1480, 1640); this.emit('launch', { power: 0.8, auto: true }); }
      // a ball that has stopped where no flipper can reach it gets a shove
      const slow = Math.hypot(b.vx, b.vy) < 25 && !b.inLane && !b.rail && !b.swirl;
      const cradled = b.grabbed || b.flat || this.flips.some((f) => f.on && Math.abs(b.y - f.py) < 96);
      b.still = slow && !cradled ? b.still + 1 : 0;
      if (b.still > 75) { b.still = 0; b.vx += this.rand(-260, 260); b.vy += this.rand(150, 320) * (this.power.antigrav ? 1.5 : -1); this.emit('shove', { x: b.x, y: b.y }); }
      if (!(b.x > -40 && b.x < 700 && b.y > -40 && b.y < 1200)) { b.x = T.CX; b.y = 600; b.vx = b.vy = 0; b.lost = (b.lost ?? 0) + 1; this.escaped = (this.escaped ?? 0) + 1; }
      if (b.y > 1012 && !b.inLane) this.drained(b);
    }
    // everyone off but one: multiball is over
    if (this.balls.length === 1 && this.balls[0].mini && !this.storm) { this.balls[0].mini = false; this.balls[0].r = BALL_R; }
    if (this.multi && this.balls.length <= 1 && !this.saver && !this.storm && !this.later.length) { this.multi = null; this.emit('multiEnd'); }
  }

  drained(b) {
    if (!this.w && !this.tilted) for (const h of this.haps) if (h.drained?.(b)) return;
    if (this.w) { this.balls.splice(this.balls.indexOf(b), 1); this.emit('lost', { x: b.x }); return; }
    if ((this.storm || b.mini) && this.balls.length > 1) { // plenty more where that came from
      this.balls.splice(this.balls.indexOf(b), 1);
      this.add(50e3, b.x, 985);
      return;
    }
    if (this.saver > 0 && !this.tilted) {
      this.balls.splice(this.balls.indexOf(b), 1);
      if (this.balls.length < 6) this.newLaneBall(true);
      this.emit('saved');
      if (!this.multi && !this.wizard) { this.saver = Math.min(this.saver, 30); this.msg('BALL SAVED', '', { ticks: 70, color: '#5cc8ff' }); }
      return;
    }
    if (this.balls.length === 1 && !this.gasped && !this.tilted && b.x > 80 && b.x < 520 && this.rng() < 0.3) {
      this.gasped = true;
      this.gasp = { b, t: 100, hits: 0, need: 7 };
      b.x = T.CX; b.y = 965; b.vx = b.vy = 0;
      this.emit('gasp');
      this.msg('MASH TO SAVE!', '', { kind: 'big', ticks: 100 });
      return;
    }
    this.balls.splice(this.balls.indexOf(b), 1);
    this.emit('drain', { x: b.x });
  }

  /** The ball hangs on the edge: tap the flippers fast enough to throw it back. */
  stepGasp(tap) {
    const g = this.gasp;
    if (tap) { g.hits++; this.emit('mash', { n: g.hits }); }
    if (g.hits >= g.need) {
      this.gasp = null;
      g.b.y = 890; g.b.vy = -1350; g.b.vx = this.rand(-60, 60);
      this.add(1e6, T.CX, 850, { big: true });
      this.emit('gaspSaved', { x: T.CX, y: 900 }); this.trophy('gasp');
      this.msg('NOT TODAY!', 'SAVED', { kind: 'big', ticks: 110 });
      this.setSaver(3);
    } else if (--g.t <= 0) { this.gasp = null; g.b.y = 1100; this.balls = []; this.emit('drain', { x: T.CX }); }
  }

  checkDrained() {
    if (this.balls.length || this.w || this.phase !== 'play' || this.later.length && (this.multi || this.wizard)) return;
    this.endBall();
  }

  endBall() {
    const p = this.p, t = p.tally;
    this.haps = [];
    if (this.mission) { this.mission = null; }
    this.multi = null; this.wizard = null; this.mystery = null; this.storm = null;
    for (const k in this.power) this.power[k] = 0;
    this.actors = []; this.shots = [];
    const lines = [['RAMPS', t.ramps, 250e3], ['ORBITS', t.orbits, 200e3], ['BUMPERS', t.bumps, 20e3], ['BLOCKS', t.blocks, 30e3], ['CREATURES', t.caught, 1e6]].filter((l) => l[1]);
    const base = lines.reduce((n, [, c, v]) => n + c * v, 0);
    this.phase = 'bonus';
    this.bonus = { t: 0, lines: this.tilted ? [] : lines, base, x: p.bonusX, total: this.tilted ? 0 : base * p.bonusX, shown: -1 };
    this.emit('endBall');
  }

  stepBonus(skip) {
    const b = this.bonus;
    b.t += skip || b.hurry ? 6 : 1;
    if (skip) b.hurry = true;
    const line = Math.floor((b.t - 30) / 28);
    while (b.shown < line && b.shown < b.lines.length) { b.shown++; if (b.shown < b.lines.length) this.emit('bonusLine', { i: b.shown }); else if (b.total) { this.add(b.total); this.emit('bonusTotal', { n: b.total }); } }
    if (b.t < 30 + b.lines.length * 28 + (b.total ? 110 : 40)) return;
    this.nextBall();
  }

  nextBall() {
    const p = this.p;
    if (p.extra > 0) { p.extra--; this.startBall(); this.msg('SHOOT AGAIN', this.players.length > 1 ? `PLAYER ${this.cur + 1}` : '', { ticks: 120 }); return; }
    p.ball++;
    if (this.cur + 1 < this.players.length) this.cur++; else this.cur = 0;
    if (this.p.ball > this.balls3) { this.finish(); return; }
    this.startBall();
  }

  finish() {
    if (this.phase === 'ended') return;
    this.phase = 'ended'; this.over = true; this.balls = [];
    this.emit('gameover');
  }

  // ---- for the screen and speakers ----
  /** Which shots are lit, and in what colour. */
  lamps() {
    const p = this.p, out = {};
    if (this.w) return out;
    if (this.wizard) { for (const s of [...SHOTS, 'portal']) out[s] = '#ffffff'; return out; }
    if (this.multi) { for (const s of this.multi.lit) out[s] = '#ff3c6a'; if (this.multi.super) out.portal = '#ffe23c'; return out; }
    if (this.mission?.id === 'comet') out[this.mission.target] = '#5ce1ff';
    if (this.mission?.id === 'warp') for (const s of SHOTS) out[s] = '#b48cff';
    if (this.wizardLit) out.portal = '#ffffff';
    else if (p.lockLit) out.portal = '#5cff9a';
    else if (!this.mission) { const w = ['blocks', 'safari', 'boss'].find((k) => p.lit[k]); out.portal = w ? WORLDS[w].color : this.door.some(Boolean) ? undefined : '#c86aff'; }
    return out;
  }

  get music() {
    if (this.over) return 'over';
    for (const h of this.haps) { if (h.id === 'fight') return 'fight'; if (h.id === 'space' || h.ride) return 'deep'; }
    if (this.video) return 'video';
    if (this.w) return this.w.outro ? 'win' : this.w.name;
    if (this.wizard) return 'wizard';
    if (this.stormy) return 'wizard';
    if (this.multi) return 'multi';
    if (this.phase === 'bonus') return 'bonus';
    if (this.mission) return 'mission';
    const h = this.haps.find((o) => !o.def.light || o.id === 'dimension'); if (h) return ['muncher', 'pong', 'blocks', 'breakout'].includes(h.id) || h.id === 'dimension' ? 'chip' : 'chase';
    return this.waiting && !this.demo ? 'ready' : 'main';
  }
  /** 0 to 1: how well things are going, which fills out the music. */
  get heat() { return Math.min(1, (this.tick - this.comboAt < sec(8) ? this.combo * 0.2 : 0) + (this.p.lit.blocks || this.p.lit.safari || this.p.lit.boss || this.p.lockLit ? 0.4 : 0) + (this.power.fire || this.power.double || this.power.laser ? 0.3 : 0) + Math.min(0.3, this.p.tally.ramps * 0.06)); }

  /** What to go for next, for the display. */
  hints() {
    const p = this.p, out = [];
    if (this.wizardLit) return ['SUPERNOVA IS READY'];
    if (p.lockLit) out.push(p.multis || p.locks ? 'PORTAL LOCKS A BALL' : 'PORTAL: LOCK BALL 1');
    for (const w of ['blocks', 'safari', 'boss']) if (p.lit[w]) out.push(`PORTAL: ${WORLDS[w].name}`);
    if (out.length) return out;
    const left = (w) => this.need(w) - p.count[w];
    const s = (n, one) => `${n} MORE ${one}${n === 1 ? '' : 'S'}`;
    out.push(`${s(left('safari'), 'RAMP')} = SAFARI`, `${s(left('boss'), 'BUMP')} = BOSS`, 'LEFT TARGETS = BLOCK WORLD', 'RIGHT TARGETS = MULTIBALL', 'SMASH THE DOOR = MISSION');
    return out;
  }
}

/** A computer player: for the title screen, and for testing thousands of games. */
export class Bot {
  constructor(rng = Math.random, skill = 0.8) { this.rng = rng; this.skill = skill; this.hold = [0, 0]; this.wait = 40; }
  input(g) {
    const out = { left: false, right: false };
    if (g.waiting) { if (--this.wait <= 0) { this.wait = 40; out.launch = 0.55 + this.rng() * 0.4; } return out; }
    if (g.video) {
      const v = g.video, near = v.rocks.filter((r) => !r.star && r.y > 0.3 && r.y < 0.9 && Math.abs(r.x - v.x) < 0.28).sort((a, b) => b.y - a.y)[0];
      if (near) out[(near.x > v.x && v.x > -0.9) || v.x > 0.9 ? 'left' : 'right'] = true;
      return out;
    }
    if (g.gasp || g.haps.some((h) => h.held)) { out.left = g.tick % 12 < 6; return out; }
    const h = g.haps.find((o) => o.full);
    if (h?.id === 'fight') { if (this.hold[0] > 0) { this.hold[0]--; out[this.side] = true; } else if (this.rng() < 0.06) { this.hold[0] = 4; this.side = this.rng() < 0.55 ? 'left' : 'right'; } return out; }
    if (h?.id === 'freeze') { if (Math.abs(h.aim.a) < 0.3 && h.aim.t > 40) out.right = true; return out; }
    if (h?.ride) { const o = h.ride.things[0]; if (o) { const d = ((o.a - h.ride.a) % 6.283 + 9.425) % 6.283 - 3.1416; if (Math.abs(d) > 0.1) out[(d > 0) !== !!o.bad ? 'left' : 'right'] = true; } return out; }
    if (h?.id === 'space') { for (const [f, k] of [[h.L, 'left'], [h.R, 'right']]) if (this.hold[f.side > 0 ? 0 : 1]-- > 0) out[k] = true; else if (h.b.vy > 0 && h.b.y > 1500 && (h.b.x - f.px) * f.side > 20 && (h.b.x - f.px) * f.side < 175) this.hold[f.side > 0 ? 0 : 1] = 12; return out; }
    if (h?.id === 'breakout') { for (const [i, f] of [h.L, h.R].entries()) if (this.hold[i]-- > 0) out[i ? 'right' : 'left'] = true; else if (h.balls.some((b) => { const along = (b.x - f.px) * f.side; return b.vy > 0 && along > 25 && along < 165 && b.y + b.vy * 0.04 > f.py + along * 0.53 - 22 && b.y < f.py + 90; }) && this.rng() < this.skill) this.hold[i] = 9; return out; }
    for (const side of [0, 1]) {
      if (this.hold[side] > 40) this.hold[side] = 0;
      if (this.hold[side] > 0) { this.hold[side]--; out[side ? 'right' : 'left'] = true; continue; }
      if (this.hold[side] < 0) { this.hold[side]++; continue; }
      const f = side ? g.R : g.L;
      for (const b of g.balls) {
        if (b.inLane || b.held || b.rail || b.y < f.py - 76 || b.vy < -100) continue;
        const along = (b.x - f.px) * f.side + b.vx * f.side * 0.04;
        const line = f.py + Math.max(0, along) * 0.53 - 20;
        if (along > 28 && along < 100 && b.y + b.vy * 0.045 > line && this.rng() < this.skill) { this.hold[side] = 10 + Math.floor(this.rng() * 8); break; }
      }
      if (this.hold[side] > 0) out[side ? 'right' : 'left'] = true; else if (this.rng() > 0.995) this.hold[side] = -6;
    }
    return out;
  }
}
