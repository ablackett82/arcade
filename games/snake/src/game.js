// The rules of Snake, with no drawing, sound or browser in them.
// The field is 20 x 9 cells: what fits an 84 x 48 phone screen at 4 pixels a cell.

export const W = 20, H = 9;
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

// '#' is a wall. Row 4, columns 3 to 9, is where the snake starts, so it stays clear.
export const MAZES = {
  none: [],
  pillars: [
    '                    ',
    '                    ',
    '    ##        ##    ',
    '                    ',
    '                    ',
    '                    ',
    '    ##        ##    ',
    '                    ',
    '                    ',
  ],
  tunnel: [
    '                    ',
    '                    ',
    '   ##############   ',
    '                    ',
    '                    ',
    '                    ',
    '   ##############   ',
    '                    ',
    '                    ',
  ],
  rooms: [
    '          #         ',
    '          #         ',
    '                    ',
    '####            ####',
    '                    ',
    '####            ####',
    '                    ',
    '          #         ',
    '          #         ',
  ],
};

const BUG_EVERY = 5;   // a bonus bug after this many meals
const BUG_TICKS = 32;  // how long it stays

/** Ticks of 1/60 s between moves, for levels 1 (slow) to 9 (fast). */
export const framesPerMove = (level) => [24, 20, 17, 14, 12, 10, 8, 6, 5][level - 1];

export class Snake {
  constructor({ level = 3, wrap = false, maze = 'none', rng = Math.random } = {}) {
    this.level = level;
    this.wrap = wrap;
    this.rng = rng;
    this.walls = new Set();
    (MAZES[maze] ?? []).forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') this.walls.add(y * W + x); }));
    this.body = []; // head first
    for (let x = 9; x >= 3; x--) this.body.push({ x, y: 4 });
    this.dir = 'right';
    this.turns = [];
    this.score = 0;
    this.meals = 0;
    this.grow = 0;
    this.bug = null; // { x, y, left }
    this.stalled = false;
    this.over = false;
    this.won = false;
    this.food = this.freeCell();
  }

  /** Ask for a turn. Up to two are remembered, so a quick up-then-left both count. */
  turn(dir) {
    const from = this.turns.at(-1) ?? this.dir;
    if (this.over || dir === from || dir === OPPOSITE[from] || this.turns.length >= 2) return false;
    this.turns.push(dir);
    return true;
  }

  blocked(x, y, ignoreTail) {
    if (x < 0 || y < 0 || x >= W || y >= H || this.walls.has(y * W + x)) return true;
    const n = this.body.length - (ignoreTail ? 1 : 0);
    for (let i = 0; i < n; i++) if (this.body[i].x === x && this.body[i].y === y) return true;
    return false;
  }

  freeCell() {
    const free = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (this.blocked(x, y, false)) continue;
        if (this.food?.x === x && this.food?.y === y) continue;
        if (this.bug?.x === x && this.bug?.y === y) continue;
        free.push({ x, y });
      }
    }
    return free.length ? free[Math.floor(this.rng() * free.length)] : null;
  }

  /** One move. Returns what happened: 'move', 'eat', 'bug', 'stall', 'die' or 'win'. */
  tick() {
    if (this.over) return 'die';
    if (this.turns.length) this.dir = this.turns.shift();
    const [dx, dy] = DIRS[this.dir];
    let x = this.body[0].x + dx, y = this.body[0].y + dy;
    if (this.wrap) { x = (x + W) % W; y = (y + H) % H; }

    if (this.blocked(x, y, this.grow === 0)) {
      // like the old phones: one beat pressed against the wall to turn away, then it's over
      if (!this.stalled) { this.stalled = true; return 'stall'; }
      this.over = true;
      return 'die';
    }
    this.stalled = false;
    this.body.unshift({ x, y });
    if (this.grow) this.grow--; else this.body.pop();

    let did = 'move';
    if (this.bug && x === this.bug.x && y === this.bug.y) {
      this.score += this.bugWorth();
      this.bug = null;
      did = 'bug';
    } else if (this.bug && --this.bug.left <= 0) this.bug = null;

    if (this.food && x === this.food.x && y === this.food.y) {
      this.score += this.level;
      this.meals++;
      this.grow++;
      this.food = null;
      this.food = this.freeCell();
      if (!this.food) { this.over = this.won = true; return 'win'; }
      if (this.meals % BUG_EVERY === 0 && !this.bug) {
        const at = this.freeCell();
        if (at) this.bug = { ...at, left: BUG_TICKS };
      }
      did = 'eat';
    }
    return did;
  }

  /** The bonus bug is worth more the sooner you reach it. */
  bugWorth() { return this.bug ? Math.ceil(this.level * 10 * this.bug.left / BUG_TICKS) : 0; }
}
