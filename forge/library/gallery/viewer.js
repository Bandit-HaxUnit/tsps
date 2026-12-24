// Draws the library's creatures as the game does: lit once at rest by the client's formula, posed by its frame maths.
const LIGHT = [-30, -50, -30], MAGNITUDE = 65, BRIGHTNESS = 0.8;
const PALETTE = new Float32Array(65536 * 3);
for (let i = 0; i < 65536; i++) {
  const h = (i >> 10) / 64 + 0.0078125, s = ((i >> 7) & 7) / 8 + 0.0625, l = (i & 127) / 128, q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const channel = (t) => { t = (t + 1) % 1; return t * 6 < 1 ? p + (q - p) * 6 * t : t * 2 < 1 ? q : t * 3 < 2 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  PALETTE.set([channel(h + 1 / 3), channel(h), channel(h - 1 / 3)].map((c) => Math.pow(c, BRIGHTNESS)), i * 3);
}
const SIN = Float64Array.from({ length: 256 }, (_, i) => Math.sin(i * Math.PI / 128)), COS = Float64Array.from({ length: 256 }, (_, i) => Math.cos(i * Math.PI / 128));

/** A creature's mesh ready to draw: corner colours, and vertices by label. */
export function prepare(view, ambient, contrast) {
  const { v, f, c, flat, l } = view, n = c.length, votes = new Float64Array(v.length), count = new Int32Array(v.length / 3), faceNormals = [];
  for (let i = 0; i < n; i++) {
    const [a, b, d] = [f[i * 3] * 3, f[i * 3 + 1] * 3, f[i * 3 + 2] * 3], u = [0, 1, 2].map((k) => v[b + k] - v[a + k]), w = [0, 1, 2].map((k) => v[d + k] - v[a + k]);
    let x = u[1] * w[2] - u[2] * w[1], y = u[2] * w[0] - u[0] * w[2], z = u[0] * w[1] - u[1] * w[0]; const m = Math.hypot(x, y, z) || 1;
    x = Math.trunc(x * 256 / m); y = Math.trunc(y * 256 / m); z = Math.trunc(z * 256 / m); faceNormals.push([x, y, z]);
    if (!flat[i]) for (const k of [a, b, d]) { votes[k] += x; votes[k + 1] += y; votes[k + 2] += z; count[k / 3]++; }
  }
  const D = (MAGNITUDE * (850 + contrast * 5)) >> 8, base = 64 + ambient, colours = new Float32Array(n * 9);
  const shade = (paint, light) => (paint & 0xff80) | Math.max(2, Math.min(126, ((paint & 127) * light) >> 7));
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const at = f[i * 3 + k], N = flat[i] ? faceNormals[i] : [votes[at * 3], votes[at * 3 + 1], votes[at * 3 + 2]], dot = N[0] * LIGHT[0] + N[1] * LIGHT[1] + N[2] * LIGHT[2];
    const lit = shade(c[i], base + Math.trunc(dot / (flat[i] ? D + (D >> 1) : D * count[at]))) * 3; colours.set(PALETTE.subarray(lit, lit + 3), (i * 3 + k) * 3);
  }
  const labels = []; if (l) l.forEach((x, i) => (labels[x] ??= []).push(i));
  let low = 0, high = 0, wide = 0; for (let i = 0; i < v.length; i += 3) { low = Math.min(low, v[i + 1]); high = Math.max(high, v[i + 1]); wide = Math.max(wide, Math.hypot(v[i], v[i + 2])); }
  return { rest: Float32Array.from(v), f, colours, labels, height: high - low, wide, corners: new Float32Array(n * 9) };
}
/** Moves the vertices as one frame of an animation says. */
export function pose(mesh, build, frame) {
  const p = Float32Array.from(mesh.rest); if (!frame) return p;
  let ox = 0, oy = 0, oz = 0;
  for (const [slot, x, y, z] of frame) {
    const [type, labels] = build.slots[slot];
    if (type === 0) { ox = x; oy = y; oz = z; continue; }
    for (const label of labels) for (const i of mesh.labels[label] ?? []) {
      const o = i * 3;
      if (type === 1) { p[o] += x; p[o + 1] += y; p[o + 2] += z; }
      else if (type === 3) { p[o] = (p[o] - ox) * x / 128 + ox; p[o + 1] = (p[o + 1] - oy) * y / 128 + oy; p[o + 2] = (p[o + 2] - oz) * z / 128 + oz; }
      else if (type === 2) {
        let a = p[o] - ox, b = p[o + 1] - oy, c = p[o + 2] - oz, t; const X = x & 255, Y = y & 255, Z = z & 255;
        if (Z) { t = b * SIN[Z] + a * COS[Z]; b = b * COS[Z] - a * SIN[Z]; a = t; }
        if (X) { t = b * COS[X] - c * SIN[X]; c = b * SIN[X] + c * COS[X]; b = t; }
        if (Y) { t = c * SIN[Y] + a * COS[Y]; c = c * COS[Y] - a * SIN[Y]; a = t; }
        p[o] = a + ox; p[o + 1] = b + oy; p[o + 2] = c + oz;
      }
    }
  }
  return p;
}
export const frameAt = (animation, cycles) => { const n = animation.frames.length, k = Math.floor(cycles / animation.hold); return animation.frames[animation.loop ? k % n : Math.min(n - 1, k)]; };
export const lengthOf = (animation) => animation.frames.length * animation.hold;

/** One WebGL canvas that draws a creature and copies the picture to any 2D canvas. */
export class Painter {
  constructor() {
    this.canvas = document.createElement("canvas"); const gl = this.gl = this.canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    const make = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const program = gl.createProgram(); gl.attachShader(program, make(gl.VERTEX_SHADER, "attribute vec3 p;attribute vec4 c;uniform mat4 m;varying vec4 v;void main(){gl_Position=m*vec4(p,1.);v=c;}"));
    gl.attachShader(program, make(gl.FRAGMENT_SHADER, "precision mediump float;varying vec4 v;void main(){gl_FragColor=vec4(v.rgb*v.a,v.a);}")); gl.linkProgram(program); gl.useProgram(program);
    this.at = { p: gl.getAttribLocation(program, "p"), c: gl.getAttribLocation(program, "c"), m: gl.getUniformLocation(program, "m") }; this.position = gl.createBuffer(); this.colour = gl.createBuffer();
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CCW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  /** view: { yaw, pitch, reach (units seen up and down), look (height looked at) or at (a point) } */
  matrix({ yaw, pitch, reach, look, at = [0, -look, 0] }, aspect) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), fov = 5, far = reach * fov / 2, n = far - reach * 3 > 1 ? far - reach * 2.2 : 1, z = far + reach * 4;
    // rows: right, up, away
    const R = [cy, 0, sy], U = [-sy * sp, -cp, cy * sp], F = [-sy * cp, sp, cy * cp], t = (A) => -(A[0] * at[0] + A[1] * at[1] + A[2] * at[2]), a = (z + n) / (z - n), b = -2 * z * n / (z - n);
    const row = (A, k, o) => [A[0] * k, A[1] * k, A[2] * k, o * k], X = row(R, fov / aspect, t(R)), Y = row(U, fov, t(U)), W = [F[0], F[1], F[2], t(F) + far], Z = [W[0] * a, W[1] * a, W[2] * a, W[3] * a + b];
    return new Float32Array([X[0], Y[0], Z[0], W[0], X[1], Y[1], Z[1], W[1], X[2], Y[2], Z[2], W[2], X[3], Y[3], Z[3], W[3]]);
  }
  buffer(target, data, at, size) { const { gl } = this; gl.bindBuffer(gl.ARRAY_BUFFER, target); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0); }
  draw(target, mesh, points, view, tiles = 0) {
    const { gl, canvas } = this, w = target.width, h = target.height; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(this.at.m, false, this.matrix(view, w / h));
    if (tiles) {                                              // the floor: one square is one game tile
      const p = [], c = [], from = -(tiles >> 1) * 128 - 64;
      for (let i = 0; i < tiles; i++) for (let k = 0; k < tiles; k++) {
        const x = from + i * 128, z = from + k * 128, tone = (i + k) % 2 ? [0.30, 0.31, 0.24] : [0.27, 0.28, 0.215];
        for (const [u, v] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) { const X = x + u * 128, Z = z + v * 128; p.push(X, 0.5, Z); c.push(...tone, Math.max(0, 1 - Math.hypot(X, Z) / (tiles * 64))); }
      }
      gl.disable(gl.CULL_FACE); gl.depthMask(false); this.buffer(this.position, new Float32Array(p), this.at.p, 3); this.buffer(this.colour, new Float32Array(c), this.at.c, 4); gl.drawArrays(gl.TRIANGLES, 0, p.length / 3); gl.depthMask(true); gl.enable(gl.CULL_FACE);
    }
    const { f, corners } = mesh; for (let i = 0; i < f.length; i++) { const at = f[i] * 3; corners[i * 3] = points[at]; corners[i * 3 + 1] = points[at + 1]; corners[i * 3 + 2] = points[at + 2]; }
    if (!mesh.rgba) { mesh.rgba = new Float32Array(f.length * 4); for (let i = 0; i < f.length; i++) { mesh.rgba.set(mesh.colours.subarray(i * 3, i * 3 + 3), i * 4); mesh.rgba[i * 4 + 3] = 1; } }
    this.buffer(this.position, corners, this.at.p, 3); this.buffer(this.colour, mesh.rgba, this.at.c, 4); gl.drawArrays(gl.TRIANGLES, 0, f.length);
    const pen = target.getContext("2d"); pen.clearRect(0, 0, w, h); pen.drawImage(canvas, 0, 0);
  }
}
