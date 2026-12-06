// Main controller for Baubocalypse: setup modal, 10-second question loop,
// auto-submitting number pad, localStorage persistence (`bauble.*`), and 60fps
// animation loop driving FestiveScene + TreePhysics + FestiveAudio.

import { ALL_TABLES, DEFAULT_TABLES, BAUBLE_STYLES, QuestionDeck } from './questions.js';
import { TreePhysics, MAX_QUESTION_SECONDS, DIFFICULTIES } from './physics.js';
import { FestiveScene } from './scene.js';
import { FestiveAudio } from './audio.js';

const STORAGE_SETTINGS = 'bauble.settings';
const STORAGE_HIGH = 'bauble.highscore';
const STORAGE_BEST_BY_DIFF = 'bauble.bestByDiff';

const $ = (sel) => document.querySelector(sel);

// --- Persistence (`bauble.*` prefix shared cleanly with the Arcade) ---
function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_SETTINGS) || '{}');
    const tables = Array.isArray(raw.tables)
      ? raw.tables.map(Number).filter((n) => n >= 1 && n <= 12)
      : DEFAULT_TABLES.slice();
    return {
      tables: tables.length ? tables : DEFAULT_TABLES.slice(),
      difficulty: DIFFICULTIES[raw.difficulty] ? raw.difficulty : 'medium',
      muted: !!raw.muted,
    };
  } catch {
    return { tables: DEFAULT_TABLES.slice(), difficulty: 'medium', muted: false };
  }
}

function saveSettings(s) {
  try {
    localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(s));
  } catch {}
}

function loadHighScores() {
  let overall = 0;
  let byDiff = { easy: 0, medium: 0, hard: 0 };
  try {
    overall = Math.max(0, Number(localStorage.getItem(STORAGE_HIGH)) || 0);
    const parsed = JSON.parse(localStorage.getItem(STORAGE_BEST_BY_DIFF) || '{}');
    for (const k of ['easy', 'medium', 'hard']) {
      byDiff[k] = Math.max(0, Number(parsed[k]) || 0);
    }
    overall = Math.max(overall, byDiff.easy, byDiff.medium, byDiff.hard);
  } catch {}
  return { overall, byDiff };
}

function recordScore(diffId, count) {
  const scores = loadHighScores();
  const isNewOverall = count > scores.overall;
  const isNewDiff = count > (scores.byDiff[diffId] || 0);
  scores.overall = Math.max(scores.overall, count);
  scores.byDiff[diffId] = Math.max(scores.byDiff[diffId] || 0, count);
  try {
    localStorage.setItem(STORAGE_HIGH, String(scores.overall));
    localStorage.setItem(STORAGE_BEST_BY_DIFF, JSON.stringify(scores.byDiff));
  } catch {}
  return { scores, isNewRecord: isNewOverall || isNewDiff };
}

// --- Core instances ---
const settings = loadSettings();
let highScores = loadHighScores();

const audio = new FestiveAudio();
audio.setMuted(settings.muted);

const deck = new QuestionDeck(settings.tables);
const tree = new TreePhysics(settings.difficulty);
const canvas = $('#tree-canvas');
const scene = new FestiveScene(canvas);

// --- UI Elements ---
const scoreVal = $('#score-val');
const bestVal = $('#best-val');
const strainFill = $('#strain-fill');
const muteBtn = $('#mute-btn');
const menuBtn = $('#menu-btn');

const setupOverlay = $('#setup-overlay');
const overOverlay = $('#over-overlay');
const tableGrid = $('#table-grid');
const startBtn = $('#start-btn');
const againBtn = $('#again-btn');
const changeBtn = $('#change-btn');

const baubleDot = $('#bauble-dot');
const baubleTierName = $('#bauble-tier-name');
const clockText = $('#clock-text');
const timerFill = $('#timer-fill');
const promptText = $('#prompt-text');
const answerBox = $('#answer-box');
const answerVal = $('#answer-val');
const answerCaret = $('#answer-caret');
const numpad = $('#numpad');

// --- Game State ---
// state: 'setup' | 'playing' | 'timeout_reveal' | 'bucking' | 'over'
let state = 'setup';
let currentQuestion = null;
let questionElapsed = 0;
let typed = '';
let revealRemaining = 0;
let overDelayRemaining = 0;
let fastestAnswer = null;
let highestTierEarned = 0;

// --- Resize Handling ---
function fitCanvas() {
  const pane = $('#tree-pane');
  scene.resize(pane.clientWidth, pane.clientHeight, window.devicePixelRatio || 1);
}
new ResizeObserver(fitCanvas).observe($('#tree-pane'));
addEventListener('resize', fitCanvas);
fitCanvas();

// --- Setup UI Wiring ---
function renderSetupChoices() {
  // Times-table chips 1..12
  tableGrid.replaceChildren(...ALL_TABLES.map((n) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const active = settings.tables.includes(n);
    btn.className = `table-chip${active ? ' active' : ''}`;
    btn.textContent = `${n}×`;
    btn.setAttribute('aria-pressed', String(active));
    btn.addEventListener('click', () => {
      audio.tapKey(n);
      const idx = settings.tables.indexOf(n);
      if (idx >= 0) {
        if (settings.tables.length > 1) settings.tables.splice(idx, 1);
      } else {
        settings.tables.push(n);
        settings.tables.sort((a, b) => a - b);
      }
      saveSettings(settings);
      renderSetupChoices();
    });
    return btn;
  }));

  // Difficulty cards
  document.querySelectorAll('.diff-btn').forEach((btn) => {
    const d = btn.dataset.diff;
    btn.classList.toggle('active', settings.difficulty === d);
  });
  for (const d of ['easy', 'medium', 'hard']) {
    const el = document.querySelector(`[data-best-for="${d}"]`);
    const b = highScores.byDiff[d] || 0;
    if (el) el.textContent = b ? `Best: ${b}` : '';
  }

  muteBtn.textContent = settings.muted ? '🔇' : '🔊';
  bestVal.textContent = String(highScores.overall);
}

document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.tapKey(5);
    const p = btn.dataset.preset;
    settings.tables = p === 'all' ? ALL_TABLES.slice() : p.split(',').map(Number);
    saveSettings(settings);
    renderSetupChoices();
  });
});

document.querySelectorAll('.diff-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.tapKey(3);
    settings.difficulty = btn.dataset.diff;
    saveSettings(settings);
    renderSetupChoices();
  });
});

muteBtn.addEventListener('click', () => {
  settings.muted = !settings.muted;
  audio.setMuted(settings.muted);
  saveSettings(settings);
  muteBtn.textContent = settings.muted ? '🔇' : '🔊';
});

menuBtn.addEventListener('click', () => {
  audio.tapKey(1);
  openSetup();
});

function openSetup() {
  state = 'setup';
  audio.stopMusic();
  highScores = loadHighScores();
  renderSetupChoices();
  overOverlay.hidden = true;
  setupOverlay.hidden = false;
}

function updateHud() {
  scoreVal.textContent = String(tree.score);
  bestVal.textContent = String(Math.max(highScores.overall, tree.score));
  const pct = Math.min(100, Math.round(tree.maxStrain * 100));
  strainFill.style.width = `${pct}%`;
  strainFill.classList.toggle('danger', tree.maxStrain >= 0.78 && !tree.bucked);
  audio.setStrain(tree.maxStrain);
}

function presentNextQuestion() {
  currentQuestion = deck.next();
  questionElapsed = 0;
  typed = '';
  answerBox.classList.remove('reveal-timeout');
  answerCaret.hidden = false;
  answerVal.textContent = '';

  promptText.textContent = currentQuestion.prompt;
  const st = currentQuestion.style;
  baubleDot.style.background = st.base[1];
  baubleDot.style.boxShadow = `0 0 9px ${st.glow}`;
  baubleTierName.textContent = st.name;

  clockText.textContent = `${MAX_QUESTION_SECONDS.toFixed(1)}s`;
  timerFill.style.width = '0%';
}

function startNewGame() {
  audio.ensure();
  deck.setTables(settings.tables);
  tree.setDifficulty(settings.difficulty);
  tree.reset();
  scene.resetDynamics();

  fastestAnswer = null;
  highestTierEarned = 0;

  setupOverlay.hidden = true;
  overOverlay.hidden = true;

  updateHud();
  presentNextQuestion();
  state = 'playing';
  audio.startMusic();
}

startBtn.addEventListener('click', startNewGame);
againBtn.addEventListener('click', startNewGame);
changeBtn.addEventListener('click', openSetup);

function getAnswerBoxPosInTreeCanvas() {
  const cRect = canvas.getBoundingClientRect();
  const aRect = answerBox.getBoundingClientRect();
  return {
    x: clampToCanvas(aRect.left + aRect.width / 2 - cRect.left, scene.w),
    y: clampToCanvas(aRect.top + aRect.height / 2 - cRect.top, scene.h),
  };
}

function clampToCanvas(v, max) {
  return Math.max(20, Math.min(max - 20, v));
}

function commitPlacement(elapsedSeconds, timedOut) {
  const q = currentQuestion;
  const result = tree.placeBauble({ elapsedSeconds, timedOut, question: q });

  if (!timedOut && !result.bucked) {
    fastestAnswer = fastestAnswer == null ? elapsedSeconds : Math.min(fastestAnswer, elapsedSeconds);
  }
  if (!result.bucked) {
    highestTierEarned = Math.max(highestTierEarned, q.tier);
  }

  scene.notifyPlacement(result, getAnswerBoxPosInTreeCanvas());
  updateHud();

  if (result.bucked) {
    state = 'bucking';
    overDelayRemaining = 2.15;
    promptText.textContent = 'UH OH… TOO MUCH MOMENT!';
    answerCaret.hidden = true;
    return;
  }

  if (result.maxStrain > 0.72) {
    audio.branchCreak((result.maxStrain - 0.72) / 0.28);
  }

  if (timedOut) {
    // Briefly show the right answer so kids learn the tricky fact!
    state = 'timeout_reveal';
    revealRemaining = 0.72;
    answerBox.classList.add('reveal-timeout');
    answerCaret.hidden = true;
    answerVal.textContent = `= ${q.answerText}`;
  } else {
    presentNextQuestion();
  }
}

// --- Instant Auto-Submitting Number Pad ---
function handleInputKey(key) {
  if (state !== 'playing' || !currentQuestion) return;

  if (key === 'clear') {
    typed = '';
    audio.tapKey(0);
  } else if (key === 'back') {
    typed = typed.slice(0, -1);
    audio.tapKey(1);
  } else if (/^\d$/.test(key)) {
    // Max times-table answer (12 x 12 = 144) has 3 digits; rolling over cleanly
    // ensures a child never gets "stuck" if they typed 3 wrong digits first.
    if (typed.length >= 3) typed = key;
    else typed += key;
    audio.tapKey(Number(key));
  } else {
    return;
  }

  answerVal.textContent = typed;

  // Auto-submit the instant the typed digits equal the right answer!
  if (typed === currentQuestion.answerText) {
    audio.correctAnswer(questionElapsed, currentQuestion.tier);
    commitPlacement(questionElapsed, false);
  }
}

numpad.addEventListener('pointerdown', (e) => {
  const btn = e.target.closest('[data-key]');
  if (!btn) return;
  e.preventDefault();
  btn.classList.add('pressed');
  const release = () => btn.classList.remove('pressed');
  btn.addEventListener('pointerup', release, { once: true });
  btn.addEventListener('pointercancel', release, { once: true });
  btn.addEventListener('pointerleave', release, { once: true });
  handleInputKey(btn.dataset.key);
});

addEventListener('keydown', (e) => {
  if (state === 'setup' || state === 'over') {
    if (e.key === 'Enter') {
      e.preventDefault();
      startNewGame();
    }
    return;
  }
  if (e.key >= '0' && e.key <= '9') {
    e.preventDefault();
    handleInputKey(e.key);
  } else if (e.key === 'Backspace') {
    e.preventDefault();
    handleInputKey('back');
  } else if (e.key === 'Escape' || e.key === 'Delete' || e.key.toLowerCase() === 'c') {
    e.preventDefault();
    handleInputKey('clear');
  }
});

function showGameOver() {
  state = 'over';
  const finalCount = tree.score;
  const { scores, isNewRecord } = recordScore(settings.difficulty, finalCount);
  highScores = scores;
  bestVal.textContent = String(highScores.overall);

  $('#new-best-ribbon').hidden = !isNewRecord || finalCount === 0;
  $('#final-score').textContent = String(finalCount);
  $('#final-score-unit').textContent = finalCount === 1 ? 'Bauble Hung' : 'Baubles Hung';
  $('#sum-fastest').textContent = fastestAnswer != null ? `${fastestAnswer.toFixed(1)}s` : '—';
  $('#sum-rarest').textContent = highestTierEarned ? BAUBLE_STYLES[highestTierEarned].name.split(' ').pop() : '—';
  $('#sum-diff').textContent = DIFFICULTIES[settings.difficulty].name;

  overOverlay.hidden = false;
}

// --- 60fps Main Animation Loop ---
let lastTime = 0;
function frame(nowMs) {
  requestAnimationFrame(frame);
  const nowSec = nowMs / 1000;
  const dt = Math.min(0.05, lastTime ? (nowMs - lastTime) / 1000 : 1 / 60);
  lastTime = nowMs;

  if (state === 'playing' && currentQuestion) {
    questionElapsed += dt;
    const rem = Math.max(0, MAX_QUESTION_SECONDS - questionElapsed);
    clockText.textContent = `${rem.toFixed(1)}s`;
    timerFill.style.width = `${Math.min(100, (questionElapsed / MAX_QUESTION_SECONDS) * 100)}%`;

    if (questionElapsed >= MAX_QUESTION_SECONDS) {
      audio.timeout();
      commitPlacement(MAX_QUESTION_SECONDS, true);
    }
  } else if (state === 'timeout_reveal') {
    revealRemaining -= dt;
    if (revealRemaining <= 0) {
      state = 'playing';
      presentNextQuestion();
    }
  } else if (state === 'bucking') {
    overDelayRemaining -= dt;
    if (overDelayRemaining <= 0) {
      showGameOver();
    }
  }

  scene.step(dt, tree, nowSec, {
    onWindupStart: () => audio.windupGroan(),
    onExplosion: () => audio.explosion(),
    onBaublePop: () => audio.baublePop(),
  });
  scene.render(tree, nowSec);
}

renderSetupChoices();
presentNextQuestion();
requestAnimationFrame(frame);
