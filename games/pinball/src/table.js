// The table: where everything is. Four layouts share the bottom half, the outer
// wall and the plunger lane; the upper half changes with the world you are in.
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

export const SLINGS = [
  { side: 0, a: [104, 690], b: [104, 776], c: [172, 808] },
  { side: 1, a: [496, 690], b: [496, 776], c: [428, 808] },
];

export const COMMON = [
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
  ...poly([[58, 722], [58, 800], [188, 861]], { hit: 'rail', e: 0.25 }),
  ...poly([[542, 722], [542, 800], [412, 861]], { hit: 'rail', e: 0.25 }),
  circ(58, 720, 5, { hit: 'post', e: 0.5 }),
  circ(542, 720, 5, { hit: 'post', e: 0.5 }),
];
for (const s of SLINGS) {
  COMMON.push(
    seg(...s.a, ...s.c, { hit: 'sling', side: s.side, r: 5, e: 0.4 }),
    seg(...s.a, ...s.b, { hit: 'rail', r: 5, e: 0.3 }),
    seg(...s.b, ...s.c, { hit: 'rail', r: 5, e: 0.3 }),
  );
}

// ---- the main table: space ----
export const NOVA = [222, 274, 326, 378].map((x) => ({ x, y: 128 }));
export const BUMPERS = [{ x: 225, y: 235, r: 30 }, { x: 375, y: 235, r: 30 }, { x: 300, y: 312, r: 30 }];
export const PORTAL = { x: 300, y: 456 };
export const DOOR_Y = 496;
export const DOOR = [274, 300, 326];
export const BANK_L = [518, 562, 606].map((y) => ({ x: 14, y }));
export const BANK_R = [518, 562, 606].map((y) => ({ x: 590, y }));
export const RAMP_MOUTHS = [{ x: 160, y: 470 }, { x: 440, y: 470 }];
export const SPINNER = { x: 33, y: 335 };
// what each shot's arrow lamp stands in front of
export const SHOTS = {
  orbitL: { x: 33, y: 455, a: -90 }, rampL: { x: 160, y: 500, a: -90 }, portal: { x: 300, y: 530, a: -90 },
  rampR: { x: 440, y: 500, a: -90 }, orbitR: { x: 570, y: 455, a: -90 },
};

const LEFT_RAMP = [[160, 462], [160, 390], [150, 300], [160, 205], [215, 122], [310, 84], [420, 104], [508, 180], [548, 300], [546, 450], [532, 600], [519, 692]];
export const RAILS = [new Rail(LEFT_RAMP), new Rail(LEFT_RAMP.map(mirror))];

const rampMouth = (x) => [
  seg(x - 28, 482, x - 28, 432, { hit: 'ramp', e: 0.25 }),
  seg(x + 28, 482, x + 28, 432, { hit: 'ramp', e: 0.25 }),
  seg(x - 28, 432, x, 406, { hit: 'ramp', e: 0.3 }),
  seg(x + 28, 432, x, 406, { hit: 'ramp', e: 0.3 }),
];

const SPACE = [
  // orbit guides
  seg(58, 320, 58, 430, { hit: 'rail' }),
  arc(ARC.x, ARC.y, 262, -180 * D, -135 * D, { hit: 'rail', e: 0.2 }),
  circ(58, 432, 5, { hit: 'post' }),
  seg(546, 320, 546, 430, { hit: 'rail' }),
  arc(ARC.x, ARC.y, 226, -45 * D, 0, { hit: 'rail', e: 0.2 }),
  circ(546, 432, 5, { hit: 'post' }),
  // N O V A lanes
  ...[196, 248, 300, 352, 404].map((x) => seg(x, 108, x, 150, { hit: 'post', r: 4 })),
  ...BUMPERS.map((b, i) => circ(b.x, b.y, b.r, { hit: 'bumper', i, e: 0.6 })),
  ...rampMouth(160), ...rampMouth(440),
  // the portal's housing
  seg(260, 494, 260, 428, { hit: 'ramp', e: 0.25 }),
  seg(340, 494, 340, 428, { hit: 'ramp', e: 0.25 }),
  seg(260, 428, 300, 398, { hit: 'ramp', e: 0.35 }),
  seg(340, 428, 300, 398, { hit: 'ramp', e: 0.35 }),
  ...DOOR.map((x, i) => seg(x - 11, DOOR_Y, x + 11, DOOR_Y, { hit: 'door', i, r: 4, e: 0.35 })),
  ...BANK_L.map((t, i) => seg(t.x, t.y - 16, t.x, t.y + 16, { hit: 'bankL', i, r: 5, e: 0.55 })),
  ...BANK_R.map((t, i) => seg(t.x, t.y - 16, t.x, t.y + 16, { hit: 'bankR', i, r: 5, e: 0.55 })),
  // little slopes so nothing can rest on top of a bank
  seg(8, 480, 14, 500, { hit: 'wall' }), seg(593, 480, 590, 500, { hit: 'wall' }),
];

// ---- the bonus worlds ----
export const TREES = [{ x: 150, y: 270, r: 34 }, { x: 440, y: 250, r: 34 }, { x: 300, y: 400, r: 30 }];
const SAFARI = TREES.map((t, i) => circ(t.x, t.y, t.r, { hit: 'tree', i, e: 0.7 }));

export const PYLONS = [{ x: 90, y: 470, r: 20 }, { x: 510, y: 470, r: 20 }];
const ARENA = PYLONS.map((t, i) => circ(t.x, t.y, t.r, { hit: 'pylon', i, e: 0.8 }));

export const LAYOUTS = {
  space: [...COMMON, ...SPACE],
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
