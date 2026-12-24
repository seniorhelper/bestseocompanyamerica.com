/* Turns the flat letter shapes into two relief maps (gold cover, steel plate) with a distance field. Runs off the main thread. */
"use strict";
var BIG = 1e20;
function edt1(f, n, d, v, z) {
  var k = 0, q, s, r; v[0] = 0; z[0] = -BIG; z[1] = BIG;
  for (q = 1; q < n; q++) {
    do { r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
    k++; v[k] = q; z[k] = s; z[k + 1] = BIG;
  }
  for (q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) { k++; } r = v[k]; d[q] = f[r] + (q - r) * (q - r); }
}
function edt(g, w, h) {
  var m = Math.max(w, h), f = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1), x, y;
  for (x = 0; x < w; x++) { for (y = 0; y < h; y++) { f[y] = g[y * w + x]; } edt1(f, h, d, v, z); for (y = 0; y < h; y++) { g[y * w + x] = d[y]; } }
  for (y = 0; y < h; y++) { for (x = 0; x < w; x++) { f[x] = g[y * w + x]; } edt1(f, w, d, v, z); for (x = 0; x < w; x++) { g[y * w + x] = d[x]; } }
}
/* Signed distance in plate heights: positive inside the letters. */
function sdf(a, w, h) {
  var n = w * h, o = new Float64Array(n), i = new Float64Array(n), out = new Float32Array(n), k, c;
  for (k = 0; k < n; k++) {
    c = a[k] / 255;
    o[k] = c === 1 ? 0 : c === 0 ? BIG : Math.pow(Math.max(0, 0.5 - c), 2);
    i[k] = c === 1 ? BIG : c === 0 ? 0 : Math.pow(Math.max(0, c - 0.5), 2);
  }
  edt(o, w, h); edt(i, w, h);
  for (k = 0; k < n; k++) { out[k] = (Math.sqrt(i[k]) - Math.sqrt(o[k])) / h; }
  return out;
}
function blur(a, w, h, t) {
  var b = new Float32Array(a.length), x, y, p;
  while (t--) {
    for (y = 0; y < h; y++) { for (x = 0; x < w; x++) { p = y * w + x; b[p] = (a[p - (x > 0 ? 1 : 0)] + 2 * a[p] + a[p + (x < w - 1 ? 1 : 0)]) / 4; } }
    for (y = 0; y < h; y++) { for (x = 0; x < w; x++) { p = y * w + x; a[p] = (b[p - (y > 0 ? w : 0)] + 2 * b[p] + b[p + (y < h - 1 ? w : 0)]) / 4; } }
  }
  return a;
}
function ss(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
/* Things both layers share: rolled rim and four screws. */
function furniture(x, y, A, scr, R) {
  var r = 0.05, qx = Math.abs(x - A / 2) - (A / 2 - r), qy = Math.abs(y - 0.5) - (0.5 - r);
  var d = -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r);
  var h = 0, hw = 0.021;
  if (d < hw * 2) { var u = (d - hw) / hw; h += 0.019 * Math.sqrt(Math.max(0, 1 - u * u)); }
  h -= 0.004 * (1 - ss(0, 0.004, Math.abs(d - 0.066)));
  var sx = x < A / 2 ? scr : A - scr, sy = y < 0.5 ? scr : 1 - scr, dx = x - sx, dy = y - sy, q = Math.hypot(dx, dy);
  if (q < R * 1.5) {
    h -= 0.006 * (1 - ss(R * 1.02, R * 1.4, q));
    if (q < R) {
      h += 0.006 + 0.42 * (Math.sqrt(R * R * 1.9 - q * q) - R * 0.95);
      var an = (x < A / 2 ? 0.5 : -0.9) + (y < 0.5 ? 0.35 : 1.4), sl = Math.abs(dx * Math.sin(an) - dy * Math.cos(an));
      h -= 0.016 * (1 - ss(R * 0.12, R * 0.2, sl));
    }
  }
  return h;
}
function pack(H, B, w, h) {
  var out = new Uint8Array(w * h * 4), x, y, p, gx, gy, l;
  for (y = 0; y < h; y++) {
    for (x = 0; x < w; x++) {
      p = y * w + x;
      gx = (H[y * w + Math.min(w - 1, x + 1)] - H[y * w + Math.max(0, x - 1)]) * h / 2;
      gy = (H[Math.min(h - 1, y + 1) * w + x] - H[Math.max(0, y - 1) * w + x]) * h / 2;
      l = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      out[p * 4] = Math.round((0.5 - gx * l * 0.5) * 255); out[p * 4 + 1] = Math.round((0.5 - gy * l * 0.5) * 255);
      out[p * 4 + 2] = Math.round(Math.min(1, Math.max(0, 0.5 + H[p] * 5)) * 255); out[p * 4 + 3] = Math.round(Math.min(1, Math.max(0, B[p])) * 255);
    }
  }
  return out;
}
self.onmessage = function (e) {
  var m = e.data, w = m.w, h = m.h, A = w / h, n = w * h, x, y, p, d, f;
  var sg = sdf(m.best, w, h), ss2 = sdf(m.prove, w, h);
  var G = new Float32Array(n), S = new Float32Array(n), Gm = new Float32Array(n), Sm = new Float32Array(n);
  for (y = 0; y < h; y++) {
    for (x = 0; x < w; x++) {
      p = y * w + x; f = furniture((x + 0.5) / h, (y + 0.5) / h, A, m.screw, m.screwR);
      d = sg[p];
      /* chiselled letters: a flat step up, then facets rising to a ridge */
      G[p] = f + (d > 0 ? 0.012 * ss(0, 0.007, d) + 0.78 * Math.min(d, m.cap) : -0.007 * (1 - ss(0.004, 0.016, -d)));
      Gm[p] = ss(-0.002, 0.003, d);
      d = ss2[p];
      /* struck letters: metal pushed down, with a raised burr round the edge */
      S[p] = f - 0.026 * ss(-0.002, 0.013, d) + 0.006 * Math.exp(-Math.pow((d + 0.006) / 0.005, 2));
      Sm[p] = ss(0, 0.009, d);
    }
  }
  blur(G, w, h, 2); blur(S, w, h, 2);
  var a = pack(G, Gm, w, h), b = pack(S, Sm, w, h);
  self.postMessage({ gold: a, steel: b, w: w, h: h }, [a.buffer, b.buffer]);
};
