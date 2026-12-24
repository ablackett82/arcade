// The phone: its menu, keypad, swipes, controller and 60 Hz loop.
import { Snake, MAZES, W, H, framesPerMove } from './game.js';
import { Lcd, LW, LH } from './lcd.js';
import { Beeper } from './audio.js';

const STORE = 'snake.';
const store = {
  get(k, d) { try { return localStorage.getItem(STORE + k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(STORE + k, String(v)); } catch { /* storage blocked */ } },
};

const lcd = new Lcd(document.getElementById('lcd'));
const beeper = new Beeper();
const mazes = Object.keys(MAZES);
const opts = {
  level: Math.min(9, Math.max(1, Math.round(Number(store.get('level', 3))) || 3)),
  wrap: store.get('walls', 'solid') === 'wrap',
  maze: mazes.includes(store.get('maze', 'none')) ? store.get('maze', 'none') : 'none',
};
beeper.on = store.get('sound', '1') === '1';

// wrap-around walls are easier, so they keep a best score of their own
const bestKey = () => (opts.wrap ? 'best.wrap' : 'highscore');
const best = () => Number(store.get(bestKey(), 0)) || 0;

let screen = 'menu'; // menu, play, dying, over
let paused = false, row = 0, game = null, wait = 0, clock = 0, newBest = false;

const ITEMS = [
  { label: () => 'PLAY', change: null },
  { label: () => `LEVEL ${opts.level}`, change: (d) => { opts.level = (opts.level - 1 + d + 9) % 9 + 1; store.set('level', opts.level); } },
  { label: () => `WALLS ${opts.wrap ? 'WRAP' : 'SOLID'}`, change: () => { opts.wrap = !opts.wrap; store.set('walls', opts.wrap ? 'wrap' : 'solid'); } },
  { label: () => `MAZE ${opts.maze}`, change: (d) => { opts.maze = mazes[(mazes.indexOf(opts.maze) + d + mazes.length) % mazes.length]; store.set('maze', opts.maze); } },
  { label: () => `SOUND ${beeper.on ? 'ON' : 'OFF'}`, change: () => { beeper.on = !beeper.on; store.set('sound', beeper.on ? 1 : 0); } },
];

function start() {
  game = new Snake(opts);
  screen = 'play'; paused = false; wait = 40;
  beeper.play('start');
}

function choose(i, d = 1) {
  row = i;
  if (ITEMS[i].change) { ITEMS[i].change(d); beeper.play('key'); } else start();
}

/** Every control ends up here: up, down, left, right, ok or back. */
function press(b) {
  beeper.unlock();
  if (screen === 'menu') {
    if (b === 'up' || b === 'down') { row = (row + (b === 'up' ? ITEMS.length - 1 : 1)) % ITEMS.length; beeper.play('key'); }
    else if (b === 'left' || b === 'right') { if (ITEMS[row].change) choose(row, b === 'left' ? -1 : 1); }
    else if (b === 'ok') choose(row);
  } else if (screen === 'play') {
    if (b === 'back' && paused) { screen = 'menu'; beeper.play('key'); }
    else if (b === 'ok' || b === 'back') { paused = !paused; beeper.play('key'); }
    else { paused = false; game.turn(b); }
  } else if (screen === 'over' && clock > 30) {
    if (b === 'ok') start();
    else if (b === 'back') { screen = 'menu'; beeper.play('key'); }
  }
}

function step() {
  clock++;
  if (screen === 'dying' && clock > 80) { screen = 'over'; clock = 0; if (newBest) beeper.play('best'); }
  if (screen !== 'play' || paused || --wait > 0) return;
  wait = framesPerMove(game.level);
  const hadBug = !!game.bug;
  const did = game.tick();
  if (did === 'eat' || did === 'bug') beeper.play(did);
  if (!hadBug && game.bug) beeper.play('bughere');
  if (game.over) {
    newBest = game.score > best();
    if (newBest) store.set(bestKey(), game.score);
    screen = 'dying'; clock = 0;
    beeper.play(game.won ? 'best' : 'die');
  }
}

// ---- drawing ----
const X0 = 2, Y0 = 10; // the field's top left on the screen
const cell = (x, y, rows) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') lcd.px(X0 + x * 4 + i, Y0 + y * 4 + j); }));

function drawField() {
  lcd.digits(String(game.score).padStart(4, '0'), 1, 1);
  if (game.bug) lcd.digits(String(game.bugWorth()).padStart(2, '0'), LW - 8, 1);
  for (let x = 0; x < LW; x++) if (!game.wrap || x % 3 === 0) { lcd.px(x, 8); lcd.px(x, LH - 1); }
  for (let y = 8; y < LH; y++) if (!game.wrap || y % 3 === 2) { lcd.px(0, y); lcd.px(LW - 1, y); }
  for (const k of game.walls) lcd.rect(X0 + k % W * 4, Y0 + Math.floor(k / W) * 4, 4, 4);
  if (game.food) cell(game.food.x, game.food.y, [' # ', '# #', ' # ']);
  if (game.bug && (clock >> 3) % 4) cell(game.bug.x, game.bug.y, ['# #', ' ##', '###', '# #']);
  if (screen === 'dying' && (clock >> 3) % 2) return;
  game.body.forEach((s, i) => {
    const x = X0 + s.x * 4, y = Y0 + s.y * 4;
    const tail = i === game.body.length - 1;
    if (tail) lcd.rect(x + 1, y + 1, 1, 1); else lcd.rect(x, y, 3, 3);
    const n = game.body[i + 1];
    if (n) { // join it to the next piece, unless that is round the other side
      const dx = n.x - s.x, dy = n.y - s.y, thin = i + 1 === game.body.length - 1;
      const [o, t] = thin ? [1, 1] : [0, 3];
      if (dx === 1) lcd.rect(x + 3, y + o, thin ? 2 : 1, t);
      if (dx === -1) lcd.rect(x - (thin ? 2 : 1), y + o, thin ? 2 : 1, t);
      if (dy === 1) lcd.rect(x + o, y + 3, t, thin ? 2 : 1);
      if (dy === -1) lcd.rect(x + o, y - (thin ? 2 : 1), t, thin ? 2 : 1);
    }
    if (i === 0) lcd.px(x + 1, y + 1, 0); // the eye
  });
}

function draw() {
  lcd.clear();
  if (screen === 'menu') {
    lcd.text('SNAKE', 1, 0);
    const b = String(best());
    lcd.digits(b, LW - 1 - b.length * 4 + 1, 1);
    ITEMS.forEach((it, i) => {
      lcd.text(it.label(), 3, 8 + i * 8);
      if (i === row) lcd.invert(0, 8 + i * 8, LW, 8);
    });
  } else if (screen === 'over') {
    lcd.centred(game.won ? 'YOU WON!' : 'GAME OVER', 4);
    lcd.centred(`SCORE ${game.score}`, 17);
    if (!newBest) lcd.centred(`BEST ${best()}`, 27);
    else if (clock >> 4 & 1) lcd.centred('NEW BEST!', 27);
    if (clock > 30) lcd.centred('TAP TO PLAY', 39);
  } else {
    drawField();
    if (paused) { lcd.rect(20, 18, 44, 15, 0); lcd.centred('PAUSED', 22); lcd.invert(20, 18, 44, 15); }
  }
  lcd.draw();
}

// ---- controls ----
const KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right',
  2: 'up', 8: 'down', 4: 'left', 6: 'right', 5: 'ok', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', p: 'back',
};
addEventListener('keydown', (e) => {
  const b = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!b) return;
  e.preventDefault();
  if (!e.repeat) press(b);
});

for (const k of document.querySelectorAll('[data-b]')) {
  k.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    k.classList.add('on');
    press(k.dataset.b);
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) k.addEventListener(ev, () => k.classList.remove('on'));
}

// swipe anywhere off the keys: the turn counts as soon as the finger has gone far
// enough, and it can carry on into the next one without lifting
const SWIPE = 22;
const fingers = new Map();
const stage = document.getElementById('stage');
stage.addEventListener('pointerdown', (e) => { e.preventDefault(); beeper.unlock(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, used: false }); });
stage.addEventListener('pointermove', (e) => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  const dx = e.clientX - f.x, dy = e.clientY - f.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
  f.x = e.clientX; f.y = e.clientY;
  const b = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  if (screen === 'play' || !f.used) press(b);
  f.used = true;
});
stage.addEventListener('pointerup', (e) => {
  const f = fingers.get(e.pointerId);
  fingers.delete(e.pointerId);
  if (!f || f.used) return;
  if (screen === 'menu') { // tap a line of the menu
    const r = lcd.canvas.getBoundingClientRect();
    const i = Math.floor(((e.clientY - r.top) / r.height * LH - 8) / 8);
    if (i >= 0 && i < ITEMS.length && e.clientX >= r.left && e.clientX <= r.right) choose(i);
  } else if (screen === 'over' || paused) press('ok');
});
stage.addEventListener('pointercancel', (e) => fingers.delete(e.pointerId));
stage.addEventListener('contextmenu', (e) => e.preventDefault());
for (const ev of ['touchend', 'click']) addEventListener(ev, () => beeper.unlock(), { passive: true, capture: true });

let padWas = {};
function pollPad() {
  const on = {};
  for (const p of navigator.getGamepads?.() ?? []) {
    if (!p) continue;
    const btn = (i) => p.buttons[i]?.pressed, ax = p.axes;
    if (btn(12) || ax[1] < -0.6) on.up = true;
    if (btn(13) || ax[1] > 0.6) on.down = true;
    if (btn(14) || ax[0] < -0.6) on.left = true;
    if (btn(15) || ax[0] > 0.6) on.right = true;
    if (btn(0)) on.ok = true;
    if (btn(1) || btn(9)) on.back = true;
  }
  for (const b in on) if (!padWas[b]) press(b);
  padWas = on;
}

document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play') paused = true; });

const glass = document.getElementById('glass');
const fit = () => lcd.resize(glass.clientWidth, glass.clientHeight);
new ResizeObserver(fit).observe(glass);
fit();

window.__snake = { get game() { return game; }, get screen() { return screen; }, press }; // debug handle

const STEP = 1000 / 60;
let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  pollPad();
  acc += Math.min(100, now - (last || now));
  last = now;
  while (acc >= STEP) { step(); acc -= STEP; }
  draw();
}
requestAnimationFrame(frame);
