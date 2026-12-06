// High-DPI festive 2D canvas renderer: cozy moonlit Christmas room, layered
// evergreen tree with 10 physics-bending branches, 3D glossy baubles with
// pendulum swing, flying placement arcs, and the full Baubocalypse explosion!

import { BAUBLE_STYLES } from './questions.js';
import { TIER_LENGTHS } from './physics.js';

const TAU = Math.PI * 2;
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Bake a glossy 3D-shaded bauble sprite per difficulty tier onto an offscreen
 * canvas so dozens of swinging baubles render at 60fps on iPad.
 */
function createBaubleSprite(style, pixelRadius = 38) {
  const pad = Math.ceil(pixelRadius * 0.65);
  const w = (pixelRadius + pad) * 2;
  const h = (pixelRadius + pad) * 2 + Math.ceil(pixelRadius * 0.45);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const cx = w / 2;
  const hookY = Math.ceil(pixelRadius * 0.32);
  const cy = hookY + pixelRadius * 1.24;
  const r = pixelRadius;

  // 1. Hanging gold/silver cord & ring at top (pivot is at cx, hookY)
  const isGold = style.cap === 'gold';
  ctx.strokeStyle = isGold ? '#ffd86b' : '#dce8f5';
  ctx.lineWidth = Math.max(2, r * 0.065);
  ctx.beginPath();
  ctx.arc(cx, hookY + r * 0.08, r * 0.11, 0, TAU);
  ctx.stroke();

  // 2. Drop shadow behind sphere
  const shad = ctx.createRadialGradient(cx + r * 0.08, cy + r * 0.14, r * 0.2, cx + r * 0.08, cy + r * 0.16, r * 1.22);
  shad.addColorStop(0, 'rgba(0, 0, 0, 0.48)');
  shad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shad;
  ctx.beginPath();
  ctx.arc(cx + r * 0.08, cy + r * 0.14, r * 1.22, 0, TAU);
  ctx.fill();

  // 3. Metallic scalloped crown cap
  const capW = r * 0.46;
  const capTop = cy - r * 1.12;
  const capBot = cy - r * 0.86;
  const capGrad = ctx.createLinearGradient(cx - capW, capTop, cx + capW, capTop);
  if (isGold) {
    capGrad.addColorStop(0, '#8d5610');
    capGrad.addColorStop(0.32, '#fff0a6');
    capGrad.addColorStop(0.65, '#e6a329');
    capGrad.addColorStop(1, '#6e3f08');
  } else {
    capGrad.addColorStop(0, '#5a6b82');
    capGrad.addColorStop(0.32, '#ffffff');
    capGrad.addColorStop(0.65, '#b0c2d9');
    capGrad.addColorStop(1, '#445369');
  }
  ctx.fillStyle = capGrad;
  ctx.beginPath();
  ctx.roundRect(cx - capW / 2, capTop, capW, capBot - capTop + r * 0.08, r * 0.07);
  ctx.fill();

  // 4. Clipped glossy 3D sphere body
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.clip();

  const [cHi, cMid, cShadow, cCore] = style.base;
  const sphereGrad = ctx.createRadialGradient(
    cx - r * 0.34,
    cy - r * 0.36,
    r * 0.06,
    cx + r * 0.05,
    cy + r * 0.08,
    r * 1.18
  );
  sphereGrad.addColorStop(0, cHi);
  sphereGrad.addColorStop(0.36, cMid);
  sphereGrad.addColorStop(0.78, cShadow);
  sphereGrad.addColorStop(1, cCore);
  ctx.fillStyle = sphereGrad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Festive painted equator motif per difficulty tier
  ctx.save();
  ctx.globalAlpha = 0.88;
  ctx.strokeStyle = style.accent;
  ctx.fillStyle = style.accent;
  ctx.lineWidth = Math.max(1.6, r * 0.065);

  if (style.motif === 'dots') {
    for (let i = -3; i <= 3; i++) {
      const x = cx + i * r * 0.28;
      const curveY = cy + Math.cos(i * 0.42) * r * 0.08;
      ctx.beginPath();
      ctx.arc(x, curveY, r * 0.085, 0, TAU);
      ctx.fill();
    }
  } else if (style.motif === 'snowflake') {
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r * 0.22);
    ctx.quadraticCurveTo(cx, cy - r * 0.08, cx + r, cy - r * 0.22);
    ctx.moveTo(cx - r, cy + r * 0.24);
    ctx.quadraticCurveTo(cx, cy + r * 0.38, cx + r, cy + r * 0.24);
    ctx.stroke();
    for (let i = -1; i <= 1; i++) {
      const sx = cx + i * r * 0.52;
      const sy = cy + (i === 0 ? r * 0.08 : r * 0.02);
      for (let a = 0; a < 3; a++) {
        const ang = (a * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(sx - Math.cos(ang) * r * 0.14, sy - Math.sin(ang) * r * 0.14);
        ctx.lineTo(sx + Math.cos(ang) * r * 0.14, sy + Math.sin(ang) * r * 0.14);
        ctx.stroke();
      }
    }
  } else if (style.motif === 'chevron') {
    ctx.beginPath();
    for (let i = -5; i <= 5; i++) {
      const x = cx + i * r * 0.22;
      const y = cy + (i % 2 === 0 ? -r * 0.12 : r * 0.14);
      if (i === -5) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else if (style.motif === 'stars') {
    for (let i = -2; i <= 2; i++) {
      const sx = cx + i * r * 0.42;
      const sy = cy + Math.cos(i * 0.5) * r * 0.08;
      const sr = r * 0.15;
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr);
      ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + sr);
      ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy - sr);
      ctx.fill();
    }
  } else if (style.motif === 'crown') {
    // Rich crimson & gold diamond band for Tier 5 Boss baubles
    ctx.lineWidth = r * 0.09;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r * 0.18);
    ctx.quadraticCurveTo(cx, cy - r * 0.04, cx + r, cy - r * 0.18);
    ctx.moveTo(cx - r, cy + r * 0.22);
    ctx.quadraticCurveTo(cx, cy + r * 0.36, cx + r, cy + r * 0.22);
    ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      const dx = cx + i * r * 0.38;
      const dy = cy + r * 0.06;
      ctx.beginPath();
      ctx.moveTo(dx, dy - r * 0.13);
      ctx.lineTo(dx + r * 0.11, dy);
      ctx.lineTo(dx, dy + r * 0.13);
      ctx.lineTo(dx - r * 0.11, dy);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // Re-apply subtle 3D shading overlay so motif wraps convincingly around the sphere
  const shadeOverlay = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.2, cx, cy, r * 1.05);
  shadeOverlay.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
  shadeOverlay.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
  shadeOverlay.addColorStop(1, 'rgba(0, 0, 0, 0.52)');
  ctx.fillStyle = shadeOverlay;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Warm hearth bounce rim light on lower-right crescent
  const rimGrad = ctx.createRadialGradient(cx + r * 0.42, cy + r * 0.48, r * 0.05, cx + r * 0.32, cy + r * 0.38, r * 0.85);
  rimGrad.addColorStop(0, 'rgba(255, 196, 110, 0.46)');
  rimGrad.addColorStop(1, 'rgba(255, 196, 110, 0)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Crisp Pixar curved window specular highlight (upper-left)
  ctx.save();
  ctx.translate(cx - r * 0.34, cy - r * 0.36);
  ctx.rotate(-0.58);
  const gloss = ctx.createLinearGradient(0, -r * 0.22, 0, r * 0.22);
  gloss.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  gloss.addColorStop(1, 'rgba(255, 255, 255, 0.18)');
  ctx.fillStyle = gloss;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.26, r * 0.13, 0, 0, TAU);
  ctx.fill();

  // Tiny secondary catchlight dot
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.beginPath();
  ctx.arc(-r * 0.28, r * 0.18, r * 0.055, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.restore();

  return { canvas: c, pivotX: cx, pivotY: hookY, sphereOffsetY: cy - hookY, radius: r };
}

export class FestiveScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.w = 800;
    this.h = 600;

    // Offscreen room backdrop cache
    this.bgCanvas = document.createElement('canvas');
    this.sprites = {};
    for (const [tier, style] of Object.entries(BAUBLE_STYLES)) {
      this.sprites[tier] = createBaubleSprite(style, 42);
    }

    // Ambient snow & warm bokeh motes
    this.snow = Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.2 + Math.random() * 2.8,
      vy: 0.03 + Math.random() * 0.06,
      vx: (Math.random() - 0.5) * 0.02,
      phase: Math.random() * TAU,
    }));
    this.bokeh = Array.from({ length: 24 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 6 + Math.random() * 18,
      vy: -0.008 - Math.random() * 0.015,
      phase: Math.random() * TAU,
      hue: Math.random() < 0.65 ? '255, 214, 120' : '255, 110, 130',
    }));

    this.resetDynamics();
  }

  resetDynamics() {
    // Per-branch spring state (index 0..9)
    this.branchSprings = Array.from({ length: 10 }, () => ({ disp: 0, vel: 0 }));
    // Per-bauble pendulum state keyed by bauble.id
    this.pendulums = new Map();
    // Active flying baubles en route from HUD to branch
    this.flying = [];
    // Floating speed callouts
    this.callouts = [];
    // Shedding pine needles & explosion particles
    this.needles = [];
    this.explodedBaubles = [];
    this.shards = [];
    this.shockwaves = [];
    // Bucking sequence state
    this.buckMode = 'none'; // 'none' | 'windup' | 'exploded'
    this.buckTimer = 0;
    this.shake = 0;
    this.flash = 0;
    this.starState = { x: 0, y: 0, vx: 0, vy: 0, rot: 0, vrot: 0, flying: false };
  }

  resize(cssWidth, cssHeight, dpr = window.devicePixelRatio || 1) {
    this.dpr = Math.min(2.5, Math.max(1, dpr));
    this.w = Math.max(280, Math.floor(cssWidth));
    this.h = Math.max(280, Math.floor(cssHeight));
    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
    this.rebuildBackdrop();
  }

  /** Compute key layout coordinates of the tree inside (this.w, this.h). */
  getTreeMetrics() {
    const cx = this.w * 0.5;
    const topY = this.h * 0.11;
    const potTopY = this.h * 0.86;
    const treeH = potTopY - topY;
    // Maximum branch horizontal reach fits comfortably inside the viewport
    const maxSpan = Math.min(this.w * 0.44, treeH * 0.54);
    const cmToPx = maxSpan / TIER_LENGTHS[TIER_LENGTHS.length - 1];
    return { cx, topY, potTopY, treeH, maxSpan, cmToPx };
  }

  /**
   * Sample a point (x, y) and tangent angle along branch `branch` at physical
   * distance `distCm` (from 0 at trunk centre to `branch.length`).
   */
  sampleBranchPoint(branch, distCm, tree, nowSec) {
    const m = this.getTreeMetrics();
    const tierFrac = (branch.tier + 0.68) / (TIER_LENGTHS.length + 0.45);
    const leanPx = clamp(tree.netLean, -0.8, 0.8) * m.treeH * 0.025 * (1 - tierFrac * 0.5);
    const highStrain = Math.max(0, tree.maxStrain - 0.72);
    const tremor = highStrain > 0
      ? Math.sin(nowSec * 46 + branch.id * 1.7) * highStrain * 5.5
      : 0;

    const rootX = m.cx + leanPx * (1 - tierFrac * 0.4) + tremor * 0.4;
    const rootY = m.topY + m.treeH * tierFrac;

    const u = clamp(distCm / branch.length, 0, 1);
    const spanPx = branch.length * m.cmToPx;

    const strain = branch.moment / tree.threshold;
    const spring = this.branchSprings[branch.id]?.disp ?? 0;

    // Natural slight upward-then-outward bough arch when unloaded, bending downward
    // quadratically under bending moment M = W * d!
    let tipDroop = spanPx * (0.06 + 0.34 * Math.min(1.25, strain) + 0.22 * Math.pow(Math.max(0, strain - 0.65), 2));
    tipDroop += spring;

    if (this.buckMode === 'windup') {
      const p = clamp(this.buckTimer / 0.55);
      tipDroop += spanPx * 0.28 * p + Math.sin(nowSec * 70 + branch.id) * 6 * p;
    }

    // Horizontal foreshortening as branch bends steeply
    const bendAngle = Math.atan2(tipDroop, spanPx);
    const reachX = Math.cos(bendAngle * 0.45) * spanPx;

    // Quadratic Bezier from (rootX, rootY) -> control -> (tipX, tipY)
    const ctrlX = rootX + branch.side * reachX * 0.48;
    const ctrlY = rootY - spanPx * 0.05 + tipDroop * 0.26;
    const tipX = rootX + branch.side * reachX;
    const tipY = rootY + tipDroop;

    const inv = 1 - u;
    const x = inv * inv * rootX + 2 * inv * u * ctrlX + u * u * tipX;
    const y = inv * inv * rootY + 2 * inv * u * ctrlY + u * u * tipY + tremor * u;

    return { x, y, rootX, rootY, ctrlX, ctrlY, tipX, tipY, strain, spanPx };
  }

  /** Animate a newly placed bauble flying onto its branch! */
  notifyPlacement(result, startScreenPos) {
    const { bauble, branch, bucked } = result;
    const startX = startScreenPos?.x ?? this.w * 0.5;
    const startY = startScreenPos?.y ?? this.h * 0.88;

    let label;
    if (bauble.timedOut) label = '10.0s — Right on the tip!';
    else if (bauble.elapsedSeconds <= 1.2) label = `${bauble.elapsedSeconds.toFixed(1)}s! Trunk-hugger!`;
    else if (bauble.elapsedSeconds <= 2.6) label = `${bauble.elapsedSeconds.toFixed(1)}s! Nice & close!`;
    else label = `${bauble.elapsedSeconds.toFixed(1)}s`;

    this.flying.push({
      bauble,
      branch,
      startX,
      startY,
      elapsed: 0,
      duration: 0.26,
      triggerBuckOnLand: bucked,
      label,
    });
  }

  triggerWindup() {
    this.buckMode = 'windup';
    this.buckTimer = 0;
    this.shake = 10;
  }

  /** Launch every bauble off the tree when the branches buck! */
  launchExplosion(tree, nowSec) {
    this.buckMode = 'exploded';
    this.buckTimer = 0;
    this.shake = 26;
    this.flash = 0.85;

    const m = this.getTreeMetrics();

    // Whip all 10 branches violently upward like catapults!
    for (const sp of this.branchSprings) {
      sp.disp = 35;
      sp.vel = -1550 - Math.random() * 450;
    }

    // Launch topper star spinning into the air
    this.starState = {
      x: m.cx,
      y: m.topY - m.treeH * 0.03,
      vx: (Math.random() - 0.5) * 260,
      vy: -520 - Math.random() * 180,
      rot: 0,
      vrot: (Math.random() < 0.5 ? -1 : 1) * 9,
      flying: true,
    };

    // Shockwave rings from the tree centre
    this.shockwaves.push(
      { x: m.cx, y: m.topY + m.treeH * 0.48, r: 10, maxR: Math.max(this.w, this.h) * 0.75, alpha: 1, col: '255, 230, 120' },
      { x: m.cx, y: m.topY + m.treeH * 0.48, r: 4, maxR: Math.max(this.w, this.h) * 0.55, alpha: 0.9, col: '255, 95, 120' }
    );

    // Fling every single bauble outward & upward!
    this.explodedBaubles = tree.baubles.map((b, idx) => {
      const branch = tree.branches[b.branchId];
      const pt = this.sampleBranchPoint(branch, b.distance, tree, nowSec);
      const outDir = branch.side * (0.45 + Math.random() * 0.85);
      const speed = 340 + (b.distance / branch.length) * 420 + Math.random() * 220;
      return {
        bauble: b,
        x: pt.x,
        y: pt.y + 16,
        vx: outDir * speed + (Math.random() - 0.5) * 140,
        vy: -360 - Math.random() * 440,
        rot: (Math.random() - 0.5) * 0.6,
        vrot: (Math.random() - 0.5) * 16,
        popDelay: 0.28 + (idx % 12) * 0.075 + Math.random() * 0.25,
        popped: false,
      };
    });

    // Shower of pine needles & golden sparkles from every branch
    for (let i = 0; i < 110; i++) {
      const ang = Math.random() * TAU;
      const spd = 90 + Math.random() * 480;
      this.needles.push({
        x: m.cx + (Math.random() - 0.5) * m.maxSpan * 1.1,
        y: m.topY + Math.random() * m.treeH * 0.85,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 180,
        rot: Math.random() * TAU,
        vrot: (Math.random() - 0.5) * 14,
        life: 1.6 + Math.random() * 1.4,
        col: Math.random() < 0.72 ? '#29a35a' : '#ffd86b',
      });
    }
  }

  popBaubleIntoShards(eb) {
    eb.popped = true;
    const style = BAUBLE_STYLES[eb.bauble.colourTier] || BAUBLE_STYLES[3];
    const palette = [style.base[0], style.base[1], style.accent, '#ffffff', '#ffe07d'];
    this.shockwaves.push({
      x: eb.x,
      y: eb.y,
      r: 4,
      maxR: 68,
      alpha: 0.85,
      col: '255, 245, 200',
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + Math.random() * 0.35;
      const spd = 80 + Math.random() * 290;
      this.shards.push({
        x: eb.x,
        y: eb.y,
        vx: eb.vx * 0.25 + Math.cos(a) * spd,
        vy: eb.vy * 0.25 + Math.sin(a) * spd - 70,
        size: 4 + Math.random() * 7,
        rot: Math.random() * TAU,
        vrot: (Math.random() - 0.5) * 18,
        col: palette[i % palette.length],
        life: 0.9 + Math.random() * 0.9,
        maxLife: 1.8,
        star: i % 4 === 0,
      });
    }
  }

  rebuildBackdrop() {
    const W = this.canvas.width;
    const H = this.canvas.height;
    this.bgCanvas.width = W;
    this.bgCanvas.height = H;
    const ctx = this.bgCanvas.getContext('2d');
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const w = this.w;
    const h = this.h;

    // 1. Deep velvet midnight Christmas room wall gradient
    const wall = ctx.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, '#071226');
    wall.addColorStop(0.55, '#0f213d');
    wall.addColorStop(0.84, '#1b1d36');
    wall.addColorStop(1, '#261718');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    // 2. Frosted Arched Window in centre-back with moonlit snowy hills
    const winW = Math.min(w * 0.76, h * 0.68);
    const winH = h * 0.58;
    const winX = (w - winW) / 2;
    const winY = h * 0.06;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.lineTo(winX, winY + winW * 0.32);
    ctx.quadraticCurveTo(winX, winY, w / 2, winY);
    ctx.quadraticCurveTo(winX + winW, winY, winX + winW, winY + winW * 0.32);
    ctx.lineTo(winX + winW, winY + winH);
    ctx.closePath();
    ctx.clip();

    const sky = ctx.createLinearGradient(0, winY, 0, winY + winH);
    sky.addColorStop(0, '#071b3d');
    sky.addColorStop(0.65, '#153b6e');
    sky.addColorStop(1, '#2d6299');
    ctx.fillStyle = sky;
    ctx.fillRect(winX, winY, winW, winH);

    // Glowing winter moon
    const moonX = winX + winW * 0.76;
    const moonY = winY + winH * 0.24;
    const moonHalo = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, winW * 0.25);
    moonHalo.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
    moonHalo.addColorStop(0.22, 'rgba(210, 235, 255, 0.45)');
    moonHalo.addColorStop(1, 'rgba(210, 235, 255, 0)');
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, winW * 0.25, 0, TAU);
    ctx.fill();

    // Snowy rolling hills outside window
    ctx.fillStyle = '#9dc2e6';
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.quadraticCurveTo(winX + winW * 0.28, winY + winH * 0.74, winX + winW * 0.62, winY + winH * 0.85);
    ctx.quadraticCurveTo(winX + winW * 0.85, winY + winH * 0.77, winX + winW, winY + winH * 0.83);
    ctx.lineTo(winX + winW, winY + winH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#d7ecff';
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.quadraticCurveTo(winX + winW * 0.35, winY + winH * 0.84, winX + winW, winY + winH * 0.90);
    ctx.lineTo(winX + winW, winY + winH);
    ctx.closePath();
    ctx.fill();

    // Window mullions
    ctx.strokeStyle = 'rgba(15, 28, 52, 0.72)';
    ctx.lineWidth = Math.max(4, w * 0.008);
    ctx.beginPath();
    ctx.moveTo(w / 2, winY);
    ctx.lineTo(w / 2, winY + winH);
    ctx.moveTo(winX, winY + winH * 0.52);
    ctx.lineTo(winX + winW, winY + winH * 0.52);
    ctx.stroke();
    ctx.restore();

    // Window frame trim
    ctx.strokeStyle = '#253c63';
    ctx.lineWidth = Math.max(5, w * 0.01);
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.lineTo(winX, winY + winW * 0.32);
    ctx.quadraticCurveTo(winX, winY, w / 2, winY);
    ctx.quadraticCurveTo(winX + winW, winY, winX + winW, winY + winW * 0.32);
    ctx.lineTo(winX + winW, winY + winH);
    ctx.closePath();
    ctx.stroke();

    // 3. Warm golden hearth ambient light from lower corners
    const hearthL = ctx.createRadialGradient(0, h * 0.92, 10, 0, h * 0.92, Math.max(w, h) * 0.62);
    hearthL.addColorStop(0, 'rgba(255, 145, 52, 0.34)');
    hearthL.addColorStop(1, 'rgba(255, 145, 52, 0)');
    ctx.fillStyle = hearthL;
    ctx.fillRect(0, 0, w, h);

    // 4. Polished warm timber floor & crimson velvet tree skirt
    const floorY = h * 0.855;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
    floorGrad.addColorStop(0, '#3b2114');
    floorGrad.addColorStop(0.4, '#2a150c');
    floorGrad.addColorStop(1, '#160a05');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, w, h - floorY);

    // Baseboard trim
    ctx.fillStyle = '#4e2e1e';
    ctx.fillRect(0, floorY - 5, w, 6);

    // Plush crimson & gold tree skirt ellipse
    const m = this.getTreeMetrics();
    ctx.save();
    const skirtR = m.maxSpan * 0.78;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(m.cx, h * 0.925, skirtR * 1.04, h * 0.042, 0, 0, TAU);
    ctx.fill();

    const skirtGrad = ctx.createRadialGradient(m.cx, h * 0.915, 8, m.cx, h * 0.92, skirtR);
    skirtGrad.addColorStop(0, '#c81d35');
    skirtGrad.addColorStop(0.82, '#7d0b1d');
    skirtGrad.addColorStop(0.92, '#f5c249');
    skirtGrad.addColorStop(1, '#b88014');
    ctx.fillStyle = skirtGrad;
    ctx.beginPath();
    ctx.ellipse(m.cx, h * 0.92, skirtR, h * 0.038, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Wrapped festive gift boxes beside the tree base
    const gifts = [
      { x: m.cx - m.maxSpan * 0.52, y: h * 0.905, bw: m.maxSpan * 0.24, bh: m.treeH * 0.095, box: ['#d9233c', '#820c1d'], rib: '#ffd86b' },
      { x: m.cx + m.maxSpan * 0.48, y: h * 0.912, bw: m.maxSpan * 0.26, bh: m.treeH * 0.105, box: ['#1d7fe0', '#0c3e78'], rib: '#ffe89e' },
      { x: m.cx - m.maxSpan * 0.28, y: h * 0.932, bw: m.maxSpan * 0.18, bh: m.treeH * 0.070, box: ['#19a85c', '#0b542d'], rib: '#ff6b81' },
    ];
    for (const g of gifts) {
      const gx = g.x - g.bw / 2;
      const gy = g.y - g.bh;
      const bg = ctx.createLinearGradient(gx, gy, gx + g.bw, gy + g.bh);
      bg.addColorStop(0, g.box[0]);
      bg.addColorStop(1, g.box[1]);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(gx, gy, g.bw, g.bh, 4);
      ctx.fill();

      // Satin ribbon cross + bow
      ctx.fillStyle = g.rib;
      ctx.fillRect(g.x - g.bw * 0.09, gy, g.bw * 0.18, g.bh);
      ctx.fillRect(gx, gy + g.bh * 0.42, g.bw, g.bh * 0.16);
      ctx.beginPath();
      ctx.ellipse(g.x - g.bw * 0.12, gy - 2, g.bw * 0.13, g.bh * 0.11, -0.35, 0, TAU);
      ctx.ellipse(g.x + g.bw * 0.12, gy - 2, g.bw * 0.13, g.bh * 0.11, 0.35, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  step(dt, tree, nowSec, hooks = {}) {
    // 1. Snow & warm bokeh drift
    for (const s of this.snow) {
      s.y += s.vy * dt;
      s.x += (s.vx + Math.sin(nowSec * 1.2 + s.phase) * 0.012) * dt;
      if (s.y > 0.72) { s.y = 0.05; s.x = Math.random(); }
    }
    for (const b of this.bokeh) {
      b.y += b.vy * dt;
      if (b.y < -0.05) { b.y = 1.02; b.x = Math.random(); }
    }

    // 2. Damped harmonic spring physics on all 10 branches
    for (const sp of this.branchSprings) {
      const k = 155;
      const damp = 10.5;
      const acc = -k * sp.disp - damp * sp.vel;
      sp.vel += acc * dt;
      sp.disp += sp.vel * dt;
    }

    // 3. Flying baubles landing on branches
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i];
      f.elapsed += dt;
      if (f.elapsed >= f.duration) {
        this.flying.splice(i, 1);
        const pt = this.sampleBranchPoint(f.branch, f.bauble.distance, tree, nowSec);
        // Kick branch downward proportional to lever arm!
        const sp = this.branchSprings[f.branch.id];
        if (sp) sp.vel += 140 + f.bauble.fraction * 220;

        // Excite pendulums on this branch
        for (const ob of f.branch.baubles) {
          const p = this.pendulums.get(ob.id) || { angle: 0, vel: 0 };
          p.vel += (ob.id === f.bauble.id ? -f.branch.side * 6.5 : f.branch.side * 2.2);
          this.pendulums.set(ob.id, p);
        }

        this.callouts.push({
          x: pt.x,
          y: pt.y - 16,
          text: f.label,
          col: f.bauble.timedOut ? '#ff8e72' : '#ffe885',
          life: 1.25,
          maxLife: 1.25,
        });

        // Shed a few pine needles on heavy landings
        for (let n = 0; n < 5; n++) {
          this.needles.push({
            x: pt.x + (Math.random() - 0.5) * 18,
            y: pt.y,
            vx: (Math.random() - 0.5) * 55,
            vy: 15 + Math.random() * 45,
            rot: Math.random() * TAU,
            vrot: (Math.random() - 0.5) * 8,
            life: 0.9 + Math.random() * 0.5,
            col: '#2eb865',
          });
        }

        hooks.onBaubleLanded?.(f);
        if (f.triggerBuckOnLand) {
          this.triggerWindup();
          hooks.onWindupStart?.();
        }
      }
    }

    // 4. Bauble pendulums
    for (const b of tree.baubles) {
      let p = this.pendulums.get(b.id);
      if (!p) {
        p = { angle: 0, vel: 0 };
        this.pendulums.set(b.id, p);
      }
      const acc = -24 * Math.sin(p.angle) - 2.8 * p.vel;
      p.vel += acc * dt;
      p.angle += p.vel * dt;
    }

    // 5. High-strain ambient needle shedding
    if (this.buckMode === 'none' && tree.maxStrain > 0.78 && Math.random() < dt * 9) {
      const strained = tree.branches.reduce((a, b) => (b.moment > a.moment ? b : a), tree.branches[0]);
      const pt = this.sampleBranchPoint(strained, strained.length * (0.3 + Math.random() * 0.6), tree, nowSec);
      this.needles.push({
        x: pt.x,
        y: pt.y,
        vx: (Math.random() - 0.5) * 35,
        vy: 25 + Math.random() * 40,
        rot: Math.random() * TAU,
        vrot: (Math.random() - 0.5) * 8,
        life: 1.1,
        col: '#2eb865',
      });
    }

    // 6. Wind-up -> Explosion transition!
    if (this.buckMode === 'windup') {
      this.buckTimer += dt;
      this.shake = Math.max(this.shake, 9 + this.buckTimer * 18);
      if (this.buckTimer >= 0.56) {
        this.launchExplosion(tree, nowSec);
        hooks.onExplosion?.();
      }
    } else if (this.buckMode === 'exploded') {
      this.buckTimer += dt;
      for (const eb of this.explodedBaubles) {
        if (eb.popped) continue;
        eb.vy += 980 * dt;
        eb.x += eb.vx * dt;
        eb.y += eb.vy * dt;
        eb.rot += eb.vrot * dt;

        // Bounce off walls & floor before popping!
        if (eb.x < 24) { eb.x = 24; eb.vx = Math.abs(eb.vx) * 0.78; }
        if (eb.x > this.w - 24) { eb.x = this.w - 24; eb.vx = -Math.abs(eb.vx) * 0.78; }
        if (eb.y > this.h * 0.92) {
          eb.y = this.h * 0.92;
          eb.vy = -Math.abs(eb.vy) * 0.68;
        }

        if (this.buckTimer >= eb.popDelay) {
          this.popBaubleIntoShards(eb);
          hooks.onBaublePop?.();
        }
      }

      if (this.starState.flying) {
        this.starState.vy += 820 * dt;
        this.starState.x += this.starState.vx * dt;
        this.starState.y += this.starState.vy * dt;
        this.starState.rot += this.starState.vrot * dt;
      }
    }

    // 7. Particles, shards, shockwaves, callouts, screen shake
    for (let i = this.needles.length - 1; i >= 0; i--) {
      const n = this.needles[i];
      n.vy += 320 * dt;
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.rot += n.vrot * dt;
      n.life -= dt;
      if (n.life <= 0) this.needles.splice(i, 1);
    }
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.vy += 560 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vrot * dt;
      s.life -= dt;
      if (s.life <= 0) this.shards.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 6.5);
      sw.alpha -= dt * 1.45;
      if (sw.alpha <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.y -= 28 * dt;
      c.life -= dt;
      if (c.life <= 0) this.callouts.splice(i, 1);
    }
    this.shake = Math.max(0, this.shake - dt * 38);
    this.flash = Math.max(0, this.flash - dt * 2.4);
  }

  render(tree, nowSec) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // 1. Cached room backdrop
    ctx.drawImage(this.bgCanvas, 0, 0, this.w, this.h);

    // 2. Drifting window snow & warm room bokeh
    ctx.fillStyle = 'rgba(235, 246, 255, 0.78)';
    for (const s of this.snow) {
      const sx = s.x * this.w;
      const sy = s.y * this.h;
      if (sx > this.w * 0.12 && sx < this.w * 0.88 && sy > this.h * 0.06 && sy < this.h * 0.64) {
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, TAU);
        ctx.fill();
      }
    }

    const m = this.getTreeMetrics();

    // 3. Soft evergreen silhouette behind the hero branches so the tree reads as lush & full
    this.drawEvergreenBackdrop(ctx, m, tree, nowSec);

    // 4. Brass pot & central cedar trunk
    this.drawPotAndTrunk(ctx, m, tree, nowSec);

    // 5. The 10 physics-bending hero branches (top to bottom)
    for (const branch of tree.branches) {
      this.drawHeroBranch(ctx, branch, tree, nowSec);
    }

    // 6. Twinkling warm fairy light garlands draped across the tree
    this.drawFairyLights(ctx, m, tree, nowSec);

    // 7. Hanging baubles (when tree hasn't exploded yet)
    if (this.buckMode !== 'exploded') {
      const flyingIds = new Set(this.flying.map((f) => f.bauble.id));
      for (const branch of tree.branches) {
        for (const b of branch.baubles) {
          if (flyingIds.has(b.id)) continue;
          const pt = this.sampleBranchPoint(branch, b.distance, tree, nowSec);
          const pend = this.pendulums.get(b.id)?.angle ?? 0;
          this.drawBaubleAt(ctx, b.colourTier, pt.x, pt.y, pend, m);
        }
      }
    }

    // 8. Flying baubles en route from answer box to branch
    for (const f of this.flying) {
      const t = clamp(f.elapsed / f.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const dest = this.sampleBranchPoint(f.branch, f.bauble.distance, tree, nowSec);
      const x = lerp(f.startX, dest.x, ease);
      const y = lerp(f.startY, dest.y, ease) - Math.sin(t * Math.PI) * 95;
      this.drawBaubleAt(ctx, f.bauble.colourTier, x, y, Math.sin(t * 12) * 0.25, m, 1.12);
    }

    // 9. Glowing Bethlehem topper star
    this.drawTopperStar(ctx, m, tree, nowSec);

    // 10. Exploded flying baubles, shards, pine needles & shockwaves!
    if (this.buckMode === 'exploded') {
      for (const eb of this.explodedBaubles) {
        if (!eb.popped) {
          this.drawBaubleAt(ctx, eb.bauble.colourTier, eb.x, eb.y - 16, eb.rot, m, 1.06);
        }
      }
    }

    for (const n of this.needles) {
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.rotate(n.rot);
      ctx.globalAlpha = clamp(n.life);
      ctx.fillStyle = n.col;
      ctx.fillRect(-5, -1.3, 10, 2.6);
      ctx.restore();
    }

    for (const s of this.shards) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.globalAlpha = clamp(s.life / s.maxLife * 1.4);
      ctx.fillStyle = s.col;
      if (s.star) {
        const r = s.size * 1.25;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const rad = k % 2 === 0 ? r : r * 0.38;
          const a = (k * Math.PI) / 4;
          if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -s.size);
        ctx.lineTo(s.size * 0.85, s.size * 0.65);
        ctx.lineTo(-s.size * 0.75, s.size * 0.45);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.strokeStyle = `rgba(${sw.col}, ${clamp(sw.alpha)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // 11. Floating warm bokeh motes in foreground
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.bokeh) {
      const alpha = 0.06 + 0.05 * Math.sin(nowSec * 1.8 + b.phase);
      ctx.fillStyle = `rgba(${b.hue}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(b.x * this.w, b.y * this.h, b.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // 12. Speed callouts
    ctx.save();
    ctx.font = '800 15px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    for (const c of this.callouts) {
      ctx.globalAlpha = clamp(c.life / c.maxLife * 1.5);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(6, 14, 28, 0.88)';
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.col;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.restore();

    // 13. Warm golden flash on explosion
    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(255, 240, 190, ${this.flash * 0.55})`;
      ctx.fillRect(0, 0, this.w, this.h);
    }

    ctx.restore();
  }

  drawEvergreenBackdrop(ctx, m, tree, nowSec) {
    const leanPx = clamp(tree.netLean, -0.8, 0.8) * m.treeH * 0.02;
    // Warm magical glow behind the tree
    const treeGlow = ctx.createRadialGradient(
      m.cx,
      m.topY + m.treeH * 0.48,
      m.treeH * 0.05,
      m.cx,
      m.topY + m.treeH * 0.48,
      m.maxSpan * 1.15
    );
    const strainWarm = clamp((tree.maxStrain - 0.6) * 2.5);
    treeGlow.addColorStop(0, strainWarm > 0 ? `rgba(255, 160, 70, ${0.22 + strainWarm * 0.2})` : 'rgba(255, 215, 110, 0.18)');
    treeGlow.addColorStop(1, 'rgba(255, 215, 110, 0)');
    ctx.fillStyle = treeGlow;
    ctx.beginPath();
    ctx.arc(m.cx, m.topY + m.treeH * 0.48, m.maxSpan * 1.15, 0, TAU);
    ctx.fill();

    // Soft dark-spruce inner cone tiers so the tree reads as a classic full fir
    // while keeping the 10 hero branches crisp in the foreground
    for (let t = 0; t < 6; t++) {
      const y0 = m.topY + m.treeH * (t * 0.115);
      const y1 = m.topY + m.treeH * (0.20 + t * 0.128);
      const halfW = m.maxSpan * (0.18 + t * 0.145);
      const sway = leanPx * (1 - t / 7) + Math.sin(nowSec * 1.3 + t) * 1.2;

      const grad = ctx.createLinearGradient(m.cx, y0, m.cx, y1);
      grad.addColorStop(0, '#0c3b24');
      grad.addColorStop(1, '#072416');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(m.cx + sway, y0);
      ctx.quadraticCurveTo(m.cx - halfW * 0.55, y0 + (y1 - y0) * 0.55, m.cx - halfW + sway * 0.5, y1);
      ctx.quadraticCurveTo(m.cx, y1 + m.treeH * 0.035, m.cx + halfW + sway * 0.5, y1);
      ctx.quadraticCurveTo(m.cx + halfW * 0.55, y0 + (y1 - y0) * 0.55, m.cx + sway, y0);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawPotAndTrunk(ctx, m, tree, nowSec) {
    const leanPx = clamp(tree.netLean, -0.8, 0.8) * m.treeH * 0.025;
    const highStrain = Math.max(0, tree.maxStrain - 0.72);
    const tremor = highStrain > 0 ? Math.sin(nowSec * 46) * highStrain * 3 : 0;

    // Brass-and-crimson festive planter pot
    const potW = Math.max(44, m.maxSpan * 0.28);
    const potH = this.h * 0.072;
    const potX = m.cx - potW / 2;
    const potY = m.potTopY;

    const potGrad = ctx.createLinearGradient(potX, potY, potX + potW, potY);
    potGrad.addColorStop(0, '#592014');
    potGrad.addColorStop(0.35, '#c44227');
    potGrad.addColorStop(0.7, '#8f2b16');
    potGrad.addColorStop(1, '#3d130a');
    ctx.fillStyle = potGrad;
    ctx.beginPath();
    ctx.moveTo(potX, potY);
    ctx.lineTo(potX + potW, potY);
    ctx.lineTo(potX + potW * 0.86, potY + potH);
    ctx.lineTo(potX + potW * 0.14, potY + potH);
    ctx.closePath();
    ctx.fill();

    // Brass rim on pot
    const rimGrad = ctx.createLinearGradient(potX - 5, potY, potX + potW + 5, potY);
    rimGrad.addColorStop(0, '#8c5a14');
    rimGrad.addColorStop(0.35, '#ffe694');
    rimGrad.addColorStop(0.7, '#cfa032');
    rimGrad.addColorStop(1, '#6b420b');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.roundRect(potX - 5, potY - 6, potW + 10, 11, 5);
    ctx.fill();

    // Tapered 3D cedar trunk rising from pot to spire tip
    const baseHalfW = Math.max(9, m.maxSpan * 0.055);
    const tipHalfW = 2.5;
    const topX = m.cx + leanPx + tremor;

    const bark = ctx.createLinearGradient(m.cx - baseHalfW, 0, m.cx + baseHalfW, 0);
    bark.addColorStop(0, '#2e160b');
    bark.addColorStop(0.35, '#7a4322');
    bark.addColorStop(0.68, '#542b14');
    bark.addColorStop(1, '#241007');
    ctx.fillStyle = bark;
    ctx.beginPath();
    ctx.moveTo(m.cx - baseHalfW, potY - 4);
    ctx.quadraticCurveTo(m.cx - baseHalfW * 0.6 + leanPx * 0.4, m.topY + m.treeH * 0.5, topX - tipHalfW, m.topY);
    ctx.lineTo(topX + tipHalfW, m.topY);
    ctx.quadraticCurveTo(m.cx + baseHalfW * 0.6 + leanPx * 0.4, m.topY + m.treeH * 0.5, m.cx + baseHalfW, potY - 4);
    ctx.closePath();
    ctx.fill();

    // Lush spire crown tuft at very top
    const spireGrad = ctx.createLinearGradient(topX, m.topY - 12, topX, m.topY + m.treeH * 0.14);
    spireGrad.addColorStop(0, '#3be07d');
    spireGrad.addColorStop(1, '#126637');
    ctx.fillStyle = spireGrad;
    ctx.beginPath();
    ctx.moveTo(topX, m.topY - 10);
    ctx.lineTo(topX - m.maxSpan * 0.11, m.topY + m.treeH * 0.13);
    ctx.quadraticCurveTo(topX, m.topY + m.treeH * 0.11, topX + m.maxSpan * 0.11, m.topY + m.treeH * 0.13);
    ctx.closePath();
    ctx.fill();
  }

  drawHeroBranch(ctx, branch, tree, nowSec) {
    const end = this.sampleBranchPoint(branch, branch.length, tree, nowSec);
    const { rootX, rootY, ctrlX, ctrlY, tipX, tipY, strain, spanPx } = end;

    // 1. Pine-needle foliage fronds fanning along the curved bough
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const inv = 1 - u;
      const bx = inv * inv * rootX + 2 * inv * u * ctrlX + u * u * tipX;
      const by = inv * inv * rootY + 2 * inv * u * ctrlY + u * u * tipY;

      // Tangent vector along Bezier curve
      const tx = 2 * inv * (ctrlX - rootX) + 2 * u * (tipX - ctrlX);
      const ty = 2 * inv * (ctrlY - rootY) + 2 * u * (tipY - ctrlY);
      const baseAng = Math.atan2(ty, tx);

      const frondLen = (1 - u * 0.52) * Math.max(13, spanPx * 0.19);

      // Lower shadow needles + upper emerald-lit needles
      for (const sgn of [1, -1]) {
        const fan = baseAng + sgn * (0.58 - u * 0.18);
        ctx.strokeStyle = sgn > 0 ? '#0d4a29' : '#26ad5f';
        ctx.lineWidth = Math.max(2.4, frondLen * 0.17);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(fan) * frondLen, by + Math.sin(fan) * frondLen);
        ctx.stroke();
      }

      // Bright frost/warm highlight needle tips along upper edge
      if (i % 2 === 0) {
        const hiAng = baseAng - branch.side * 0.38;
        ctx.strokeStyle = strain > 0.82 ? '#ffd27d' : '#6df0a3';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(hiAng) * frondLen * 0.72, by + Math.sin(hiAng) * frondLen * 0.72);
        ctx.stroke();
      }
    }

    // 2. Crisp woody inner bough spine so lever-arm distance is visually unmistakable!
    ctx.strokeStyle = strain > 0.85 ? '#b85d28' : '#6e3b1e';
    ctx.lineWidth = Math.max(3.5, spanPx * 0.032);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rootX, rootY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
    ctx.stroke();

    // 3. Subtle warm strain pulse at branch-to-trunk joint when heavily loaded (>72%)
    if (strain > 0.72 && this.buckMode !== 'exploded') {
      const warn = clamp((strain - 0.72) / 0.28);
      const pulse = 0.55 + 0.45 * Math.sin(nowSec * (10 + warn * 16) + branch.id);
      ctx.save();
      ctx.strokeStyle = `rgba(255, ${Math.round(190 - warn * 120)}, 60, ${warn * pulse * 0.9})`;
      ctx.lineWidth = 2.5;
      const jx = rootX + branch.side * 10;
      const jy = rootY - 6;
      ctx.beginPath();
      ctx.arc(jx, jy + 6, 9 + warn * 5, -1.1, 1.1, branch.side < 0);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawFairyLights(ctx, m, tree, nowSec) {
    if (this.buckMode === 'exploded') return;
    const bulbColours = [
      ['#fff2a6', '255, 220, 95'],
      ['#ff758f', '255, 75, 110'],
      ['#7ce8ff', '75, 205, 255'],
      ['#80ffaa', '70, 240, 130'],
    ];

    ctx.save();
    for (let tier = 0; tier < TIER_LENGTHS.length; tier++) {
      const leftB = tree.branches[tier * 2];
      const rightB = tree.branches[tier * 2 + 1];
      const pL = this.sampleBranchPoint(leftB, leftB.length * 0.62, tree, nowSec);
      const pR = this.sampleBranchPoint(rightB, rightB.length * 0.62, tree, nowSec);

      // Thin dark cord swag between left and right branches
      const midX = (pL.x + pR.x) / 2;
      const midY = (pL.y + pR.y) / 2 + 12 + tier * 2;
      ctx.strokeStyle = 'rgba(15, 35, 22, 0.7)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.quadraticCurveTo(midX, midY, pR.x, pR.y);
      ctx.stroke();

      const count = 4 + tier;
      for (let i = 1; i < count; i++) {
        const u = i / count;
        const inv = 1 - u;
        const lx = inv * inv * pL.x + 2 * inv * u * midX + u * u * pR.x;
        const ly = inv * inv * pL.y + 2 * inv * u * midY + u * u * pR.y;
        const [core, rgb] = bulbColours[(tier * 3 + i) % bulbColours.length];
        const twinkle = 0.68 + 0.32 * Math.sin(nowSec * 3.8 + i * 1.9 + tier);

        ctx.globalCompositeOperation = 'lighter';
        const halo = ctx.createRadialGradient(lx, ly, 1, lx, ly, 11 * twinkle);
        halo.addColorStop(0, `rgba(${rgb}, ${0.65 * twinkle})`);
        halo.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(lx, ly, 11 * twinkle, 0, TAU);
        ctx.fill();

        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(lx, ly, 2.7, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawBaubleAt(ctx, colourTier, x, y, angleRad, m, extraScale = 1) {
    const sprite = this.sprites[colourTier] || this.sprites[3];
    const desiredRadius = clamp(m.treeH * 0.032, 12, 23) * extraScale;
    const scale = desiredRadius / sprite.radius;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad);

    // Golden thread connecting branch spine to bauble ring
    ctx.strokeStyle = '#ffd86b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 6);
    ctx.stroke();

    ctx.scale(scale, scale);
    ctx.drawImage(sprite.canvas, -sprite.pivotX, 6 / scale - sprite.pivotY);
    ctx.restore();
  }

  drawTopperStar(ctx, m, tree, nowSec) {
    let sx, sy, rot;
    if (this.starState.flying) {
      sx = this.starState.x;
      sy = this.starState.y;
      rot = this.starState.rot;
    } else {
      const leanPx = clamp(tree.netLean, -0.8, 0.8) * m.treeH * 0.025;
      const wobble = tree.maxStrain > 0.7 ? Math.sin(nowSec * 28) * (tree.maxStrain - 0.7) * 0.6 : Math.sin(nowSec * 1.8) * 0.05;
      sx = m.cx + leanPx;
      sy = m.topY - 12;
      rot = wobble;
    }

    const r = clamp(m.treeH * 0.052, 18, 32);

    ctx.save();
    ctx.translate(sx, sy);

    // Radiant volumetric halo
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.4);
    glow.addColorStop(0, 'rgba(255, 248, 185, 0.85)');
    glow.addColorStop(0.4, 'rgba(255, 200, 70, 0.35)');
    glow.addColorStop(1, 'rgba(255, 200, 70, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.4, 0, TAU);
    ctx.fill();

    ctx.globalCompositeOperation = 'source-over';
    ctx.rotate(rot);

    // Faceted 5-point 3D gold star
    for (let i = 0; i < 5; i++) {
      const a0 = (i * TAU) / 5 - Math.PI / 2;
      const aMid = a0 + Math.PI / 5;
      const aPrev = a0 - Math.PI / 5;

      ctx.fillStyle = '#fff199';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
      ctx.lineTo(Math.cos(aMid) * r * 0.42, Math.sin(aMid) * r * 0.42);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#d99316';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(aPrev) * r * 0.42, Math.sin(aPrev) * r * 0.42);
      ctx.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
