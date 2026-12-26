// The tables: where everything is. All share the outer wall, the plunger lane, the
// orbits and the N O V A lanes. The five main tables (TABLES) differ in where the ramps,
// portal, bumpers, targets and flippers are; the bonus worlds have an upper half each.
import { seg, arc, circ, poly, Rail } from './physics.js';

export const W = 640, H = 1000;
export const CX = 300;            // the middle of the playfield (the plunger lane is to its right)
export const LANE_X = 614;
export const PLUNGER_Y = 930;
export const ARC = { x: 320, y: 320, R: 312 };
const D = Math.PI / 180;

const polar = (R, deg) => [ARC.x + R * Math.cos(deg * D), ARC.y + R * Math.sin(deg * D)];
const mirror = ([x, y]) => [600 - x, y];

// the one-way gate out of the plunger lane: a spiral from the lane's inner wall to
// the outer one, which also carries a ball round from the right orbit
export const GATE = [];
for (let i = 0; i <= 9; i++) GATE.push(polar(276 + 33 * i / 9, -35 - 27 * i / 9));
export const GATE_CLEAR = -64 * D;

const slings = (dy) => [
  { side: 0, a: [104, 690 + dy], b: [104, 776 + dy], c: [172, 808 + dy] },
  { side: 1, a: [496, 690 + dy], b: [496, 776 + dy], c: [428, 808 + dy] },
];

/** Walls, inlanes and slingshots; dy moves the bottom of the table up or down. */
const common = (dy = 0) => [
  // outer wall
  seg(8, 320, 8, 1040, { hit: 'wall' }),
  seg(632, 320, 632, 1040, { hit: 'wall', e: 0.15 }),
  arc(ARC.x, ARC.y, ARC.R, -180 * D, 0, { hit: 'wall', e: 0.12 }),
  // plunger lane
  seg(596, 320, 596, 1040, { hit: 'wall' }),
  arc(ARC.x, ARC.y, 276, -35 * D, 0, { hit: 'wall', e: 0.12 }),
  ...poly(GATE, { hit: 'gate', gate: true, e: 0.12 }),
  seg(596, PLUNGER_Y + 14, 632, PLUNGER_Y + 14, { hit: 'plunger', e: 0.1 }),
  // inlanes and outlanes
  ...poly([[58, 722 + dy], [58, 800 + dy], [188, 861 + dy]], { hit: 'rail', e: 0.25 }),
  ...poly([[542, 722 + dy], [542, 800 + dy], [412, 861 + dy]], { hit: 'rail', e: 0.25 }),
  circ(58, 720 + dy, 5, { hit: 'post', e: 0.5 }),
  circ(542, 720 + dy, 5, { hit: 'post', e: 0.5 }),
  ...slings(dy).flatMap((s) => [
    seg(...s.a, ...s.c, { hit: 'sling', side: s.side, r: 5, e: 0.4 }),
    seg(...s.a, ...s.b, { hit: 'rail', r: 5, e: 0.3 }),
    seg(...s.b, ...s.c, { hit: 'rail', r: 5, e: 0.3 }),
  ]),
];
export const SLINGS = slings(0);
export const COMMON = common();

// ---- the main tables ----
export const NOVA = [222, 274, 326, 378].map((x) => ({ x, y: 128 }));
export const SPINNER = { x: 33, y: 335 };
// the two flippers at the bottom, and what every table can have besides
export const FLIPPER_Y = 876;
const PAIR = (dy = 0, o = {}) => [{ x: 196, y: FLIPPER_Y + dy, len: 90, side: 1, ...o }, { x: 404, y: FLIPPER_Y + dy, len: 90, side: -1, ...o }];

/** A wire ramp from a mouth at x, up and over the top, and down to the inlane on the other side. */
function rampPath(x, toRight) {
  const m = toRight ? x : 600 - x, u = Math.min(1, (m - 122) / 320), at = (a, b) => a + (b - a) * u; // drawn as if going right
  const p = [[m, 462], [m, 390], [at(150, m - 6), 300], [at(160, 420), 205], [at(215, 440), 130], [at(310, 470), at(84, 108)], ...(u < 0.6 ? [[at(420, 470), at(104, 118)]] : []), [508, 180], [548, 300], [546, 450], [532, 600], [519, 692]];
  return toRight ? p : p.map(mirror);
}
const rampMouth = (x) => [
  seg(x - 28, 482, x - 28, 432, { hit: 'ramp', e: 0.25 }),
  seg(x + 28, 482, x + 28, 432, { hit: 'ramp', e: 0.25 }),
  seg(x - 28, 432, x, 406, { hit: 'ramp', e: 0.3 }),
  seg(x + 28, 432, x, 406, { hit: 'ramp', e: 0.3 }),
];

function makeTable({ id, name, ramps = [160, 440], portal = [300, 456], bumpers, carousel = null, bankL = 0, bankR = 0, columns = false, dy = 0, flippers = PAIR(dy), slide = 0 }) {
  const [px, py] = portal, tb = { id, name, dy, flippers, slide, carousel };
  tb.PORTAL = { x: px, y: py };
  tb.DOOR_Y = py + 40; tb.DOOR = [px - 26, px, px + 26];
  tb.BUMPERS = bumpers;
  tb.RAMP_MOUTHS = ramps.map((x) => ({ x, y: 470 }));
  tb.RAILS = [new Rail(rampPath(ramps[0], true)), new Rail(rampPath(ramps[1], false))];
  tb.SLINGS = slings(dy);
  // a bank of three stands at the side wall, or in columns either side of the way to the portal
  tb.BANK_L = [0, 1, 2].map((i) => (columns ? { x: 205, y: 396 + i * 40 } : { x: 14, y: 518 + bankL + i * 44 }));
  tb.BANK_R = [0, 1, 2].map((i) => (columns ? { x: 395, y: 396 + i * 40 } : { x: 590, y: 518 + bankR + i * 44 }));
  // what each shot's arrow lamp stands in front of
  tb.SHOTS = { orbitL: { x: 33, y: 455 }, rampL: { x: ramps[0], y: 500 }, portal: { x: px, y: py + 74 }, rampR: { x: ramps[1], y: 500 }, orbitR: { x: 570, y: 455 } };
  tb.movers = carousel ? bumpers.map((b, i) => circ(b.x, b.y, b.r, { hit: 'bumper', i, e: 0.6 })) : [];
  tb.shapes = [
    ...common(dy),
    // orbit guides
    seg(58, 320, 58, 430, { hit: 'rail' }),
    arc(ARC.x, ARC.y, 262, -180 * D, -135 * D, { hit: 'rail', e: 0.2 }),
    circ(58, 432, 5, { hit: 'post' }),
    seg(546, 320, 546, 430, { hit: 'rail' }),
    arc(ARC.x, ARC.y, 226, -45 * D, 0, { hit: 'rail', e: 0.2 }),
    circ(546, 432, 5, { hit: 'post' }),
    // N O V A lanes
    ...[196, 248, 300, 352, 404].map((x) => seg(x, 108, x, 150, { hit: 'post', r: 4 })),
    ...(carousel ? [] : bumpers.map((b, i) => circ(b.x, b.y, b.r, { hit: 'bumper', i, e: 0.6 }))),
    ...ramps.flatMap(rampMouth),
    // the portal's housing
    seg(px - 40, py + 38, px - 40, py - 28, { hit: 'ramp', e: 0.25 }),
    seg(px + 40, py + 38, px + 40, py - 28, { hit: 'ramp', e: 0.25 }),
    seg(px - 40, py - 28, px, py - 58, { hit: 'ramp', e: 0.35 }),
    seg(px + 40, py - 28, px, py - 58, { hit: 'ramp', e: 0.35 }),
    ...tb.DOOR.map((x, i) => seg(x - 11, tb.DOOR_Y, x + 11, tb.DOOR_Y, { hit: 'door', i, r: 4, e: 0.35 })),
    ...tb.BANK_L.map((t, i) => seg(t.x, t.y - 16, t.x, t.y + 16, { hit: 'bankL', i, r: 5, e: 0.55 })),
    ...tb.BANK_R.map((t, i) => seg(t.x, t.y - 16, t.x, t.y + 16, { hit: 'bankR', i, r: 5, e: 0.55 })),
    // little slopes so nothing can rest on top of a bank
    ...(columns ? [] : [seg(8, 480 + bankL, 14, 500 + bankL, { hit: 'wall' }), seg(593, 480 + bankR, 590, 500 + bankR, { hit: 'wall' })]),
  ];
  return tb;
}

/** Where a carousel's bumpers are, t seconds in. */
export function turn(tb, t) {
  const c = tb.carousel;
  tb.movers.forEach((m, i) => {
    const a = t * c.speed + i / tb.movers.length * Math.PI * 2;
    m.x = c.x + Math.cos(a) * c.R; m.y = c.y + Math.sin(a) * c.R;
    m.bx0 = m.x - m.r - 18; m.bx1 = m.x + m.r + 18; m.by0 = m.y - m.r - 18; m.by1 = m.y + m.r + 18;
  });
  return tb.movers;
}

const SIDE = (x, y, side) => ({ x, y, len: 60, side, r0: 10, r1: 6 });
export const TABLES = [
  makeTable({ id: 'space', name: 'SUPERNOVA', bumpers: [{ x: 225, y: 235, r: 30 }, { x: 375, y: 235, r: 30 }, { x: 300, y: 312, r: 30 }] }),
  // the portal has gone left, and a third flipper on the right wall shoots at it
  makeTable({ id: 'neon', name: 'NEON CITY', ramps: [300, 440], portal: [165, 456], bankL: 10, bankR: -30, flippers: [...PAIR(), SIDE(582, 650, -1)],
    bumpers: [{ x: 190, y: 225, r: 26 }, { x: 300, y: 215, r: 26 }, { x: 410, y: 225, r: 26 }, { x: 245, y: 305, r: 26 }, { x: 370, y: 310, r: 26 }] }),
  // everything at the bottom is higher up, and the flippers slide from side to side
  makeTable({ id: 'reef', name: 'DEEP REEF', ramps: [160, 300], portal: [435, 456], dy: -44, slide: 13,
    bumpers: [{ x: 200, y: 255, r: 34 }, { x: 330, y: 300, r: 24 }, { x: 390, y: 225, r: 34 }] }),
  // the portal is up a corridor lined with targets, with a second pair of flippers half way
  makeTable({ id: 'lava', name: 'DRAGON FORGE', ramps: [122, 478], portal: [300, 346], columns: true,
    flippers: [...PAIR(0, { len: 82 }), SIDE(18, 610, 1), SIDE(582, 610, -1)],
    bumpers: [{ x: 185, y: 240, r: 28 }, { x: 415, y: 240, r: 28 }, { x: 300, y: 222, r: 24 }] }),
  // a carousel of bumpers, and one more flipper on the left
  makeTable({ id: 'clock', name: 'CLOCKWORK MOON', ramps: [180, 420], portal: [300, 456], bankL: -10, bankR: 10,
    flippers: [...PAIR(0, { len: 84 }), SIDE(18, 650, 1)], carousel: { x: 300, y: 268, R: 66, speed: 0.9 },
    bumpers: [{ x: 366, y: 268, r: 23 }, { x: 300, y: 334, r: 23 }, { x: 234, y: 268, r: 23 }, { x: 300, y: 202, r: 23 }] }),
];
export const TABLE = Object.fromEntries(TABLES.map((t) => [t.id, t]));

// ---- the bonus worlds ----
export const TREES = [{ x: 150, y: 270, r: 34 }, { x: 440, y: 250, r: 34 }, { x: 300, y: 400, r: 30 }];
const SAFARI = TREES.map((t, i) => circ(t.x, t.y, t.r, { hit: 'tree', i, e: 0.7 }));

export const PYLONS = [{ x: 90, y: 470, r: 20 }, { x: 510, y: 470, r: 20 }];
const ARENA = PYLONS.map((t, i) => circ(t.x, t.y, t.r, { hit: 'pylon', i, e: 0.8 }));

export const LAYOUTS = {
  ...Object.fromEntries(TABLES.map((t) => [t.id, t.shapes])),
  blocks: COMMON,
  safari: [...COMMON, ...SAFARI],
  arena: [...COMMON, ...ARENA],
};

// the block world's grid
export const CELL = 40;
export const GRID = { x: 40, y: 90, cols: 13, rows: 10 };
/** Is there room for a block here, leaving a way round inside the curved wall? */
export function blockFits(c, r) {
  const x = GRID.x + c * CELL, y = GRID.y + r * CELL;
  for (const px of [x, x + CELL]) {
    if (y >= ARC.y) continue;
    if (Math.hypot(px - ARC.x, y - ARC.y) > (px > ARC.x ? 276 : 312) - 32) return false;
  }
  return true;
}

// Which shapes are near each 40-unit square, so a ball only tests those.
const GC = 18, GR = 28;
function gridOf(shapes) {
  const cells = Array.from({ length: GC * GR }, () => []);
  for (const s of shapes) {
    for (let r = Math.max(0, Math.floor(s.by0 / 40)); r <= Math.min(GR - 1, Math.floor(s.by1 / 40)); r++) {
      for (let c = Math.max(0, Math.floor(s.bx0 / 40)); c <= Math.min(GC - 1, Math.floor(s.bx1 / 40)); c++) {
        const mx = c * 40 + 20, my = r * 40 + 20; // the middle of the square; its corners are 28.3 away
        let d;
        if (s.type === 'seg') {
          const t = Math.max(0, Math.min(s.len, (mx - s.x1) * s.ux + (my - s.y1) * s.uy));
          d = Math.hypot(mx - s.x1 - s.ux * t, my - s.y1 - s.uy * t);
        } else if (s.type === 'arc') d = Math.abs(Math.hypot(mx - s.cx, my - s.cy) - s.R);
        else d = Math.hypot(mx - s.x, my - s.y);
        if (d < s.r + 18 + 28.4) cells[r * GC + c].push(s);
      }
    }
  }
  return cells;
}
const GRIDS = Object.fromEntries(Object.entries(LAYOUTS).map(([k, v]) => [k, gridOf(v)]));
const NONE = [];
export const nearby = (world, x, y) => GRIDS[world][Math.max(0, Math.min(GR - 1, Math.floor(y / 40))) * GC + Math.max(0, Math.min(GC - 1, Math.floor(x / 40)))] ?? NONE;
