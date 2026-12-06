// Festive Web Audio synthesizer: celesta / glockenspiel Christmas melodies
// (public-domain Jingle Bells & Deck the Halls), sleigh-bell shimmer, wooden
// branch creaks under high moment, and the full Baubocalypse explosion!

const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };

function freq(n) {
  if (!n || n === 'R') return 0;
  const m = n.match(/^([A-G]#?)(\d)$/);
  if (!m) return 0;
  const midi = 12 * (Number(m[2]) + 1) + NOTE[m[1]];
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function seq(str) {
  return str.trim().split(/\s+/).map((tok) => {
    const [n, d] = tok.split(':');
    return [freq(n), Number(d)];
  });
}

// Public-domain festive classics arranged for music-box celesta & warm bass
const CAROLS = [
  {
    name: 'Jingle Bells',
    bpm: 156,
    lead: seq(`
      E5:2 E5:2 E5:4  E5:2 E5:2 E5:4  E5:2 G5:2 C5:3 D5:1  E5:6 R:2
      F5:2 F5:2 F5:3 F5:1  F5:2 E5:2 E5:2 E5:1 E5:1  E5:2 D5:2 D5:2 E5:2  D5:4 G5:4
      E5:2 E5:2 E5:4  E5:2 E5:2 E5:4  E5:2 G5:2 C5:3 D5:1  E5:6 R:2
      F5:2 F5:2 F5:3 F5:1  F5:2 E5:2 E5:2 E5:1 E5:1  G5:2 G5:2 F5:2 D5:2  C5:6 R:2
    `),
    bass: seq(`
      C3:4 G2:4  C3:4 G2:4  C3:4 E3:4  C3:4 G2:4
      F2:4 C3:4  C3:4 G2:4  D3:4 A2:4  G2:4 B2:4
      C3:4 G2:4  C3:4 G2:4  C3:4 E3:4  C3:4 G2:4
      F2:4 C3:4  C3:4 E3:4  G2:4 B2:4  C3:6 R:2
    `),
  },
  {
    name: 'Deck the Halls',
    bpm: 148,
    lead: seq(`
      G5:3 F5:1 E5:2 D5:2  C5:2 D5:2 E5:2 C5:2  D5:1 E5:1 F5:1 D5:1 E5:3 D5:1  C5:2 B4:2 C5:4
      G5:3 F5:1 E5:2 D5:2  C5:2 D5:2 E5:2 C5:2  D5:1 E5:1 F5:1 D5:1 E5:3 D5:1  C5:2 B4:2 C5:4
      D5:3 E5:1 F5:2 D5:2  E5:3 F5:1 G5:2 D5:2  E5:1 F5:1 G5:2 A5:1 B5:1 C6:2  B5:2 A5:2 G5:4
      G5:3 F5:1 E5:2 D5:2  C5:2 D5:2 E5:2 C5:2  A5:1 A5:1 A5:1 A5:1 G5:3 F5:1  E5:2 D5:2 C5:4
    `),
    bass: seq(`
      C3:4 G2:4  A2:4 E2:4  F2:4 C3:4  G2:4 C3:4
      C3:4 G2:4  A2:4 E2:4  F2:4 C3:4  G2:4 C3:4
      G2:4 B2:4  C3:4 G2:4  C3:4 F3:4  D3:4 G2:4
      C3:4 G2:4  A2:4 E2:4  F2:4 G2:4  G2:4 C3:4
    `),
  },
];

export class FestiveAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.muted = false;
    this.playingMusic = false;
    this.strain = 0;
    this.timer = null;
    this.carolIdx = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);

      // White noise buffer for sleigh bells & ornament pop shimmer
      const len = Math.floor(this.ctx.sampleRate * 0.5);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;

      this.applyGain();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  applyGain() {
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.34, this.ctx.currentTime, 0.02);
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    this.applyGain();
  }

  setStrain(strain) {
    this.strain = Math.max(0, Math.min(1.2, strain || 0));
  }

  /** Warm celesta bell tone (fundamental + gentle octave overtone). */
  bell(f, start, dur, vol = 0.28) {
    if (!this.ctx || !f) return;
    const ctx = this.ctx;
    for (const [mult, amp, decay] of [[1, 1.0, dur], [2, 0.25, dur * 0.55], [3, 0.08, dur * 0.3]]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = mult === 1 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(f * mult, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol * amp, start + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, start + Math.max(0.04, decay));
      o.connect(g);
      g.connect(this.master);
      o.start(start);
      o.stop(start + Math.max(0.05, decay) + 0.02);
    }
  }

  /** Soft plucked upright-bass note. */
  bassNote(f, start, dur, vol = 0.22) {
    if (!this.ctx || !f) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(start);
    o.stop(start + dur + 0.02);
  }

  /** High bandpass noise + metallic partials = crisp sleigh-bell jingle! */
  sleighBell(start, vol = 0.09, dur = 0.11) {
    if (!this.ctx || !this.noiseBuf) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(6800, start);
    bp.Q.value = 3.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(start);
    src.stop(start + dur + 0.01);

    // Tiny metallic ring
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(4186, start);
    og.gain.setValueAtTime(vol * 0.35, start);
    og.gain.exponentialRampToValueAtTime(0.0005, start + dur * 0.8);
    o.connect(og);
    og.connect(this.master);
    o.start(start);
    o.stop(start + dur);
  }

  startMusic() {
    if (this.playingMusic) return;
    if (!this.ensure()) return;
    this.playingMusic = true;

    let leadIdx = 0, leadRem = 0;
    let bassIdx = 0, bassRem = 0;
    let eighthCount = 0;
    let nextTime = this.ctx.currentTime + 0.06;

    const schedule = () => {
      if (!this.playingMusic || !this.ctx) return;
      const carol = CAROLS[this.carolIdx % CAROLS.length];
      // Speed up slightly when the branches are near buckling!
      const speedBoost = this.strain > 0.7 ? 1 + (this.strain - 0.7) * 0.38 : 1;
      const eighthDur = (60 / (carol.bpm * speedBoost)) / 2;

      while (nextTime < this.ctx.currentTime + 0.22) {
        if (leadRem <= 0) {
          if (leadIdx >= carol.lead.length) {
            leadIdx = 0;
            bassIdx = 0;
            this.carolIdx = (this.carolIdx + 1) % CAROLS.length;
          }
          const [f, d] = carol.lead[leadIdx++];
          leadRem = d;
          if (f) this.bell(f, nextTime, d * eighthDur * 1.15, 0.17);
        }
        if (bassRem <= 0) {
          const [bf, bd] = carol.bass[bassIdx % carol.bass.length];
          bassIdx++;
          bassRem = bd;
          if (bf) this.bassNote(bf, nextTime, bd * eighthDur * 0.95, 0.16);
        }
        if (eighthCount % 2 === 0) {
          this.sleighBell(nextTime, eighthCount % 4 === 0 ? 0.055 : 0.032, 0.09);
        }

        leadRem--;
        bassRem--;
        eighthCount++;
        nextTime += eighthDur;
      }
      this.timer = setTimeout(schedule, 75);
    };

    schedule();
  }

  stopMusic() {
    this.playingMusic = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  tapKey(digit) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.5];
    const f = typeof digit === 'number' ? scale[digit % scale.length] : 392;
    this.bell(f, t, 0.09, 0.15);
  }

  /** Bright ascending chime when a question is answered (brighter for faster answers!). */
  correctAnswer(elapsedSeconds, tier = 3) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    const fast = elapsedSeconds <= 2.0;
    const notes = fast
      ? ['C6', 'E6', 'G6', 'C7']
      : tier >= 4
        ? ['G5', 'B5', 'D6', 'G6']
        : ['C5', 'E5', 'G5', 'C6'];
    notes.forEach((n, i) => this.bell(freq(n), t + i * 0.045, 0.28, 0.24));
    this.sleighBell(t + 0.04, 0.11, 0.14);
  }

  /** Comical low slide when the 10-second timer runs out. */
  timeout() {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(115, t + 0.34);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 650;
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    o.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.38);
  }

  /** Wooden groan when a branch lands at >72% of its buckling threshold! */
  branchCreak(intensity = 0.5) {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const dur = 0.24 + intensity * 0.22;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    // Stick-slip wooden creakratchet pitch contour
    o.frequency.setValueAtTime(95 + intensity * 30, t);
    o.frequency.linearRampToValueAtTime(68, t + dur * 0.5);
    o.frequency.linearRampToValueAtTime(112, t + dur * 0.8);
    o.frequency.linearRampToValueAtTime(58, t + dur);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 340;
    bp.Q.value = 4.5;

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18 + intensity * 0.14, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    o.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** Dramatic creak windup right before the tree bucks! */
  windupGroan() {
    this.stopMusic();
    if (!this.ensure()) return;
    this.branchCreak(1.0);
    const t = this.ctx.currentTime;
    // Rising tension timpani/sleigh roll
    for (let i = 0; i < 7; i++) {
      this.sleighBell(t + i * 0.07, 0.06 + i * 0.015, 0.08);
    }
  }

  /** Giant springy BUCK + sleigh-bell & brass fanfare when the tree explodes! */
  explosion() {
    if (!this.ensure()) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // 1. Deep punchy thump + cartoon spring catapult TWANG!
    const boing = ctx.createOscillator();
    const bg = ctx.createGain();
    boing.type = 'triangle';
    boing.frequency.setValueAtTime(95, t);
    boing.frequency.exponentialRampToValueAtTime(540, t + 0.18);
    boing.frequency.exponentialRampToValueAtTime(180, t + 0.42);
    bg.gain.setValueAtTime(0.45, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    boing.connect(bg);
    bg.connect(this.master);
    boing.start(t);
    boing.stop(t + 0.47);

    // 2. Big sleigh-bell & shimmer burst
    for (let i = 0; i < 6; i++) {
      this.sleighBell(t + i * 0.055, 0.16, 0.22);
    }

    // 3. Festive celebratory fanfare chord ("TA-DA!")
    const fanfare = [
      ['C5', 0.12, 0.18],
      ['E5', 0.18, 0.18],
      ['G5', 0.24, 0.18],
      ['C6', 0.32, 0.65],
      ['E6', 0.32, 0.65],
      ['G6', 0.32, 0.65],
    ];
    for (const [n, delay, dur] of fanfare) {
      this.bell(freq(n), t + delay, dur, 0.24);
    }
  }

  /** Sparkling glass-chime pop as each flung bauble bursts into glitter! */
  baublePop() {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    const sparkle = [1318.5, 1567.98, 1760, 2093, 2349.32, 2637];
    const f = sparkle[Math.floor(Math.random() * sparkle.length)];
    this.bell(f, t, 0.16, 0.12);
  }
}
