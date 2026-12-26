// The cabinet: layout, touch and keys, menus, what is saved, and the 60 Hz loop.
import { Game, Bot, freshSave } from './game.js';
import { W, H } from './table.js';
import { CREATURES, RARITY, TROPHIES, BALLS, WORLDS, commas } from './data.js';
import { View, ballPicture } from './render/view.js';
import { Dmd, DW, DH } from './render/dmd.js';
import { drawCreature } from './render/creatures.js';
import { Sound } from './audio.js';
import { Shake } from './shake.js';
import { Online } from './online.js';

const $ = (id) => document.getElementById(id);
const STORE = 'pinball.';
const store = {
  get(k, d) { try { const v = localStorage.getItem(STORE + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(STORE + k, JSON.stringify(v)); } catch { /* storage blocked */ } },
};
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

// ---- what is kept ----
const save = { ...freshSave(), ...store.get('save', {}) };
const opts = { players: '1', balls: 3, speed: 1, help: false, shake: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, music: 0.6, sfx: 0.8, voice: false, skin: 'chrome', name: 'AAA', all: false, ...store.get('opts', {}) };
const saveOpts = () => store.set('opts', opts);
// help or a slower ball is easier, so those games have a score table of their own
const helped = () => opts.help || opts.speed !== 1 || opts.balls !== 3;
const table = (easy) => store.get(easy ? 'scores.easy' : 'scores', []);
// while developing, never send scores to the real list
const online = new Online(store, location.hostname === 'localhost' ? { url: '/api/scores' } : {});
const december = new Date().getMonth() === 11;

const view = new View($('table')), dmd = new Dmd($('dmd')), sound = new Sound();
let game, bot = null, mode = 'menu', paused = false, last = 0, easyGame = false;

const skin = () => { const b = BALLS.find((x) => x.id === opts.skin); return b && (!b.need || save.trophies[b.need]) ? b : BALLS[0]; };
function applyOpts() { sound.set({ music: opts.music, sfx: opts.sfx, voice: opts.voice }); view.calm = opts.calm; view.skin = skin(); saveOpts(); }

function attract() {
  mode = 'menu'; paused = false; document.body.classList.add('menu'); $('panel').hidden = true;
  bot = new Bot(Math.random, 0.85); game = new Game({ demo: true, december });
  setPlayers(opts.players);
}

function start(only = null) {
  const buddies = opts.players === 'b' && !only;
  easyGame = helped();
  game = new Game({ players: only || buddies ? 1 : Number(opts.players), buddies, only, balls: opts.balls, post: opts.help, longSaver: opts.help, save, december });
  bot = null; mode = 'play'; paused = false; held.clear(); plunge = null; dmd.now = null; dmd.queue = []; dmd.shown = 0;
  document.body.classList.remove('menu'); $('panel').hidden = true;
  sound.unlock(); askMotion();
}

// ---- layout ----
let quality = 1, box = null;
function fit() {
  const w = innerWidth, h = innerHeight, sat = safe.top, sab = safe.bottom, dpr = Math.min(3, devicePixelRatio || 1);
  const wide = w / h > 1.12;
  let s, tx, ty, dw, dx, dy;
  if (wide) { s = Math.min((h - sat - sab - 12) / H, w * 0.46 / W); tx = (w - W * s) / 2; ty = sat + (h - sat - sab - H * s) / 2; dw = Math.min(520, tx - 24 - safe.left); dx = safe.left + (tx - safe.left - dw) / 2; dy = sat + 58; }
  else {
    let top = sat + 6; const total = H + W * DH / DW + 14;
    s = Math.min((w - 10) / W, (h - top - sab - 6) / total);
    if ((w - W * s) / 2 < 58) { top = sat + 54; s = Math.min((w - 10) / W, (h - top - sab - 6) / total); }
    dw = W * s; tx = dx = (w - dw) / 2; const spare = Math.max(0, h - top - sab - total * s - 6); dy = top + spare * 0.25; ty = dy + dw * DH / DW + 12 * s;
  }
  // whole dots look crispest; if that would leave the display small, shrink a bigger one to fit
  const n = dw * dpr / DW, whole = Math.max(1, Math.floor(n)), snug = whole / n > 0.85, dot = snug ? whole : whole + 1, dcss = snug ? dot * DW / dpr : dw;
  dmd.resize(dot);
  Object.assign($('dmd').style, { width: `${dcss}px`, height: `${dcss * DH / DW}px`, left: `${dx + (dw - dcss) / 2}px`, top: `${dy}px` });
  Object.assign($('table').style, { width: `${W * s}px`, height: `${H * s}px`, left: `${tx}px`, top: `${ty}px` });
  view.resize(Math.round(Math.min(s * dpr, Math.sqrt(2.4e6 / (W * H))) * (quality ?? 1) * 100) / 100);
  const beside = tx >= 60, ny = beside ? ty + H * s * 0.42 : Math.min(h - sab - 56, ty + H * s + 8);
  Object.assign($('nudgeL').style, { left: `${beside ? tx - 56 : 12 + safe.left}px`, top: `${ny}px` });
  Object.assign($('nudgeR').style, { left: `${beside ? tx + W * s + 6 : w - 62 - safe.right}px`, top: `${ny}px` });
  $('goals').hidden = !wide || tx < 200;
  Object.assign($('goals').style, { left: `${tx + W * s + 66}px`, top: `${sat + 62}px`, width: `${Math.min(300, tx - 82)}px` });
  box = { s, tx, ty, w };
}
const safe = { top: 0, right: 0, bottom: 0, left: 0 };
function measureSafe() { const p = el('div'); p.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(p); const c = getComputedStyle(p); for (const k of ['Top', 'Right', 'Bottom', 'Left']) safe[k.toLowerCase()] = parseFloat(c[`padding${k}`]) || 0; p.remove(); }
const relayout = () => { measureSafe(); fit(); };
new ResizeObserver(relayout).observe($('stage')); addEventListener('resize', relayout); addEventListener('orientationchange', () => setTimeout(relayout, 250));

// ---- controls ----
const held = new Map();     // finger -> 'left' | 'right'
const keys = { left: false, right: false };
// a tap can come and go between two frames, so each one lifts the flipper for at least 3 ticks
const tapped = { left: 0, right: 0 };
let plunge = null, nudge = 0, pad = {}, launch = null;
const beginPlunge = (y = 0) => { if (!plunge) plunge = { t: 0, y, pull: 0 }; };
/** A quick tap is always enough to get the ball out; holding or pulling back adds power. */
const power = () => (plunge ? Math.min(1, Math.max(plunge.t / 70, plunge.pull)) : 0);
const endPlunge = () => { if (plunge) { launch = 0.48 + 0.52 * power(); plunge = null; } };

const stage = $('stage');
stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  e.preventDefault(); sound.unlock();
  if (mode === 'menu') { start(); return; }
  if (mode !== 'play' || paused) return;
  const side = e.clientX < innerWidth / 2 ? 'left' : 'right';
  // the table keeps the finger: if what is under it is redrawn, the lift would otherwise be lost
  try { stage.setPointerCapture(e.pointerId); } catch { /* already lifted */ }
  held.set(e.pointerId, side); tapped[side] = 3;
  if (game.waiting) { beginPlunge(e.clientY); plunge.id = e.pointerId; }
});
stage.addEventListener('pointermove', (e) => { if (plunge?.id === e.pointerId) plunge.pull = Math.max(0, (e.clientY - plunge.y) / 150); });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, (e) => { held.delete(e.pointerId); if (plunge?.id === e.pointerId) endPlunge(); });
// and whatever else goes astray, no fingers on the glass means nothing is held
for (const ev of ['touchstart', 'touchend', 'touchcancel']) addEventListener(ev, (e) => {
  if (e.touches.length === 0) held.clear();
  else if (ev === 'touchstart' && e.touches.length === 1) for (const id of [...held.keys()].slice(0, -1)) held.delete(id);
}, { passive: true, capture: true });
stage.addEventListener('contextmenu', (e) => e.preventDefault());
// Fast tapping is double-tap-to-zoom to an iPad, which slides the page about whatever the page says about zooming.
// Cancelling the end of each touch stops that; the pause button needs its click, so it is left alone.
stage.addEventListener('touchend', (e) => { if (e.cancelable && !e.target.closest('#pause')) e.preventDefault(); }, { passive: false });
for (const ev of ['gesturestart', 'dblclick']) addEventListener(ev, (e) => e.preventDefault(), { passive: false });
addEventListener('scroll', () => { if (scrollX || scrollY) scrollTo(0, 0); }); // and if it slides anyway, put it back
for (const ev of ['touchend', 'click']) addEventListener(ev, () => sound.unlock(), { passive: true, capture: true });
for (const [id, d] of [['nudgeL', -1], ['nudgeR', 1]]) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); nudge = d; });

// shoving the tablet itself. iPads ask first, and only when asked from a tap
const shake = new Shake();
let motion = 'unasked';
function askMotion() {
  const ask = globalThis.DeviceMotionEvent?.requestPermission;
  if (!ask || !opts.shake || motion !== 'unasked') return;
  motion = 'asking';
  ask.call(DeviceMotionEvent).then((r) => { motion = r; }, () => { motion = 'unasked'; }); // not from a tap: try at the next one
}
for (const ev of ['touchend', 'click']) addEventListener(ev, () => { if (mode === 'play') askMotion(); }, { passive: true });
addEventListener('devicemotion', (e) => {
  if (!opts.shake || mode !== 'play' || paused) return;
  const d = shake.feel(e, window.orientation ?? screen.orientation?.angle ?? 0, performance.now());
  if (d) nudge = d;
});

const KEYS = { ArrowLeft: 'left', KeyZ: 'left', ShiftLeft: 'left', KeyA: 'left', ArrowRight: 'right', Slash: 'right', ShiftRight: 'right', KeyL: 'right', KeyM: 'mute', KeyP: 'pause', Escape: 'pause', Space: 'plunge', ArrowDown: 'plunge', Enter: 'plunge', ArrowUp: 'nudge' };
addEventListener('keydown', (e) => {
  const k = KEYS[e.code]; if (!k || e.metaKey || e.ctrlKey) return;
  if (!$('panel').hidden) { if (k === 'pause' && paused) resume(); return; }
  e.preventDefault(); if (e.repeat) return; sound.unlock();
  if (mode === 'menu') { if (k === 'plunge') start(); return; }
  if (k in keys) { keys[k] = true; tapped[k] = 3; } else if (k === 'plunge') { if (game.waiting) beginPlunge(); } else if (k === 'nudge') nudge = Math.random() < 0.5 ? -1 : 1; else if (k === 'pause') pause(); else if (k === 'mute') { opts.music = opts.music ? 0 : 0.6; applyOpts(); }
});
addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k in keys) keys[k] = false; if (k === 'plunge') endPlunge(); });
addEventListener('blur', () => { keys.left = keys.right = false; held.clear(); });

function pollPad() {
  const on = {};
  for (const p of navigator.getGamepads?.() ?? []) { if (!p) continue; const b = (i) => p.buttons[i]?.pressed; if (b(4) || b(6) || b(14)) on.left = true; if (b(5) || b(7) || b(1)) on.right = true; if (b(0)) on.plunge = true; if (b(12)) on.nudge = true; if (b(9)) on.pause = true; }
  if (on.plunge && !pad.plunge) { if (mode === 'menu') start(); else if (game.waiting) beginPlunge(); } if (!on.plunge && pad.plunge) endPlunge();
  if (on.nudge && !pad.nudge) nudge = 1; if (on.pause && !pad.pause && mode === 'play') (paused ? resume : pause)();
  pad = on;
}

/** Table left and right from screen left and right: turned over, they swap. */
function input() {
  let left = keys.left || !!pad.left, right = keys.right || !!pad.right;
  for (const s of held.values()) if (s === 'left') left = true; else right = true;
  if (tapped.left > 0) { tapped.left--; left = true; }
  if (tapped.right > 0) { tapped.right--; right = true; }
  const flip = game.power.topsy > 0;
  const out = flip ? { left: right, right: left, nudge: -nudge } : { left, right, nudge };
  nudge = 0;
  if (launch !== null) { out.launch = launch; launch = null; }
  return out;
}

// ---- menus ----
const WHO = { 1: 'One player', 2: 'Two players, taking turns', 3: 'Three players, taking turns', 4: 'Four players, taking turns', b: 'Two of you, one flipper each, one score!' };
function setPlayers(p) { opts.players = WHO[p] ? String(p) : '1'; for (const b of document.querySelectorAll('[data-p]')) b.classList.toggle('on', b.dataset.p === opts.players); $('whoText').textContent = WHO[opts.players]; saveOpts(); }
for (const b of document.querySelectorAll('[data-p]')) b.addEventListener('click', () => { setPlayers(b.dataset.p); ui(); });
for (const b of document.querySelectorAll('[data-open]')) b.addEventListener('click', () => { ui(); PANELS[b.dataset.open](); });
$('play').addEventListener('click', () => start());
$('pause').addEventListener('click', () => pause());
/** The click of a button. Whatever state the sound is in, the button must still do its job. */
const ui = () => { try { sound.unlock(); if (sound.ready) sound.effect({ t: 'ui' }); } catch { /* silent, then */ } };
// iPads don't always turn a tap into a click: not with another finger or a palm on the glass, for one. The
// button lights up and nothing happens. So a finger that goes down and up on a button presses it here.
const downOn = new Map(); // finger -> where it went down
addEventListener('touchstart', (e) => { for (const t of e.changedTouches) { const b = t.target.closest?.('button'); if (b && b.id !== 'arcade-home' && !b.classList.contains('nudge')) downOn.set(t.identifier, { b, x: t.clientX, y: t.clientY }); } }, { passive: true, capture: true });
addEventListener('touchcancel', (e) => { for (const t of e.changedTouches) downOn.delete(t.identifier); }, { passive: true, capture: true });
addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) {
    const d = downOn.get(t.identifier); downOn.delete(t.identifier);
    if (!d || !e.cancelable || Math.hypot(t.clientX - d.x, t.clientY - d.y) > 20) continue; // slid off, or was scrolling
    e.preventDefault(); if (d.b.isConnected && !d.b.disabled) d.b.click();
  }
}, { passive: false });

function panel(title, body, buttons) {
  $('title').textContent = title; $('body').replaceChildren(...[body].flat()); $('body').scrollTop = 0;
  $('foot').replaceChildren(...buttons.map(([label, fn]) => { const b = el('button', { type: 'button', textContent: label }); b.addEventListener('click', () => { ui(); fn(); }); return b; }));
  $('panel').hidden = false;
}
const close = () => { $('panel').hidden = true; };
function pause() { if (mode !== 'play' || game.over || paused) return; paused = true; held.clear(); keys.left = keys.right = false; plunge = null; panel('PAUSED', settings(), [['Quit', () => { finish(true); }], ['Resume', resume]]); }
function resume() { paused = false; close(); }

function creatureCanvas(s, o = {}) { const d = Math.min(2, devicePixelRatio || 1), c = el('canvas', { width: 76 * d, height: 70 * d }); c.style.cssText = 'width:76px;height:70px'; const x = c.getContext('2d'); x.scale(d, d); x.translate(38, 41); drawCreature(x, s, 21, 1, o); if (o.silhouette) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#140c2a'; x.fillRect(-60, -60, 120, 120); } return c; }

function settings() {
  const rows = [
    ['Music', '', 'music', [['Off', 0], ['Low', 0.3], ['Mid', 0.6], ['Loud', 1]]], ['Sound effects', '', 'sfx', [['Off', 0], ['Low', 0.4], ['Mid', 0.8], ['Loud', 1.2]]],
    ['Announcer', 'A voice calls out the big moments', 'voice', [['Off', false], ['On', true]]],
    ['Calm lights', 'Softer flashes and less shaking', 'calm', [['Off', false], ['On', true]]],
    ['Shove to nudge', 'Push the iPad sideways to slide the balls the other way', 'shake', [['Off', false], ['On', true]]],
    ['Ball speed', '', 'speed', [['Normal', 1], ['Slow', 0.8], ['Slower', 0.65]]],
    ['Helping hand', 'A post between the flippers and a longer ball saver', 'help', [['Off', false], ['On', true]]],
    ['Balls', '', 'balls', [['3', 3], ['5', 5]]],
    ['All worlds open', 'In Worlds, without finding them first', 'all', [['Off', false], ['On', true]]],
  ];
  const list = rows.map(([name, note, key, choices]) => {
    const pick = el('div', { className: 'pick' });
    for (const [label, v] of choices) { const b = el('button', { type: 'button', textContent: label, className: opts[key] === v ? 'on' : '' }); b.addEventListener('click', () => { opts[key] = v; for (const o of pick.children) o.classList.toggle('on', o === b); applyOpts(); ui(); }); pick.append(b); }
    return el('div', { className: 'item' }, el('div', { className: 'grow' }, el('b', { textContent: name }), el('small', { textContent: note })), pick);
  });
  return [...list, el('p', { textContent: 'Slower balls, the helping hand and 5 balls have their own high-score table. They start with the next game, except ball speed.' })];
}

const PANELS = {
  settings: () => panel('SETTINGS', settings(), [['Done', close]]),
  worlds: () => panel('BONUS WORLDS', [el('p', { textContent: 'Find a world in a game to play it here whenever you like. Creatures you catch are kept.' }), ...Object.entries(WORLDS).map(([id, w]) => {
    const open = save.unlocked[id] || opts.all, how = { blocks: 'Hit all three pickaxe targets, then the portal', safari: 'Make two ramps, then the portal', boss: 'Hit the bumpers 12 times, then the portal' }[id];
    const b = el('button', { type: 'button', className: 'big', disabled: !open }, open ? w.name : '? ? ?', el('small', { textContent: open ? w.hint.toLowerCase().replace(/^./, (c) => c.toUpperCase()) : how })); b.style.borderColor = w.color; b.addEventListener('click', () => { ui(); start(id); }); return b;
  })], [['Back', close]]),
  creatures: () => { const n = Object.keys(save.caught).length; panel(`CREATURES ${n} / ${CREATURES.length}`, [el('div', { className: 'grid' }, ...CREATURES.map((s) => { const got = save.caught[s.id]; return el('div', { className: `tile r${s.r}${got ? '' : ' no'}` }, creatureCanvas(s, got ? { shiny: !!save.shiny[s.id] } : { silhouette: true }), got ? s.name : '???', el('small', { textContent: got ? `Caught ${got}${save.shiny[s.id] ? ' \u2728' : ''}` : RARITY[s.r].name.toLowerCase() })); }))], [['Back', close]]); },
  trophies: () => panel(`TROPHIES ${TROPHIES.filter((t) => save.trophies[t.id]).length} / ${TROPHIES.length}`, TROPHIES.map((t) => { const got = save.trophies[t.id]; return el('div', { className: `item${got ? ' got' : ''}` }, el('div', { className: 'medal', textContent: '\u{1F3C6}' }), el('div', { className: 'grow' }, el('b', { textContent: got || !t.secret ? t.name : 'Secret' }), el('small', { textContent: got || !t.secret ? t.how : 'Keep playing...' }))); }), [['Back', close]]),
  balls: () => panel('CHOOSE YOUR BALL', el('div', { className: 'grid' }, ...BALLS.map((b) => {
    const open = !b.need || save.trophies[b.need], t = el('button', { type: 'button', className: `tile${skin() === b ? ' on' : ''}${open ? '' : ' no'}` }), c = el('canvas', { width: 120, height: 120 }); c.style.cssText = 'width:60px;height:60px';
    const x = c.getContext('2d'); x.drawImage(ballPicture(b), 4, 4, 112, 112); if (!open) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillRect(0, 0, 120, 120); }
    t.append(c, b.name, el('small', { textContent: open ? '' : TROPHIES.find((q) => q.id === b.need).how })); t.addEventListener('click', () => { if (!open) return; ui(); opts.skin = b.id; applyOpts(); PANELS.balls(); }); return t;
  })), [['Done', close]]),
  scores: () => panel('HIGH SCORES', scoreBoard([false, true]), [['Back', close]]),
};
function scoreTable(list, mine) { return el('table', {}, ...list.map((s, i) => el('tr', { className: s === mine ? 'new' : '' }, el('td', { textContent: i + 1 }), el('td', { textContent: s.name }), el('td', { textContent: commas(s.score) })))); }

/** The world's scores, or this device's at the press of a button. `mine`: the scores just made. */
function scoreBoard(tables, mine = []) {
  const box = el('div'), pick = el('div', { className: 'pick boards' });
  let where = 'global', reached = null; // null: still asking
  const draw = () => {
    for (const b of pick.children) b.classList.toggle('on', b.dataset.w === where);
    const all = tables.map((easy) => [easy, where === 'global' ? online.list(easy) : table(easy)]);
    const some = all.some(([, l]) => l.length), note = where !== 'global' ? '' : reached === false ? 'Can\u2019t reach the world\u2019s scores just now.' : reached === null && !some ? 'Fetching...' : '';
    box.replaceChildren(...(note ? [el('p', { textContent: note })] : []), ...(some || note ? [] : [el('p', { textContent: 'Nobody yet. Go and be the first!' })]),
      ...all.filter(([, l]) => l.length).flatMap(([easy, l]) => [...(easy ? [el('p', { textContent: 'With a helping hand' })] : []), scoreTable(l, l.find((s) => mine.some((m) => m.name === s.name && m.score === s.score)))]));
  };
  for (const [w, label] of [['global', 'Global'], ['local', 'This device']]) { const b = el('button', { type: 'button', textContent: label }); b.dataset.w = w; b.addEventListener('click', () => { ui(); where = w; draw(); }); pick.append(b); }
  draw();
  online.flush().then(() => online.refresh()).then((ok) => { reached = ok; draw(); });
  return [pick, box];
}

function toast(big, small) { const t = $('toast'); t.replaceChildren(big, el('small', { textContent: small })); t.hidden = true; void t.offsetWidth; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3200); }

// ---- the end of a game ----
function finish(quit = false) {
  mode = 'over'; paused = false; store.set('save', save);
  if (game.only) { panel(WORLDS[game.only].name, el('p', { textContent: `You scored ${commas(game.p.score)}` }), [['Menu', attract], ['Again', () => start(game.only)]]); if (quit) attract(); return; }
  const list = table(easyGame), top = Math.max(...game.players.map((p) => p.score)); last = top;
  if (!easyGame && top > store.get('highscore', 0)) store.set('highscore', top); // shown on the arcade's front screen
  const queue = game.players.filter((p) => p.score > 0 && (list.length < 8 || p.score > list.at(-1).score || online.makes(p.score, easyGame)));
  // kept straight away under the last name used, so nothing can lose them; the initials are filled in after
  const easy = easyGame, keep = () => store.set(easy ? 'scores.easy' : 'scores', list);
  for (const p of queue) { p.entry = { name: opts.name, score: p.score }; list.push(p.entry); }
  list.sort((a, b) => b.score - a.score); list.length = Math.min(8, list.length); keep();
  const unnamed = () => store.set('unnamed', queue.map((p) => ({ ...p.entry, easy })));
  unnamed();
  const ask = () => { const p = queue[0]; if (!p) return results(); initials(p, (name) => { if (queue[0] !== p) return; queue.shift(); const s = p.entry; s.name = name; keep(); unnamed(); online.submit({ ...s, easy }).then((rank) => { if (rank && rank <= 200) toast(`\u{1F30D} Number ${rank} in the world!`, `${name}: ${commas(s.score)}`); }); ask(); }); };
  const results = () => {
    const body = [];
    if (game.players.length > 1) { const best = [...game.players].sort((a, b) => b.score - a.score); body.push(el('p', { textContent: `Player ${best[0].n + 1} wins!` }), scoreTable(best.map((p) => ({ name: `Player ${p.n + 1}`, score: p.score })))); }
    if (game.buddies) { const [a, b] = game.p.credit, l = Math.round(a / Math.max(1, a + b) * 100); body.push(el('p', { textContent: `Left flipper made ${l}% of the points, right flipper ${100 - l}%. ${Math.abs(l - 50) < 12 ? 'What a team!' : l > 50 ? 'Left was on fire!' : 'Right was on fire!'}` })); }
    body.push(...scoreBoard([easyGame], game.players.flatMap((p) => p.entry ?? [])));
    panel(commas(top), body, [['Menu', attract], ['Play again', () => start()]]);
  };
  ask();
}

function initials(p, done) {
  const from = performance.now() + 700, early = () => performance.now() < from; // still hammering the flippers
  let name = ''; const show = el('div', { className: 'initials' }), draw = () => { show.textContent = name.padEnd(3, '_'); };
  const pad = el('div', { className: 'letters' }, ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((ch) => { const b = el('button', { type: 'button', textContent: ch }); b.addEventListener('click', () => { if (early()) return; if (name.length < 3) name += ch; draw(); ui(); }); return b; }), (() => { const b = el('button', { type: 'button', textContent: '\u232B' }); b.setAttribute('aria-label', 'Delete'); b.addEventListener('click', () => { ui(); name = name.slice(0, -1); draw(); }); return b; })());
  draw(); panel('NEW HIGH SCORE!', [el('p', { textContent: `${game.players.length > 1 ? `Player ${p.n + 1}: ` : ''}${commas(p.score)}. Who are you?` }), show, pad], [[`Use ${opts.name}`, () => { if (!early()) done(opts.name); }], ['OK', () => { if (early()) return; name ||= opts.name; opts.name = name; saveOpts(); done(name); }]]);
}

// ---- the loop ----
const STEP = 1000 / 60;
let slow = 0, frames = 0, before = null; // before: how slow it was at the last drop in quality
/** A tablet that can't keep up gets a smaller picture rather than a slower game. If that
    doesn't help (iPads in Low Power Mode stop at 30 a second whatever you draw), undo it. */
function adapt(raw) {
  if (raw > 200 || quality === null || document.hidden) return;
  slow += raw > 24 ? 1 : 0;
  if (++frames < 180) return;
  if (before !== null && slow > before * 0.8) { quality = 1; view.light = 1; fit(); quality = null; }
  else if (slow > 70 && quality > 0.6) { before = slow; quality -= 0.2; view.light -= 0.25; fit(); }
  slow = frames = 0;
}
let prev = 0, acc = 0, rest = 0, overAt = 0, goalsAt = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = now - (prev || now), dt = Math.min(100, raw); prev = now;
  adapt(raw);
  pollPad();
  const events = [];
  if (!paused) {
    acc += dt * (mode === 'play' ? opts.speed : 1) * (game.gasp ? 0.8 : 1);
    while (acc >= STEP) {
      acc -= STEP;
      if (plunge) { if (!game.waiting) plunge = null; else { plunge.t++; if (plunge.t % 5 === 0 && power() < 1) events.push({ t: 'charge', q: power() }); } }
      game.step(bot ? bot.input(game) : input());
      events.push(...game.events); game.events.length = 0;
    }
    view.plunge = power();
  }
  if (events.length) {
    view.consume(events, game); dmd.consume(bot ? events.filter((e) => e.t !== 'msg') : events);
    if (!bot) { try { sound.consume(events); } catch { /* the game goes on */ } for (const e of events) { if (e.t === 'trophy') { const t = TROPHIES.find((x) => x.id === e.id), b = BALLS.find((x) => x.need === e.id); toast(`\u{1F3C6} ${t.name}`, b ? `New ball: ${b.name}!` : t.how); } if (['trophy', 'caught', 'unlock'].includes(e.t)) store.set('save', save); } }
  }
  const flip = game.power.topsy > 0 && mode === 'play' ? game.view : null;
  $('table').className = flip ?? '';
  // nobody is watching the table behind the scores, so leave the tablet free to answer the buttons
  rest += dt; const idle = mode === 'over' && rest < 120;
  if (!idle) view.draw(game, paused ? 0 : Math.min(100, rest) / 1000, { view: flip, snow: december && game.world === 'space' });
  if (!idle) { dmd.draw(game, Math.min(100, rest) / 1000, { scores: table(false), last }); rest = 0; }
  try { sound.heat = game.heat; sound.play(paused ? null : mode === 'menu' ? 'ready' : game.music); sound.pump(); } catch { /* the game goes on */ }
  if (now > goalsAt && !$('goals').hidden) { goalsAt = now + 300; goals(); }
  if (mode === 'play' && game.over) { overAt ||= now + 1600; if (now > overAt) { overAt = 0; finish(); } } else overAt = 0;
  if (game.demo && game.over) attract();
}

function goals() {
  const p = game.p, row = (name, q, c, lit) => { const d = el('div', { className: lit ? 'lit' : '', textContent: lit ? `${name}: READY!` : name }); d.style.setProperty('--c', c); d.style.setProperty('--q', `${Math.round(Math.min(1, lit ? 1 : q) * 100)}%`); d.append(el('i')); return d; };
  $('goals').replaceChildren(...Object.entries(WORLDS).map(([w, d]) => row(d.name, p.count[w] / game.need(w), d.color, p.lit[w])), row('MULTIBALL', (p.locks + (p.lockLit ? 0.5 : p.bankR.filter(Boolean).length / 6)) / game.locksNeeded, '#5cff9a', p.lockLit), row('SUPERNOVA', (Object.values(p.visits).filter((n) => n > p.wizards).length + Math.min(3, p.played)) / 6, '#ff5cc8', game.wizardLit));
}

document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(); sound.ctx?.suspend?.(); } else sound.unlock(); });
window.__pin = { get game() { return game; }, view, dmd, sound, save, opts, start, attract, get mode() { return mode; } }; // debug handle

// on its own (not in the arcade) and not yet on a home screen: say how to put it there
if (document.querySelector('link[rel=manifest]') && navigator.standalone === false) $('install').hidden = false;
// scores from a game that was closed before the initials went in
const left = store.get('unnamed', []); store.set('unnamed', []);
Promise.all(left.map((s) => online.submit(s))).then(() => online.flush()).then(() => online.refresh());

relayout(); applyOpts(); attract();
// paint the other worlds while nothing is happening, so going into one doesn't stutter
['blocks', 'safari', 'arena'].forEach((w, i) => setTimeout(() => view.layer(w), 1200 + i * 700));
requestAnimationFrame(frame);
