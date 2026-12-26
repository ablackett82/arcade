// Real 3D, for the two places that need it: the solar system, played as a pinball table,
// and the tunnels between dimensions. Plain WebGL; every planet is painted by its shader.
// If a device has no WebGL, both fall back to flat drawing in the same places.
import { SOLAR } from '../happen.js';
import { TAU, rgb, shine, rainbow, tint } from './util.js';

const NOISE = `
float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }`;

const FULL_VS = 'attribute vec2 p; varying vec2 v; void main(){ v=p; gl_Position=vec4(p,0.,1.); }';
const SKY_FS = `precision highp float; varying vec2 v; uniform vec3 fx,fy,fz; uniform float t; ${NOISE}
void main(){ vec3 d=normalize(fx*v.x+fy*v.y+fz);
  float n=fbm(d*2.6), m=fbm(d*5.+3.); vec3 c=vec3(.012,.01,.04)+vec3(.34,.08,.5)*pow(n,3.)*1.6+vec3(.05,.25,.5)*pow(m,3.)*1.4+vec3(.5,.2,.1)*pow(n*m*2.,3.);
  vec3 q=d*90.; float s=hash(floor(q)); vec3 f=fract(q)-.5; if(s>.965) c+=vec3(.8,.9,1.)*smoothstep(.28,.0,length(f))*(.6+.4*sin(t*3.+s*900.));
  gl_FragColor=vec4(c,1.); }`;
const BALL_VS = `attribute vec3 p,n; uniform mat4 vp,m; varying vec3 w,o,nn; void main(){ vec4 q=m*vec4(p,1.); w=q.xyz; o=p; nn=mat3(m)*n; gl_Position=vp*q; }`;
const BALL_FS = `precision highp float; varying vec3 w,o,nn; uniform vec3 a,b,eye,sun; uniform float kind,t,glow; ${NOISE}
void main(){ vec3 n=normalize(nn), e=normalize(eye-w), l=normalize(sun-w); vec3 c;
  float rim=pow(1.-max(dot(n,e),0.),2.6), lit=max(dot(n,l),0.);
  if(kind>4.5){ gl_FragColor=vec4(mix(a,vec3(1.),.25*max(n.y,0.))*(.55+.6*max(n.y,0.)+.3*lit)+a*glow+rim*.3,1.); return; }
  if(kind>3.5){ vec3 r=reflect(-e,n); float s=fbm(r*3.); c=mix(vec3(.25,.3,.42),vec3(.95),smoothstep(-.2,.9,r.y))*(.5+s)+vec3(1.,.75,.4)*pow(max(dot(r,l),0.),14.)*1.6+vec3(.5,.7,1.)*rim; gl_FragColor=vec4(c,1.); return; }
  if(kind>2.5){ float f=fbm(o*4.+vec3(0,t*.35,t*.2)), g=fbm(o*9.-t*.4); c=mix(vec3(1.,.32,.04),vec3(1.,.93,.55),smoothstep(.25,.75,f+g*.35)); gl_FragColor=vec4(c*1.25+rim*vec3(1.,.5,.1),1.); return; }
  if(kind>1.5){ float f=fbm(o*2.6+4.); c=mix(a,b,smoothstep(.5,.54,f)); c=mix(c,vec3(.95),smoothstep(.72,.8,abs(o.y))); c=mix(c,vec3(1.),smoothstep(.52,.7,fbm(o*3.5+vec3(t*.06,9.,0.)))*.85); }
  else if(kind>.5){ float y=o.y*7.+fbm(o*3.)*1.6; c=mix(a,b,.5+.5*sin(y*2.2))*(.8+.4*fbm(o*vec3(2.,14.,2.))); float s=length((o-vec3(.55,-.3,.75))*vec3(1.,2.,1.)); c=mix(b*.8,c,smoothstep(.2,.34,s)); }
  else { float f=fbm(o*4.5); c=mix(b,a,f*1.5-.2); c*=.75+.5*smoothstep(.3,.6,fbm(o*10.)); }
  gl_FragColor=vec4(c*(.13+1.15*lit)+a*rim*(.35+lit*.8)+glow*vec3(.25,1.,.5)*(rim+.12),1.); }`;
const GRID_VS = `attribute vec2 p; uniform mat4 vp; uniform vec3 wells[9]; uniform vec2 ball; varying float dep; varying vec2 q;
void main(){ float y=0.; for(int i=0;i<9;i++){ vec2 d=p-wells[i].xy; y-=wells[i].z/(dot(d,d)+.55); } dep=y; q=p-ball; gl_Position=vp*vec4(p.x,y,p.y,1.); }`;
const GRID_FS = `precision mediump float; varying float dep; varying vec2 q; uniform float t;
void main(){ float near=exp(-dot(q,q)*.35); vec3 c=mix(vec3(.1,.35,.9),vec3(1.,.4,.8),clamp(-dep*.9,0.,1.)); float a=.32+near*.6+.3*clamp(-dep,0.,1.); gl_FragColor=vec4((c+near*vec3(.4,.8,1.))*a,a); }`;
const RING_FS = `precision mediump float; varying vec3 w,o,nn; uniform vec3 a; void main(){ float r=length(o.xz); float s=.55+.45*sin(r*46.); gl_FragColor=vec4(a*s,.8*s); }`;
const TUNNEL_FS = `precision highp float; varying vec2 v; uniform vec2 off; uniform float t,asp,style,hurt; ${NOISE}
void main(){ vec2 p=vec2(v.x,v.y*asp); float d=3.; vec2 q; for(int i=0;i<6;i++){ q=p-off*(1.-1./d); d=clamp(.86/max(length(q),.012),1.,60.); }
  float a=atan(q.y,q.x), z=d*1.1+t*7.; vec3 c;
  float swirl=a+z*.12, bands=abs(fract(z*.5)-.5)*2., ribs=abs(fract(swirl*1.9098)-.5)*2.;
  float n=fbm(vec3(cos(swirl)*2.,sin(swirl)*2.,z*.45));
  if(style<.5) c=vec3(.02,.0,.08)+vec3(.1,.95,1.)*smoothstep(.86,1.,bands)+vec3(1.,.15,.8)*smoothstep(.9,1.,ribs)+vec3(.25,.0,.5)*n;
  else if(style<1.5) c=mix(vec3(.12,.0,.02),vec3(1.,.42,.05),smoothstep(.35,.6,n))+vec3(1.,.9,.5)*smoothstep(.6,.72,n);
  else if(style<2.5){ float s=hash(floor(vec3(swirl*14.,z*1.5,1.))); c=vec3(.02,.05,.16)+vec3(.2,.45,1.)*n*n*1.6+vec3(1.)*step(.94,s); }
  else c=.5+.5*cos(6.283*(n*.8+z*.05+vec3(0.,.33,.67)));
  c*=clamp(1.5-d*.028,0.,1.); c=mix(c,vec3(1.),smoothstep(22.,60.,d)); c=mix(c,vec3(1.,.1,.1),hurt*.5);
  gl_FragColor=vec4(c,1.); }`;

// ---- a little matrix arithmetic (column by column) ----
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const place = (x, y, z, sx, sy = sx, sz = sx, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry); return new Float32Array([c * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, c * sz, 0, x, y, z, 1]); };

const X = (x) => (x - SOLAR.W / 2) / 100, Z = (y) => (y - SOLAR.H / 2) / 100;
const col = (hex) => rgb(hex).map((v) => v / 255);
const FOV = Math.tan(34 * Math.PI / 180);

export class Deep {
  constructor() { this.cam = null; this.el = document.createElement('canvas'); try { this.gl = this.el.getContext('webgl', { alpha: false, antialias: true }); if (this.gl) this.build(); } catch (e) { console.warn('no 3D', e); this.gl = null; } }

  build() {
    const gl = this.gl;
    const prog = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
      return { p, u, at: (n) => gl.getAttribLocation(p, n) };
    };
    const mesh = (verts, idx, size) => { const b = gl.createBuffer(), i = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); return { b, i, n: idx.length, size }; };
    this.sky = prog(FULL_VS, SKY_FS); this.tube = prog(FULL_VS, TUNNEL_FS); this.body = prog(BALL_VS, BALL_FS); this.grid = prog(GRID_VS, GRID_FS); this.ringP = prog(BALL_VS, RING_FS);
    this.quad = mesh([-1, -1, 1, -1, -1, 1, 1, 1], [0, 1, 2, 2, 1, 3], 2);
    // a ball
    let v = [], ix = []; const A = 36, B = 24;
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const th = j / B * Math.PI, ph = i / A * TAU, p = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; v.push(...p, ...p); if (j < B && i < A) { const k = j * (A + 1) + i; ix.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); } }
    this.ball = mesh(v, ix, 6);
    // Saturn's ring
    v = []; ix = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU; for (const r of [1.35, 2.2]) v.push(Math.cos(a) * r, 0, Math.sin(a) * r, 0, 1, 0); if (i < 60) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    this.ring = mesh(v, ix, 6);
    // a flipper, lying along +x from its pivot
    const len = 1.48, r0 = 0.2, r1 = 0.13, H = 0.34, edge = []; for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + i / 10 * Math.PI; edge.push([Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a), Math.sin(a)]); } for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI; edge.push([len + Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a), Math.sin(a)]); }
    v = [len / 2, H, 0, 0, 1, 0]; ix = []; const N = edge.length; edge.forEach(([x, z]) => v.push(x, H, z, 0, 1, 0)); edge.forEach(([x, z, nx, nz]) => v.push(x, H, z, nx, 0.1, nz, x, -0.1, z, nx, 0.1, nz));
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; ix.push(0, 1 + i, 1 + j); const a = 1 + N + i * 2, b = 1 + N + j * 2; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    this.flip = mesh(v, ix, 6);
    // the fabric of space
    v = []; const x0 = X(0), x1 = X(SOLAR.W), z0 = Z(0), z1 = Z(SOLAR.H), step = 0.2;
    for (let x = x0; x <= x1 + 0.01; x += 0.5) for (let z = z0; z < z1 - 0.01; z += step) v.push(x, z, x, z + step);
    for (let z = z0; z <= z1 + 0.01; z += 0.5) for (let x = x0; x < x1 - 0.01; x += step) v.push(x, z, x + step, z);
    this.lines = { b: gl.createBuffer(), n: v.length / 2 }; gl.bindBuffer(gl.ARRAY_BUFFER, this.lines.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    this.rocks = []; for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, q = Math.floor(i / 2) / 22; this.rocks.push([s * (x1 + 0.25 + (i * 7 % 5) * 0.09), 0.1 + (i * 3 % 4) * 0.12, z0 + 1.6 + q * 13, 0.16 + (i * 5 % 7) * 0.035, i]); }
  }

  use(p) { this.gl.useProgram(p.p); return p.u; }
  bind(p, m, attrs) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i ?? null); let at = 0; for (const [n, k] of attrs) { const l = p.at(n); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, m.size * 4, at * 4); } at += k; } }
  begin(w, h) { const { gl, el } = this, W = Math.round(Math.min(w, 860)), H = Math.round(W * h / w); if (el.width !== W || el.height !== H) { el.width = W; el.height = H; } gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); }
  get ok() { return this.gl && !this.gl.isContextLost(); }

  /** How far the sun and planets have dented the table at (x, y). */
  dent(h, x, y) { let d = 0; for (const [wx, wz, m] of this.wells(h)) d -= m / ((X(x) - wx) ** 2 + (Z(y) - wz) ** 2 + 0.55); return d; }
  wells(h) { return [[X(SOLAR.sun.x), Z(SOLAR.sun.y), 0.75], ...h.planets.map((p) => [X(p.x), Z(p.y), p.r / 260])]; }

  aim(h, dt, asp) {
    const { b } = h, bx = X(b.x), bz = Z(b.y), low = Math.max(0, Math.min(1, (bz - 1) / 4)), want = { x: bx * (0.66 - 0.5 * low), // near the flippers, keep both in the picture
      z: Math.max(-6.6, Math.min(4.3, bz)) + 5.9 };
    if (!this.cam || h.t < 3) this.cam = { x: 0, z: 26, y: 15 };
    const k = Math.min(1, dt * 4.2), cam = this.cam; cam.x += (want.x - cam.x) * k; cam.z += (want.z - cam.z) * k; cam.y += (6.6 - cam.y) * k * 0.6;
    const eye = [cam.x, cam.y, cam.z], f = norm([cam.x * 0.12, -cam.y - 0.2, -6.5]), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    const view = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]);
    const n = 0.1, fa = 80, P = new Float32Array([1 / (FOV * asp), 0, 0, 0, 0, 1 / FOV, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]);
    this.vp = mul(P, view); this.eye = eye; this.axes = [r.map((v) => v * FOV * asp), u.map((v) => v * FOV), f];
  }
  /** Where a point of the solar table lands on the 640 x 1000 screen: { x, y, k: pixels to the unit }. */
  project(x, y, up = 0) {
    const m = this.vp, p = [X(x), up, Z(y)], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    if (w < 0.1) return null;
    return { x: 320 + (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * 320, y: 500 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * 500, k: 500 / FOV / w / 100 };
  }

  space(c, h, t, dt, W, H) {
    this.aim(h, dt, W / H);
    const { b, planets } = h, spot = SOLAR.sun;
    if (this.ok) {
      const { gl } = this; this.begin(W, H);
      let u = this.use(this.sky); this.bind(this.sky, this.quad, [['p', 2]]); gl.uniform3fv(u.fx, this.axes[0]); gl.uniform3fv(u.fy, this.axes[1]); gl.uniform3fv(u.fz, this.axes[2]); gl.uniform1f(u.t, t); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      u = this.use(this.grid); gl.bindBuffer(gl.ARRAY_BUFFER, this.lines.b); const l = this.grid.at('p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform3fv(u.wells, new Float32Array(this.wells(h).flat())); gl.uniform2f(u.ball, X(b.x), Z(b.y)); if (u.t) gl.uniform1f(u.t, t); gl.drawArrays(gl.LINES, 0, this.lines.n);
      gl.depthMask(true); gl.disable(gl.BLEND);
      u = this.use(this.body); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform3fv(u.eye, this.eye); gl.uniform3f(u.sun, X(spot.x), 0.9, Z(spot.y)); gl.uniform1f(u.t, t);
      const draw = (m, kind, a, a2, glow, mat) => { gl.uniform1f(u.kind, kind); gl.uniform3fv(u.a, a); gl.uniform3fv(u.b, a2); gl.uniform1f(u.glow, glow); gl.uniformMatrix4fv(u.m, false, mat); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); };
      this.bind(this.body, this.ball, [['p', 3], ['n', 3]]);
      const pulse = Math.max(0, 1 - (h.t - h.sunAt) / 14);
      draw(this.ball, 3, [1, 0.6, 0.1], [1, 1, 0.6], 0, place(X(spot.x), 0.2, Z(spot.y), spot.r / 100 * (1 + pulse * 0.15), undefined, undefined, t * 0.2));
      for (const p of planets) draw(this.ball, p.k, col(p.c), col(p.c2), p.hit ? 0.9 : 0, place(X(p.x), 0.12, Z(p.y), p.r / 100 * (1 + Math.max(0, 1 - (h.t - p.at) / 12) * 0.25), undefined, undefined, t * (0.6 + p.i * 0.07)));
      for (const [x, y, z, r, i] of this.rocks) draw(this.ball, 0, [0.62, 0.52, 0.45], [0.25, 0.2, 0.18], 0, place(x, y + Math.sin(t + i) * 0.05, z, r * 1.3, r * 0.85, r, t * 0.4 + i));
      if (!h.lost) draw(this.ball, 4, [1, 1, 1], [1, 1, 1], 0, place(X(b.x), this.dent(h, b.x, b.y) * 0.5 + SOLAR.R / 100, Z(b.y), SOLAR.R / 100));
      this.bind(this.body, this.flip, [['p', 3], ['n', 3]]);
      for (const [f, cc] of [[h.L, '#ffd23c'], [h.R, '#3ce6ff']]) draw(this.flip, 5, col(cc), col(cc), f.on ? 0.5 : 0.1, place(X(f.px), 0.02, Z(f.py), 1, 1, 1, -f.a));
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); u = this.use(this.ringP); this.bind(this.ringP, this.ring, [['p', 3], ['n', 3]]); gl.uniformMatrix4fv(u.vp, false, this.vp); gl.uniform3f(u.a, 1, 0.88, 0.6);
      for (const p of planets) if (p.ring) { const m = place(X(p.x), 0.12, Z(p.y), p.r / 100); m[1] = 0.18 * p.r / 100; gl.uniformMatrix4fv(u.m, false, m); gl.drawElements(gl.TRIANGLES, this.ring.n, gl.UNSIGNED_SHORT, 0); }
      c.drawImage(this.el, 0, 0, 640, 1000);
    } else {
      c.fillStyle = '#04020e'; c.fillRect(0, 0, 640, 1000);
      const dot3 = (x, y, r, a) => { const p = this.project(x, y); if (!p) return; const R = r * p.k, g = c.createRadialGradient(p.x - R * 0.3, p.y - R * 0.4, 0, p.x, p.y, R); g.addColorStop(0, '#fff'); g.addColorStop(0.4, a); g.addColorStop(1, tint(a, -0.7)); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, R, 0, TAU); c.fill(); };
      c.strokeStyle = 'rgba(80,120,255,0.35)'; c.lineWidth = 1; for (let y = 0; y <= SOLAR.H; y += 100) { const p = this.project(0, y), q = this.project(SOLAR.W, y); if (p && q) { c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); } }
      dot3(spot.x, spot.y, spot.r, '#ff9a1c'); for (const p of planets) dot3(p.x, p.y, p.r, p.c); if (!h.lost) dot3(b.x, b.y, SOLAR.R, '#c8d8f0');
      for (const f of [h.L, h.R]) { const p = this.project(f.px, f.py), q = this.project(f.tip.x, f.tip.y); if (p && q) { c.strokeStyle = f.side > 0 ? '#ffd23c' : '#3ce6ff'; c.lineCap = 'round'; c.lineWidth = 34 * p.k; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); } }
    }
    c.globalCompositeOperation = 'lighter'; const s = this.project(spot.x, spot.y, 0.2); if (s) { shine(c, '#ff9a3c', s.x, s.y, 210 * s.k, 0.65); shine(c, '#fff3a0', s.x, s.y, 120 * s.k, 0.6); }
    const bp = !h.lost && this.project(b.x, b.y, 0.15); if (bp) { const v = Math.hypot(b.vx, b.vy) / 1900; for (let i = 1; i < 9; i++) { const q = this.project(b.x - b.vx * i * 0.012, b.y - b.vy * i * 0.012, 0.15); if (q) shine(c, '#5ce1ff', q.x, q.y, 30 * q.k * (1 - i / 10), v * (0.7 - i * 0.07)); } }
    c.globalCompositeOperation = 'source-over';
  }

  /** Point at angle a, depth z (1 far, 0.1 at the ball) down the tunnel, on the 640 x 1000 screen. */
  down(o, a, z) { const d = 1 + (z - 0.1) * 13, r = 0.72 / d, k = 1 - 1 / d; return { x: 320 + (o.x * k + Math.cos(a) * r) * 320, y: 500 - (o.y * k - Math.sin(a) * r) * 320, s: 1 / d }; }
  bend(t) { return { x: Math.sin(t * 0.7) * 0.34, y: Math.cos(t * 0.53) * 0.4 }; }

  tunnel(c, r, t, W, H) {
    const o = this.bend(t);
    if (this.ok) {
      const { gl } = this; this.begin(W * 0.7, H * 0.7); const u = this.use(this.tube); this.bind(this.tube, this.quad, [['p', 2]]);
      gl.uniform2f(u.off, o.x, o.y); gl.uniform1f(u.t, t); gl.uniform1f(u.asp, H / W); gl.uniform1f(u.style, r.style); gl.uniform1f(u.hurt, Math.max(0, 1 - (r.t - r.hurt) / 25)); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
      c.drawImage(this.el, 0, 0, 640, 1000);
    } else { c.fillStyle = '#04020e'; c.fillRect(0, 0, 640, 1000); for (let i = 18; i > 0; i--) { const z = ((i - t * 6 % 1) / 18), p = this.down(o, 0, z), q = this.down(o, Math.PI, z); c.strokeStyle = rainbow(i / 18 + t * 0.2); c.lineWidth = 9 * p.s + 1; c.beginPath(); c.arc((p.x + q.x) / 2, (p.y + q.y) / 2, Math.abs(p.x - q.x) / 2, 0, TAU); c.stroke(); } }
    return o;
  }
}
