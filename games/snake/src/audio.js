// One square-wave beeper, as on the phones.
export class Beeper {
  constructor() { this.ctx = null; this.on = true; }

  /** iOS only lets sound start from a touch, so this is called from every one. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  beep(notes) { // [[hertz, seconds], ...]
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return;
    let t = this.ctx.currentTime + 0.005;
    for (const [f, d] of notes) {
      if (f) {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'square'; o.frequency.value = f;
        g.gain.setValueAtTime(0.09, t);
        g.gain.setValueAtTime(0.09, t + d * 0.85);
        g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(g).connect(this.ctx.destination);
        o.start(t); o.stop(t + d + 0.01);
      }
      t += d;
    }
  }

  play(name) { if (SOUNDS[name]) this.beep(SOUNDS[name]); }
}

const SOUNDS = {
  key: [[1400, 0.025]],
  start: [[784, 0.07], [988, 0.07], [1175, 0.07], [1568, 0.14]],
  eat: [[1320, 0.04], [1760, 0.06]],
  bug: [[1047, 0.05], [1319, 0.05], [1568, 0.05], [2093, 0.12]],
  bughere: [[1760, 0.05], [0, 0.04], [1760, 0.05]],
  die: [[440, 0.12], [370, 0.12], [311, 0.12], [220, 0.35]],
  best: [[1047, 0.09], [1047, 0.09], [1047, 0.09], [1397, 0.25], [1175, 0.09], [1397, 0.35]],
};
