// Ball physics: balls against lines, arcs, circles, boxes, flippers and each other.
// Units are table units (the table is 640 x 1000), seconds, y downwards.
// Each 1/60 s tick is cut into SUB steps, so a ball at top speed moves about a
// third of its own radius per step and cannot pass through anything.

export const SUB = 10;
export const DT = 1 / 60 / SUB;
export const BALL_R = 11;
export const MAX_SPEED = 2000;
export const TAU = Math.PI * 2;

// ---- shapes ----
const box = (c, x0, y0, x1, y1) => Object.assign(c, { bx0: x0 - 18, by0: y0 - 18, bx1: x1 + 18, by1: y1 + 18 });

export function seg(x1, y1, x2, y2, o = {}) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1e-6;
  const r = o.r ?? 3;
  return box({ type: 'seg', x1, y1, x2, y2, len, ux: (x2 - x1) / len, uy: (y2 - y1) / len, e: 0.45, ...o, r },
    Math.min(x1, x2) - r, Math.min(y1, y2) - r, Math.max(x1, x2) + r, Math.max(y1, y2) + r);
}

/** Part of a circle's edge, from angle a0 to a1 (a0 < a1), solid from both sides. */
export function arc(cx, cy, R, a0, a1, o = {}) {
  return box({ type: 'arc', cx, cy, R, a0, a1, r: 3, e: 0.3, ...o }, cx - R, cy - R, cx + R, cy + R);
}

export function circ(x, y, r, o = {}) {
  return box({ type: 'circ', x, y, r, e: 0.5, ...o }, x - r, y - r, x + r, y + r);
}

export function poly(points, o = {}) {
  const out = [];
  for (let i = 1; i < points.length; i++) out.push(seg(...points[i - 1], ...points[i], o));
  return out;
}

// ---- contact ----
/** Push ball b out along (nx, ny) and bounce it. Returns the speed it hit at (0 if it was leaving). */
export function bounce(b, nx, ny, pen, e, svx = 0, svy = 0, friction = 0.06) {
  b.x += nx * pen; b.y += ny * pen;
  const rx = b.vx - svx, ry = b.vy - svy;
  const vn = rx * nx + ry * ny;
  if (vn >= 0) return 0;
  // a gentle touch does not bounce, so a ball can roll and be cradled
  const k = vn > -45 ? 0 : e;
  const tx = rx - vn * nx, ty = ry - vn * ny;
  // rubbing slows it in proportion to how hard it is pressed on, so rolling is almost free
  const slip = Math.sqrt(tx * tx + ty * ty), keep = slip > 1e-6 ? Math.max(0, 1 + friction * (1 + k) * vn / slip) : 1;
  b.vx = svx + tx * keep - vn * k * nx;
  b.vy = svy + ty * keep - vn * k * ny;
  b.spin = (b.spin ?? 0) * 0.8 + (tx * -ny + ty * nx) * 0.004;
  return -vn;
}

const hit = { nx: 0, ny: 0, pen: 0 };
/** Does ball b touch shape c? Fills in and returns the contact, or null. */
export function touching(b, c) {
  if (b.x < c.bx0 || b.x > c.bx1 || b.y < c.by0 || b.y > c.by1) return null;
  let px, py, r;
  if (c.type === 'seg') {
    const t = Math.max(0, Math.min(c.len, (b.x - c.x1) * c.ux + (b.y - c.y1) * c.uy));
    px = c.x1 + c.ux * t; py = c.y1 + c.uy * t; r = c.r;
  } else if (c.type === 'circ') {
    px = c.x; py = c.y; r = c.r;
  } else {
    const dx = b.x - c.cx, dy = b.y - c.cy;
    let a = Math.atan2(dy, dx);
    while (a < c.a0 - 1e-9) a += TAU;
    while (a > c.a0 + TAU) a -= TAU;
    if (a > c.a1) a = a - c.a1 < c.a0 + TAU - a ? c.a1 : c.a0; // past an end: use its tip
    px = c.cx + Math.cos(a) * c.R; py = c.cy + Math.sin(a) * c.R; r = c.r;
  }
  const dx = b.x - px, dy = b.y - py, d = Math.sqrt(dx * dx + dy * dy), gap = d - r - b.r;
  if (gap >= 0) return null;
  hit.nx = d > 1e-6 ? dx / d : 0; hit.ny = d > 1e-6 ? dy / d : -1; hit.pen = -gap;
  return hit;
}

/** Ball against an upright box centred on (x, y), half sizes hw and hh. */
export function touchingBox(b, x, y, hw, hh) {
  const px = Math.max(x - hw, Math.min(x + hw, b.x)), py = Math.max(y - hh, Math.min(y + hh, b.y));
  const dx = b.x - px, dy = b.y - py, d2 = dx * dx + dy * dy;
  if (d2 >= b.r * b.r) return null;
  if (d2 > 1e-9) {
    const d = Math.sqrt(d2);
    hit.nx = dx / d; hit.ny = dy / d; hit.pen = b.r - d;
  } else { // its centre is inside: leave by the nearest side
    const ox = hw - Math.abs(b.x - x), oy = hh - Math.abs(b.y - y);
    if (ox < oy) { hit.nx = Math.sign(b.x - x) || 1; hit.ny = 0; hit.pen = ox + b.r; }
    else { hit.nx = 0; hit.ny = Math.sign(b.y - y) || 1; hit.pen = oy + b.r; }
  }
  return hit;
}

export function ballBall(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, R = a.r + b.r;
  if (dx >= R || dx <= -R || dy >= R || dy <= -R) return 0;
  const d2 = dx * dx + dy * dy;
  if (d2 >= R * R) return 0;
  const d = Math.sqrt(d2) || 1e-6;
  const nx = dx / d, ny = dy / d, push = (R - d) / 2;
  a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn >= 0) return 0;
  const j = vn * 0.95;
  a.vx += j * nx; a.vy += j * ny; b.vx -= j * nx; b.vy -= j * ny;
  return -vn;
}

// ---- flippers ----
export class Flipper {
  /** side: 1 swings from the left, -1 from the right. Angles are measured from the pivot. */
  constructor(px, py, len, side, { rest = 0.49, up = -0.55, r0 = 12, r1 = 7 } = {}) {
    Object.assign(this, { px, py, len, side, r0, r1 });
    this.rest = side > 0 ? rest : Math.PI - rest;
    this.up = side > 0 ? up : Math.PI - up;
    this.a = this.rest;
    this.w = 0;
    this.on = false;
  }

  update(dt) {
    const target = this.on ? this.up : this.rest;
    const speed = this.on ? 21 : 11;
    const dir = Math.sign(target - this.a);
    const next = this.a + dir * speed * dt;
    if (dir === 0 || (target - next) * dir <= 0) { this.a = target; this.w = 0; }
    else { this.a = next; this.w = dir * speed; }
  }

  get tip() { return { x: this.px + Math.cos(this.a) * this.len, y: this.py + Math.sin(this.a) * this.len }; }

  /** Collide with b. Returns { speed, t } (t: 0 at the pivot, 1 at the tip) or null. */
  collide(b) {
    const reach = this.len + this.r0 + b.r + 11;
    if (Math.abs(b.x - this.px) > reach || Math.abs(b.y - this.py) > reach) return null;
    const ux = Math.cos(this.a), uy = Math.sin(this.a);
    const t = Math.max(0, Math.min(1, ((b.x - this.px) * ux + (b.y - this.py) * uy) / this.len));
    const cx = this.px + ux * t * this.len, cy = this.py + uy * t * this.len;
    const r = this.r0 + (this.r1 - this.r0) * t;
    const dx = b.x - cx, dy = b.y - cy, d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
    const pen = r + b.r - d;
    if (pen <= 0) return null;
    const nx = dx / d, ny = dy / d;
    const svx = -this.w * (cy + ny * r - this.py), svy = this.w * (cx + nx * r - this.px);
    const speed = bounce(b, nx, ny, pen, this.w ? 0.25 : 0.38, svx, svy, 0.08);
    return { speed, t };
  }
}

// ---- rails: ramps and wire tracks, which a ball rides along ----
export class Rail {
  /** Smooth curve through the given points (Catmull-Rom), measured along its length. */
  constructor(points) {
    const P = [points[0], ...points, points.at(-1)];
    this.pts = [];
    for (let i = 1; i < P.length - 2; i++) {
      const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
      for (let k = 0; k < 14; k++) {
        const t = k / 14, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
        this.pts.push({ x: f(0), y: f(1), s: 0 });
      }
    }
    this.pts.push({ x: P.at(-1)[0], y: P.at(-1)[1], s: 0 });
    for (let i = 1; i < this.pts.length; i++) this.pts[i].s = this.pts[i - 1].s + Math.hypot(this.pts[i].x - this.pts[i - 1].x, this.pts[i].y - this.pts[i - 1].y);
    this.len = this.pts.at(-1).s;
    this.crest = this.pts.reduce((m, p) => (p.y < m.y ? p : m)).s;
  }

  at(s) {
    s = Math.max(0, Math.min(this.len, s));
    let lo = 0, hi = this.pts.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.pts[m].s <= s) lo = m; else hi = m; }
    const a = this.pts[lo], b = this.pts[hi], d = b.s - a.s || 1e-6, t = (s - a.s) / d;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, tx: (b.x - a.x) / d, ty: (b.y - a.y) / d };
  }
}
