// The phone's screen: 84 x 48 black-or-clear pixels that, like the real thing,
// take a moment to fade.
import { GLYPHS, SMALL, textWidth } from './font.js';

export const LW = 84, LH = 48;

export class Lcd {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.want = new Uint8Array(LW * LH);
    this.ink = new Float32Array(LW * LH);
    this.dot = 8;
  }

  /** Fit to a box in CSS pixels, keeping every dot a whole number of screen pixels. */
  resize(w, h) {
    const dpr = window.devicePixelRatio || 1;
    this.dot = Math.max(1, Math.floor(Math.min(w / LW, h / LH) * dpr));
    this.canvas.width = LW * this.dot; this.canvas.height = LH * this.dot;
    this.canvas.style.width = `${this.canvas.width / dpr}px`;
    this.canvas.style.height = `${this.canvas.height / dpr}px`;
  }

  clear() { this.want.fill(0); }
  px(x, y, on = 1) { if (x >= 0 && y >= 0 && x < LW && y < LH) this.want[y * LW + x] = on; }
  rect(x, y, w, h, on = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, on); }
  invert(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.want[j * LW + i] ^= 1; }

  text(s, x, y) {
    for (const ch of String(s).toUpperCase()) {
      (GLYPHS[ch.charCodeAt(0) - 32] ?? GLYPHS[0]).forEach((col, i) => { for (let j = 0; j < 7; j++) if (col >> j & 1) this.px(x + i, y + j); });
      x += 6;
    }
  }
  centred(s, y) { this.text(s, Math.round((LW - textWidth(s)) / 2), y); }

  digits(s, x, y) {
    for (const ch of String(s)) {
      [...SMALL[Number(ch)]].forEach((b, i) => { if (b === '1') this.px(x + i % 3, y + Math.floor(i / 3)); });
      x += 4;
    }
  }

  /** ink: the darkness left by the last frame moves towards what is wanted. */
  draw() {
    const { ctx, dot, want, ink } = this;
    ctx.fillStyle = '#a9bd3c';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const gap = dot >= 5 ? 1 : 0;
    const shade = Math.max(1, Math.round(dot * 0.3));
    ctx.fillStyle = 'rgba(60,75,10,0.16)'; // the shadow the dots cast on the backing
    for (let i = 0; i < want.length; i++) {
      ink[i] += (want[i] - ink[i]) * 0.38;
      if (ink[i] > 0.3) ctx.fillRect(i % LW * dot + shade, Math.floor(i / LW) * dot + shade, dot, dot);
    }
    for (let i = 0; i < want.length; i++) {
      if (ink[i] < 0.03) continue;
      ctx.fillStyle = `rgba(28,36,12,${(ink[i] * 0.92).toFixed(2)})`;
      ctx.fillRect(i % LW * dot, Math.floor(i / LW) * dot, dot - gap, dot - gap);
    }
  }
}
