// All the sound, made live with Web Audio: a tune for every part of the game, which
// fills out as you play better, and the noises. Nothing is recorded or borrowed.

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
export function midi(n) { const m = n.match(/^([A-G])([#b]?)(\d)$/); return 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
/** 'A4:3 R:2 ...' (lengths in sixteenths) to a list of { at, n, len } and the total length. */
export function tune(s) { let at = 0; const notes = []; for (const w of s.trim().split(/\s+/)) { if (w === '|') continue; const [n, d] = w.split(':'), len = Number(d); if (n !== 'R') notes.push({ at, n: midi(n), len }); at += len; } return { notes, len: at }; }

const CH = { maj: [0, 4, 7], min: [0, 3, 7] };
const chord = (s) => { const m = s.match(/^([A-G][#b]?)(m?)$/); const root = midi(`${m[1]}3`); return { root: root > 52 ? root - 12 : root, t: m[2] ? CH.min : CH.maj }; };

// drums: k kick, s snare, h hat, a sixteenth to a letter. bass: chord notes by number
// (0 root, 1 third, 2 fifth, 3 octave). arp: the same, an octave or two higher.
export const TRACKS = {
  main: { bpm: 122, chords: 'Am F C G Am F C G', k: 'x...x...x...x...', s: '....x.......x..x', h: '..x...x...x...x.', bass: '0.00.0030.00.030', arp: '0123210301232103', leadType: 'sawtooth',
    lead: 'A4:3 C5:3 E5:2 D5:4 C5:4 | A4:3 C5:3 F5:2 E5:4 C5:4 | G4:3 C5:3 E5:2 G5:4 E5:4 | D5:6 B4:2 D5:8 | E5:3 E5:3 A5:2 G5:4 E5:4 | F5:3 E5:3 C5:2 A4:8 | C5:3 D5:3 E5:2 G5:4 E5:4 | D5:4 E5:4 D5:8' },
  ready: { bpm: 122, chords: 'Am F C G', k: 'x.......x.......', s: '................', h: '....x.......x...', bass: '0...0...0...0...', arp: '0.2.3.2.0.2.3.2.', lead: '' },
  mission: { bpm: 140, chords: 'Em C D Bm Em C D B', k: 'x..x..x.x..x..x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', bass: '0003000300030023', arp: '0213021302130213', leadType: 'square',
    lead: 'E5:2 E5:2 R:2 G5:2 F#5:2 E5:2 B4:4 | C5:2 E5:2 R:2 G5:2 A5:4 G5:4 | F#5:2 F#5:2 R:2 A5:2 G5:2 F#5:2 D5:4 | B4:4 D5:4 F#5:8 | E5:2 E5:2 R:2 G5:2 B5:2 A5:2 G5:4 | E5:2 G5:2 R:2 C6:2 B5:4 G5:4 | A5:3 F#5:3 D5:2 A5:4 F#5:4 | B5:6 A5:2 F#5:8' },
  multi: { bpm: 154, chords: 'Dm Bb C Am Dm Bb C A', k: 'x...x...x...x.x.', s: '....x..x....x..x', h: 'xxx.xxx.xxx.xxx.', bass: '0303030303030303', arp: '0123012301230123', leadType: 'sawtooth',
    lead: 'D5:2 F5:2 A5:4 G5:2 F5:2 E5:4 | F5:2 D5:2 Bb4:4 D5:2 F5:2 Bb5:4 | G5:2 E5:2 C5:4 E5:2 G5:2 C6:4 | A5:6 G5:2 E5:8 | D5:2 F5:2 A5:4 D6:4 A5:4 | Bb5:4 A5:4 F5:4 D5:4 | E5:2 G5:2 C6:4 G5:4 E5:4 | C#5:4 E5:4 A5:8' },
  blocks: { bpm: 104, chords: 'C Am F G C Em F G', k: 'x.....x.x.......', s: '....x.......x...', h: 'x...x...x...x.x.', bass: '0.....2.0...3...', arp: '0...2...3...2...', leadType: 'triangle',
    lead: 'E5:4 G5:2 E5:2 C5:4 D5:4 | E5:4 A4:4 C5:8 | A4:2 C5:2 F5:4 E5:4 C5:4 | D5:8 G4:4 B4:4 | C5:4 E5:2 G5:2 C6:4 G5:4 | B5:4 G5:4 E5:8 | A5:2 G5:2 F5:4 C5:4 F5:4 | G5:6 F5:2 D5:8' },
  safari: { bpm: 128, chords: 'F Dm Bb C F Dm Bb C', k: 'x...x...x...x...', s: '..x...x...x...x.', h: 'x.xxx.xxx.xxx.xx', bass: '0...2...0...2.1.', arp: '3.2.1.2.3.2.1.2.', leadType: 'square',
    lead: 'C5:2 F5:2 A5:2 F5:2 G5:2 F5:2 C5:4 | D5:2 F5:2 A5:2 F5:2 D5:4 R:4 | Bb4:2 D5:2 F5:2 D5:2 G5:2 F5:2 D5:4 | E5:2 G5:2 C6:4 Bb5:2 G5:2 E5:4 | F5:2 A5:2 C6:2 A5:2 G5:2 A5:2 F5:4 | D5:2 F5:2 A5:4 G5:2 F5:2 D5:4 | Bb5:2 A5:2 G5:2 F5:2 D5:4 F5:4 | G5:3 E5:3 G5:2 F5:8' },
  boss: { bpm: 146, chords: 'Cm Cm Ab G Cm Eb Ab G', k: 'x.x...x.x.x...x.', s: '....x.......x.xx', h: 'x.x.x.x.x.x.x.x.', bass: '0000300020003020', arp: '0.1.0.2.0.1.0.3.', leadType: 'sawtooth',
    lead: 'C5:4 G4:2 C5:2 Eb5:4 D5:2 C5:2 | G5:4 F#5:4 F5:4 Eb5:4 | Ab5:4 G5:2 Eb5:2 C5:4 Eb5:4 | D5:4 B4:4 G4:8 | C5:2 C5:2 Eb5:2 G5:2 C6:8 | Bb5:4 G5:4 Eb5:4 G5:4 | Ab5:2 G5:2 F5:2 Eb5:2 C5:8 | B4:4 D5:4 G5:8' },
  wizard: { bpm: 168, chords: 'E B C#m A E B A B', k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', bass: '0303030303030303', arp: '0123232101232321', leadType: 'sawtooth',
    lead: 'E5:4 G#5:4 B5:6 A5:2 | F#5:4 B5:4 D#5:4 F#5:4 | G#5:4 E5:4 C#6:6 B5:2 | A5:4 C#6:4 E6:8 | B5:4 G#5:4 E5:4 G#5:4 | F#5:3 G#5:3 F#5:2 B5:8 | C#6:4 B5:4 A5:4 G#5:4 | F#5:4 A5:4 B5:8' },
  video: { bpm: 156, chords: 'Am G F E', k: 'x...x...x...x...', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', bass: '0.0.3.0.0.0.3.0.', arp: '0123012301230123', leadType: 'square', lead: 'A5:2 E5:2 C5:2 E5:2 A5:4 C6:4 | B5:2 G5:2 D5:2 G5:2 B5:8 | A5:2 F5:2 C5:2 F5:2 A5:4 C6:4 | B5:4 G#5:4 E5:8' },
  chip: { bpm: 150, chords: 'C Am F G C Am Dm G', k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', bass: '0.3.0.3.0.3.0.3.', arp: '0123210301232103', leadType: 'square', lead: 'G5:2 E5:2 G5:2 C6:4 G5:2 E5:4 | A5:2 E5:2 C5:2 E5:4 A5:2 C6:4 | F5:2 A5:2 C6:4 A5:2 F5:2 A5:4 | G5:4 D5:4 B5:8 | C6:2 G5:2 E5:2 G5:4 C6:2 E6:4 | C6:4 A5:4 E5:8 | F5:2 F5:2 A5:4 D6:4 A5:4 | B5:4 G5:4 G5:8' },
  chase: { bpm: 152, chords: 'Em Em C D Em Em Am B', k: 'x..x..x.x..x..x.', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx', bass: '0030030000300303', arp: '0213021302130213', leadType: 'sawtooth', lead: 'E5:2 G5:2 B5:4 A5:2 G5:2 F#5:4 | E5:4 B4:4 E5:8 | C5:2 E5:2 G5:4 E5:4 C5:4 | D5:4 F#5:4 A5:8 | E5:2 G5:2 B5:4 D6:4 B5:4 | G5:4 E5:4 B5:8 | C6:4 A5:4 E5:4 A5:4 | B5:4 F#5:4 D#5:8' },
  fight: { bpm: 160, chords: 'Am Am F G Am Am F E', k: 'x...x..xx...x...', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', bass: '0.00.03.0.00.030', arp: '3210321032103210', leadType: 'sawtooth', lead: 'A4:2 A4:2 C5:2 A4:2 D5:2 C5:2 A4:4 | E5:2 D5:2 C5:4 A4:8 | F5:4 E5:4 C5:8 | G5:4 F5:4 D5:8 | A5:2 A5:2 G5:2 E5:2 D5:4 C5:4 | A4:4 C5:4 E5:8 | F5:4 A5:4 C6:8 | B5:4 G#5:4 E5:8' },
  deep: { bpm: 104, chords: 'Am Em F C Dm Am F G', k: 'x.......x.......', s: '........x.......', h: '....x.......x.x.', bass: '0.......0...3...', arp: '0.1.2.3.2.1.0.3.', leadType: 'triangle', lead: 'E5:8 A5:8 | G5:12 E5:4 | F5:8 C6:8 | G5:16 | A5:8 F5:4 D5:4 | E5:12 C5:4 | A5:8 C6:8 | D6:8 B5:8' },
  bonus: { bpm: 132, chords: 'C F G C', k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', bass: '0.2.3.2.0.2.3.2.', arp: '0123012301230123', lead: '' },
  win: { bpm: 140, chords: 'C G Am F C G F C', k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', bass: '0.0.2.2.3.3.2.2.', arp: '0123012301230123', leadType: 'sawtooth', lead: 'C5:2 C5:2 C5:2 G5:6 E5:4 | D5:4 G5:4 B5:8 | C6:4 B5:2 A5:2 E5:8 | F5:4 A5:4 C6:8 | G5:4 E5:4 C5:4 E5:4 | D5:4 G5:4 G5:8 | A5:4 G5:4 F5:4 D5:4 | C5:4 E5:4 C6:8' },
  over: { bpm: 84, chords: 'Am F C G', k: 'x.......x.......', s: '........x.......', h: '................', bass: '0.......0.......', arp: '0...1...2...3...', leadType: 'triangle', lead: 'E5:8 C5:8 | A4:8 C5:8 | G4:8 E5:8 | D5:16' },
};
for (const t of Object.values(TRACKS)) { t.c = t.chords.split(' ').map(chord); t.bars = t.c.length; t.steps = new Map(); if (t.lead) for (const n of tune(t.lead).notes) t.steps.set(n.at, n); }

const SAY = { ko: 'Knock out!', breach: 'Hull breach!', freeze: 'Time freeze!', morph: 'New table!', multiball: 'Multiball!', super: 'Super jackpot!', jackpot: 'Jackpot!', storm: 'Ball storm!', wizard: 'Supernova!', extra: 'Extra ball!', gasp: 'Mash! Mash! Mash!', gaspSaved: 'Not today!', skill: 'Skill shot!', bossDead: 'Mothership destroyed!', missionWon: 'Mission complete!', hole: 'Black hole!', legend: 'A legendary has appeared!', tilt: 'Tilt!', gameover: 'Game over' };

export class Sound {
  constructor() { this.ctx = null; this.music = 0.6; this.sfx = 0.8; this.voice = false; this.track = null; this.want = null; this.heat = 0; this.last = {}; this.live = 0; }

  /** iOS only starts sound from a touch, so every touch calls this. */
  unlock() {
    if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.build(new AC()); }
    if (this.ctx.state !== 'running') this.ctx.resume?.().catch(() => {});
  }

  build(ctx) {
    this.ctx = ctx;
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const comp = this.comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
    this.master = gain(1.7, ctx.destination); comp.connect(this.master);
    this.mBus = gain(0, comp); this.sBus = gain(0, comp);
    this.duck = gain(1, this.mBus);
    // a little echo for the tune
    const d = ctx.createDelay(1), fb = gain(0.3, d), lp = ctx.createBiquadFilter(); d.delayTime.value = 0.27; lp.frequency.value = 2600; d.connect(lp); lp.connect(fb); lp.connect(this.duck); this.echo = gain(0.24, d);
    const n = this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = n.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.volumes();
  }
  volumes() { if (!this.ctx) return; const t = this.ctx.currentTime; this.mBus.gain.setTargetAtTime(this.music * 0.5, t, 0.03); this.sBus.gain.setTargetAtTime(this.sfx * 0.9, t, 0.03); }
  set(o) { Object.assign(this, o); this.volumes(); }
  get ready() { return this.ctx && (this.ctx.state === 'running' || this.offline); }

  // ---- building blocks ----
  tone(f, dur, { type = 'square', to, vol = 0.2, at = 0, bus, cut, attack = 0.004, detune = 0, send = 0 } = {}) {
    const { ctx } = this, t = Math.max(ctx.currentTime, at || ctx.currentTime), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(Math.max(20, f), t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    let out = o; if (cut) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + dur); l.Q.value = 4; o.connect(l); out = l; }
    out.connect(g); g.connect(bus ?? this.sBus); if (send) g.connect(this.echo);
    o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur, { vol = 0.3, at = 0, type = 'lowpass', f = 1200, to, bus, q = 0.7 } = {}) {
    const { ctx } = this, t = Math.max(ctx.currentTime, at || ctx.currentTime), s = ctx.createBufferSource(), g = ctx.createGain(), l = ctx.createBiquadFilter();
    s.buffer = this.noiseBuf; s.loop = true; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f, t); if (to) l.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(l); l.connect(g); g.connect(bus ?? this.sBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  run(notes, gap, o = {}) { const t = this.ctx.currentTime; notes.forEach((n, i) => this.tone(hz(n), o.dur ?? gap * 1.6, { ...o, at: t + i * gap })); }
  thud(at, vol, f = 130) { this.tone(f, 0.16, { type: 'sine', to: 42, vol, at, bus: this.duck }); }
  blast(size = 1) { const v = Math.min(1, 0.45 + size * 0.2); this.noise(0.35 + size * 0.25, { vol: v * 0.8, f: 2600, to: 90 }); this.tone(150, 0.4 + size * 0.15, { type: 'sine', to: 28, vol: v }); this.noise(0.09, { vol: v * 0.4, type: 'highpass', f: 2500 }); this.dip(0.35); }
  dip(to) { const t = this.ctx.currentTime, g = this.duck.gain; g.cancelScheduledValues(t); g.setValueAtTime(to, t); g.linearRampToValueAtTime(1, t + 0.5); }

  // ---- the band ----
  play(name) { this.want = name; }
  /** Called every frame: writes the next moment of music. */
  pump() {
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    if (this.want !== this.track) { this.track = this.want; this.step = 0; this.next = now + 0.06; }
    const t = TRACKS[this.track]; if (!t || this.music <= 0) { this.next = now + 0.06; return; }
    if (this.next < now - 0.2) this.next = now + 0.05; // been away
    while (this.next < now + (this.offline ? 60 : 0.14)) { this.beat(t, this.step, this.next); this.next += 60 / t.bpm / 4; this.step++; if (this.offline && this.step > 256) break; }
  }
  beat(t, step, at) {
    const i = step % 16, bar = Math.floor(step / 16) % t.bars, c = t.c[bar], six = 60 / t.bpm / 4, round = Math.floor(step / 16 / t.bars), bus = this.duck, full = t !== TRACKS.main;
    if (t.k[i] === 'x') this.thud(at, 0.75);
    if (t.s[i] === 'x') { this.noise(0.13, { vol: 0.3, at, type: 'bandpass', f: 1900, bus }); this.tone(190, 0.09, { type: 'triangle', to: 110, vol: 0.25, at, bus }); }
    if (t.h[i] === 'x') this.noise(i % 4 === 2 ? 0.07 : 0.03, { vol: 0.1, at, type: 'highpass', f: 7500, bus });
    const deg = (n) => (n === 3 ? 12 : c.t[n]);
    if (t.bass[i] !== '.') this.tone(hz(c.root - 12 + deg(Number(t.bass[i]))), six * 1.7, { type: 'sawtooth', vol: 0.3, at, bus, cut: 620 + this.heat * 900 });
    if (t.arp[i] !== '.' && (full || this.heat > 0.25 || round % 2)) this.tone(hz(c.root + 12 + deg(Number(t.arp[i]))), six * 1.3, { type: t === TRACKS.blocks || t === TRACKS.safari ? 'triangle' : 'square', vol: 0.055, at, bus, cut: 3000, send: 0.3 });
    if (i === 0) for (const n of c.t) this.tone(hz(c.root + 12 + n), six * 15, { type: 'sawtooth', vol: 0.03, at, bus, cut: 900, attack: 0.12 });
    const n = t.steps.get(step % (t.bars * 16));
    if (n && (full || this.heat > 0.05 || round % 2 === 0)) { const o = { type: t.leadType, vol: t.leadType === 'triangle' ? 0.24 : 0.1, at, bus, cut: t.leadType === 'triangle' ? 0 : 3400, attack: 0.01, send: 1 }; this.tone(hz(n.n), six * n.len * 0.95, o); if (t.leadType === 'sawtooth') this.tone(hz(n.n), six * n.len * 0.95, { ...o, detune: 11, vol: 0.07 }); }
  }

  // ---- the noises ----
  say(id) {
    if (!this.voice || !SAY[id] || !window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(SAY[id]); u.pitch = 0.6; u.rate = 1.1; u.volume = Math.min(1, this.sfx + 0.2); speechSynthesis.cancel(); speechSynthesis.speak(u);
  }

  consume(events) {
    if (!this.ready) return;
    const now = this.ctx.currentTime; let n = 0;
    for (const e of events) {
      const key = e.t + (e.i ?? '');
      if (now - (this.last[key] ?? -1) < 0.045 || n > 7) continue; // not the same sound twice at once
      this.last[key] = now; n++;
      this.effect(e); this.say(e.t);
    }
  }

  effect(e) {
    const t = this.ctx.currentTime, tri = { type: 'triangle', vol: 0.3 }, sq = { type: 'square', vol: 0.13 }, r = Math.random();
    switch (e.t) {
      case 'flip': this.noise(0.05, { vol: 0.45, f: 1100 }); this.tone(170, 0.06, { type: 'triangle', to: 80, vol: 0.7 }); break;
      case 'thwack': this.tone(300 + r * 60, 0.06, { type: 'triangle', to: 130, vol: Math.min(0.4, e.speed / 3500) }); break;
      case 'wall': this.tone(900 + r * 300, 0.03, { type: 'triangle', vol: Math.min(0.16, e.speed / 6000) }); break;
      case 'clack': this.tone(2300 + r * 500, 0.025, { type: 'sine', vol: 0.16 }); break;
      case 'sling': this.noise(0.05, { vol: 0.3, type: 'bandpass', f: 2200 }); this.tone(520, 0.1, { type: 'sawtooth', to: 190, vol: 0.2 }); break;
      case 'bumper': this.tone([392, 523, 659][e.i % 3] * (e.kind === 'tree' ? 0.75 : 1), 0.2, { type: 'square', vol: 0.24, to: [784, 1047, 1319][e.i % 3] }); this.tone(120, 0.12, { type: 'sine', to: 50, vol: 0.6 }); break;
      case 'target': this.run([76, 83], 0.05, sq); break;
      case 'door': this.noise(0.16, { vol: 0.4, f: 1800, to: 200 }); this.run([64, 71], 0.05, sq); break;
      case 'doorOpen': this.run([52, 59, 64, 71], 0.06, { type: 'sawtooth', vol: 0.12 }); break;
      case 'bank': case 'nova': case 'lock': this.run([72, 76, 79, 84, 88], 0.055, sq); break;
      case 'roll': this.tone(hz(76 + e.i * 3), 0.16, tri); break;
      case 'spin': this.tone(1200 + Math.min(900, e.v * 40), 0.035, { type: 'square', vol: 0.08 }); break;
      case 'charge': this.tone(140 + e.q * 420, 0.05, { type: 'triangle', vol: 0.18 }); break;
      case 'launch': this.noise(0.45, { vol: 0.35, type: 'bandpass', f: 400, to: 3800 }); this.tone(110, 0.5, { type: 'sawtooth', to: 900, vol: 0.13 }); break;
      case 'rampIn': this.tone(260, 0.5, { type: 'sine', to: 1200, vol: 0.2 }); break;
      case 'rampFail': this.tone(700, 0.45, { type: 'sine', to: 160, vol: 0.2 }); break;
      case 'shot': this.run([72, 79, 84].map((n) => n + Math.min(6, (e.combo - 1)) * 2), 0.06, sq); break;
      case 'combo': this.run([84, 88, 91, 96].map((n) => n + e.n), 0.045, { type: 'square', vol: 0.1 }); break;
      case 'lit': this.run([67, 72, 76, 79, 84, 79, 84], 0.07, sq); break;
      case 'portal': this.tone(1400, 0.7, { type: 'sine', to: 90, vol: 0.35 }); this.tone(1430, 0.7, { type: 'sawtooth', to: 95, vol: 0.09 }); break;
      case 'eject': this.tone(120, 0.2, { type: 'sawtooth', to: 700, vol: 0.2 }); this.noise(0.15, { vol: 0.3, f: 2500 }); break;
      case 'boom': this.blast(e.loud ? e.size + 0.6 : e.size * 0.6); break;
      case 'bigbang': this.blast(4); this.tone(60, 1.8, { type: 'sawtooth', to: 25, vol: 0.4, cut: 500 }); this.run([60, 64, 67, 72, 76, 79, 84], 0.09, { type: 'sawtooth', vol: 0.12, dur: 0.8 }); break;
      case 'jackpot': this.blast(1.5); this.run([72, 76, 79, 84, 79, 84, 88, 91], 0.06, { type: 'square', vol: 0.15 }); break;
      case 'super': this.blast(3); this.run([60, 67, 72, 76, 79, 84, 88, 91, 96, 91, 96], 0.07, { type: 'sawtooth', vol: 0.15, dur: 0.35 }); break;
      case 'multiball': case 'storm': case 'wizard': this.blast(2.5); this.tone(220, 1.1, { type: 'sawtooth', to: 880, vol: 0.2 }); this.tone(223, 1.1, { type: 'sawtooth', to: 892, vol: 0.2 }); break;
      case 'split': this.run([60, 67, 72].map((n) => n + Math.log2(e.n) * 2 | 0), 0.04, { type: 'square', vol: 0.13 }); break;
      case 'mission': case 'world': case 'video': this.run([55, 62, 67, 71, 74], 0.09, { type: 'sawtooth', vol: 0.14, dur: 0.4 }); break;
      case 'missionWon': case 'skill': this.run([67, 71, 74, 79, 74, 79, 83], 0.075, { type: 'square', vol: 0.14, dur: 0.2 }); break;
      case 'missionLost': case 'powerEnd': this.run([67, 63, 60, 55], 0.11, tri); break;
      case 'comet': this.run([79, 86, 91], 0.06, sq); break;
      case 'tickdown': this.tone(880, 0.09, { type: 'square', vol: 0.2 }); break;
      case 'break': this.noise(0.1, { vol: 0.35, type: 'bandpass', f: 700 + r * 700 }); if (['gold', 'ruby', 'gem', 'chest'].includes(e.kind)) this.run([84, 88, 91], 0.05, { type: 'triangle', vol: 0.25 }); else this.tone(180 + r * 80, 0.06, { type: 'square', to: 90, vol: 0.14 }); break;
      case 'crack': this.noise(0.05, { vol: 0.3, type: 'bandpass', f: 1500 }); break;
      case 'fuse': this.noise(0.6, { vol: 0.2, type: 'highpass', f: 5000 }); break;
      case 'appear': this.tone(400, 0.12, { type: 'sine', to: 900, vol: 0.18 }); break;
      case 'legend': this.run([48, 55, 60, 63, 67, 72, 75, 79], 0.1, { type: 'sawtooth', vol: 0.14, dur: 0.6 }); break;
      case 'bonk': this.tone(500, 0.14, { type: 'square', to: 190, vol: 0.2 }); break;
      case 'orb': this.tone(300, 0.25, { type: 'sine', to: 1500, vol: 0.28 }); break;
      case 'wobble': this.tone(330, 0.09, { type: 'triangle', to: 260, vol: 0.35 }); break;
      case 'caught': this.run(e.isNew ? [72, 72, 72, 77, 81, 84] : [72, 77, 81, 84], 0.09, { type: 'square', vol: 0.15, dur: 0.22 }); break;
      case 'escape': this.run([72, 66, 60], 0.08, sq); break;
      case 'clang': this.tone(1900, 0.3, { type: 'square', to: 1750, vol: 0.09 }); this.tone(1270, 0.3, { type: 'square', vol: 0.09 }); break;
      case 'bossHit': this.blast(1); this.tone(900, 0.3, { type: 'sawtooth', to: 200, vol: 0.15 }); break;
      case 'bolt': this.tone(1300, 0.2, { type: 'sawtooth', to: 220, vol: 0.1 }); break;
      case 'laser': this.tone(2200, 0.17, { type: 'sawtooth', to: 240, vol: 0.18 }); break;
      case 'power': this.run([60, 64, 67, 72, 76, 79, 84], 0.035, { type: 'square', vol: 0.14 }); break;
      case 'gem': case 'visitor': this.run([91, 88, 91, 88, 91], 0.06, { type: 'triangle', vol: 0.2 }); break;
      case 'presents': this.run([76, 76, 76, 76, 76, 76, 76, 79, 72, 74, 76], 0.13, { type: 'triangle', vol: 0.3 }); break;
      case 'mystery': this.run([60, 63, 66, 69, 72, 75, 78], 0.05, sq); break;
      case 'reel': this.tone(700 + e.n * 200, 0.09, { type: 'square', vol: 0.2 }); break;
      case 'hole': this.tone(90, 1.6, { type: 'sawtooth', to: 40, vol: 0.3, cut: 700 }); this.tone(1500, 1.4, { type: 'sine', to: 100, vol: 0.15 }); break;
      case 'orbitRound': this.tone(300 + e.n * 300, 0.1, { type: 'sine', vol: 0.22 }); break;
      case 'sling-shot': this.tone(200, 0.4, { type: 'sawtooth', to: 1800, vol: 0.18 }); break;
      case 'kickback': this.tone(90, 0.2, { type: 'square', to: 500, vol: 0.25 }); this.noise(0.12, { vol: 0.35, f: 3000 }); break;
      case 'nudge': this.noise(0.09, { vol: 0.4, f: 300 }); break;
      case 'tilt': this.tone(110, 1.1, { type: 'sawtooth', to: 40, vol: 0.4 }); break;
      case 'saved': this.run([67, 72, 79], 0.07, tri); break;
      case 'gasp': this.tone(880, 0.9, { type: 'sine', to: 220, vol: 0.3 }); break;
      case 'mash': this.tone(300 + e.n * 90, 0.06, { type: 'square', vol: 0.22 }); break;
      case 'gaspSaved': this.blast(1.5); this.run([60, 67, 72, 79, 84], 0.06, { type: 'square', vol: 0.16 }); break;
      case 'drain': this.run([60, 58, 55, 51, 48], 0.12, { type: 'triangle', vol: 0.32, dur: 0.25 }); break;
      case 'bonusLine': this.run([72, 79], 0.05, sq); break;
      case 'bonusTotal': this.run([72, 76, 79, 84], 0.07, { type: 'square', vol: 0.15 }); break;
      case 'extra': case 'trophy': case 'unlock': this.run([79, 84, 88, 91, 96], 0.09, { type: 'triangle', vol: 0.3, dur: 0.3 }); break;
      case 'gameover': this.run([72, 67, 64, 60], 0.2, { type: 'triangle', vol: 0.3, dur: 0.5 }); break;
      case 'ui': this.tone(880, 0.05, { type: 'square', vol: 0.12 }); break;
      case 'star': this.run([84, 91], 0.05, sq); break;
      case 'crash': this.blast(1.2); break;
      case 'hap': this.run(e.light ? [67, 74, 79] : [52, 59, 64, 71, 76], e.light ? 0.06 : 0.075, { type: 'sawtooth', vol: 0.15, dur: 0.3 }); if (!e.light) this.blast(1); break;
      case 'hapWon': this.blast(1.5); this.run([67, 72, 76, 79, 76, 79, 84, 88], 0.08, { type: 'square', vol: 0.15, dur: 0.2 }); break;
      case 'morph': for (let i = 0; i < 14; i++) this.noise(0.07, { vol: 0.35, at: t + i * 0.085, type: 'bandpass', f: 500 + i * 160 }); this.tone(60, 1.5, { type: 'sawtooth', to: 480, vol: 0.2 }); this.blast(2); break;
      case 'coin': this.run([83, 88], 0.05, { type: 'square', vol: 0.1 }); break;
      case 'zapbolt': this.noise(0.22, { vol: 0.5, type: 'highpass', f: 1500 }); this.tone(1800, 0.2, { type: 'sawtooth', to: 90, vol: 0.22 }); break;
      case 'flare': this.noise(0.35, { vol: 0.4, type: 'bandpass', f: 500, to: 2600 }); break;
      case 'meow': this.tone(520, 0.5, { type: 'sawtooth', to: 860, vol: 0.16, cut: 1900, attack: 0.05 }); this.tone(860, 0.45, { type: 'sawtooth', to: 430, vol: 0.16, cut: 1700, at: t + 0.34 }); break;
      case 'swat': this.noise(0.08, { vol: 0.5, f: 1600 }); this.tone(240, 0.12, { type: 'triangle', to: 90, vol: 0.5 }); break;
      case 'munch': this.tone(e.n % 2 ? 420 : 560, 0.08, { type: 'square', to: e.n % 2 ? 620 : 380, vol: 0.13 }); break;
      case 'ghost': this.run([72, 79, 84, 91], 0.05, sq); break;
      case 'ghosted': case 'pongLost': case 'rivalStar': this.run([64, 60, 55], 0.09, sq); break;
      case 'pong': this.tone(480, 0.07, { type: 'square', vol: 0.16 }); break;
      case 'pongPoint': this.run([76, 83, 88], 0.07, sq); break;
      case 'drop': this.tone(130, 0.09, { type: 'square', to: 70, vol: 0.22 }); break;
      case 'line': this.run([72, 76, 79, 84, 88, 91], 0.045, { type: 'square', vol: 0.15 }); break;
      case 'chuff': this.noise(0.16, { vol: 0.25, type: 'bandpass', f: 900 }); break;
      case 'loot': this.blast(0.9); this.run([84, 88, 91, 96], 0.04, { type: 'triangle', vol: 0.25 }); break;
      case 'grab': this.tone(90, 0.8, { type: 'sawtooth', to: 220, vol: 0.4, cut: 700 }); break;
      case 'splash': this.noise(0.45, { vol: 0.4, type: 'bandpass', f: 1400, to: 300 }); break;
      case 'quack': for (const k of [0, 0.13]) this.tone(480, 0.1, { type: 'sawtooth', to: 330, vol: 0.3, cut: 1500, at: t + k }); break;
      case 'stomp': this.blast(3); this.tone(70, 0.6, { type: 'sine', to: 25, vol: 1 }); break;
      case 'boing': this.tone(160, 0.4, { type: 'triangle', to: 900, vol: 0.35 }); break;
      case 'tickle': this.run([84, 88, 84, 88, 91], 0.05, { type: 'triangle', vol: 0.25 }); break;
      case 'freeze': this.tone(2400, 0.9, { type: 'sine', to: 140, vol: 0.25 }); this.dip(0.15); break;
      case 'timeshot': this.tone(180, 0.35, { type: 'sawtooth', to: 1900, vol: 0.22 }); this.noise(0.2, { vol: 0.35, f: 3000 }); break;
      case 'fuseTick': this.tone(700 + e.q * 900, 0.06, { type: 'square', vol: 0.2 }); break;
      case 'breach': this.blast(4); this.noise(1.6, { vol: 0.5, type: 'bandpass', f: 300, to: 4000 }); break;
      case 'tunnel': this.tone(80, 1.6, { type: 'sawtooth', to: 1400, vol: 0.2 }); this.tone(1600, 1.4, { type: 'sine', to: 70, vol: 0.25 }); break;
      case 'planet': this.run([60, 67, 72, 76, 79].map((n) => n + e.n), 0.07, { type: 'triangle', vol: 0.3, dur: 0.5, send: 0.6 }); this.blast(1); break;
      case 'swing': this.noise(0.12, { vol: 0.25, type: 'bandpass', f: 600, to: 2400 }); break;
      case 'punch': this.noise(0.1, { vol: 0.6, f: 1500 }); this.tone(190, 0.14, { type: 'triangle', to: 50, vol: 0.8 }); break;
      // Breakout's own beeps
      case 'bkBrick': this.tone(980, 0.05, { type: 'square', vol: 0.16 }); break;
      case 'bkPaddle': this.tone(490, 0.06, { type: 'square', vol: 0.16 }); break;
      case 'bkWall': this.tone(245, 0.05, { type: 'square', vol: 0.12 }); break;
      case 'bkLost': this.tone(220, 0.65, { type: 'square', to: 55, vol: 0.18 }); break;
      case 'gong': this.tone(196, 1.4, { type: 'triangle', vol: 0.4 }); this.tone(293, 1.1, { type: 'sine', vol: 0.25 }); break;
      case 'ko': this.blast(2.5); this.run([60, 55, 48], 0.16, { type: 'sawtooth', vol: 0.2, dur: 0.5 }); break;
      case 'fight': this.tone(130, 0.9, { type: 'sawtooth', to: 520, vol: 0.25 }); break;
    }
  }
}
