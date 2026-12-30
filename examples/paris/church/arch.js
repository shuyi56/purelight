// The carved arch round a side door, seen from inside the church (EXPERIMENTAL). tools/solvers/masonry/doorarch/README.md
// churchArches() -> one carving for bay.js, as churchBowl() (metal/bowl): no file is fetched
// Lengths in m. u: along the wall from the door's middle; y: out through the wall from its inner face; d: out from the opening's edge; e = -y: into the room
const churchArches = async () => {
  const A = churchArches, m = { P: [], N: [], O: [], F: [] }, W = A.half, S = A.spring, Q = (A.apex - S) ** 2, c = (Q - W * W) / (2 * W), R = W + c;      // the opening's own two circles
  const put = (p, n, o) => { m.P.push(...p); const l = Math.hypot(...n) || 1; m.N.push(...n.map(v => v / l)); m.O.push(Math.round(127 * o)); return m.P.length / 3 - 1; };
  const quad = (a, b, d, e) => { const v = i => m.P.slice(i * 3, i * 3 + 3), [p, q, r, t] = [a, b, d, e].map(v), x = r.map((w, k) => w - p[k]), y = t.map((w, k) => w - q[k]), g = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], n = m.N.slice(a * 3, a * 3 + 3); if (g[0] * n[0] + g[1] * n[1] + g[2] * n[2] >= 0) m.F.push(a, b, d, a, d, e); else m.F.push(a, d, b, a, e, d); };
  // a cut: runs of [d, e, normal d, normal e, openness]; a new run is a sharp edge
  const arc = (x, y, r, a, b, n, o, s = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180, k = Math.cos(t), l = Math.sin(t); return [x + r * k, y + r * l, s * k, s * l, typeof o === 'function' ? o(i / n) : o]; });
  const line = (a, b, o, q = o) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y), n = [-y / l, x / l]; return [[...a, ...n, o], [...b, ...n, q]]; };
  const edge = [line([-.004, -.42], [-.004, .01], .3, .75), arc(.075, .01, .079, 180, 12, 12, .9), line([.152, .026], [.152, 0], .6)];
  const outer = [line([.152, 0], [.152, .03], .5), arc(.1835, .03, .0315, 180, 360, 8, t => .85 - .5 * Math.sin(Math.PI * t), -1), arc(.3, .045, .085, 180, 0, 14, t => .7 + .3 * Math.sin(Math.PI * t)), arc(.4075, .045, .0225, 180, 360, 6, t => .8 - .4 * Math.sin(Math.PI * t), -1), line([.43, .045], [.43, .115], .8), line([.43, .115], [.462, .115], 1), line([.462, .115], [.52, 0], .95)];
  // a way: points on the opening's edge with the way out from it
  const bow = []; { const n = 26, top = Math.acos(c / R); for (let i = 0; i <= n; i++) { const t = top * i / n; bow.push([-c + R * Math.cos(t), S + R * Math.sin(t), Math.cos(t), Math.sin(t), i / n]); } }
  const jamb = Array.from({ length: 13 }, (_, i) => [W, .2 + (S - .2) * i / 12, 1, 0]);
  // (over the arch each line of a cut runs on till it meets its twin over the door)
  const sweep = (way, cut) => { for (const s of [1, -1]) for (const run of cut) { const rows = way.map(([x, z, a, b, k]) => run.map(([d, e, nd, ne, o]) => { if (k !== undefined) { const t = k * Math.acos(c / (R + d)); a = Math.cos(t); b = Math.sin(t); x = -c + R * a; z = S + R * b; } return put([s * (x + a * d), -e, z + b * d], [s * a * nd, -ne, b * nd], o); })); for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < run.length; i++) quad(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]); } };
  sweep([...jamb, ...bow.slice(1)], edge); sweep(bow, outer);
  // a shaft under the great roll, on a turned base; its leaf capital is the church's own (page.py)
  const turned = (x, y, cut) => { const n = 24; for (const run of cut) { const rows = run.map(([r, z, a, b, o]) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 * Math.PI; return put([x + r * Math.cos(t), y + r * Math.sin(t), z], [a * Math.cos(t), a * Math.sin(t), b], o); })); for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) quad(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]); } };
  const box = (x0, x1, y0, y1, z0, z1, b, o) => { for (const [k, at] of [[0, x0], [0, x1], [1, y0]]) { const s = at === x1 ? 1 : -1, v = (p, q) => k ? [p, y0, q] : [at, p, q], [l, h] = k ? [x0, x1] : [y0, y1], n = k ? [0, -1, 0] : [s, 0, 0], g = [[l, z0], [h, z0], [h, z1 - b], [l, z1 - b]].map(([p, q], i) => put(v(p, q), n, i < 2 ? o * .6 : o)); quad(...g); }
    const i = [[x0, y0, z1 - b], [x1, y0, z1 - b], [x1 - b, y0 + b, z1], [x0 + b, y0 + b, z1]].map(p => put(p, [0, -1, 1], o)); quad(...i); for (const [p, q, s] of [[x0, x0 + b, -1], [x1, x1 - b, 1]]) quad(...[[p, y0, z1 - b], [q, y0 + b, z1], [q, y1, z1], [p, y1, z1 - b]].map(w => put(w, [s, 0, 1], o))); quad(...[[x0 + b, y0 + b, z1], [x1 - b, y0 + b, z1], [x1 - b, y1, z1], [x0 + b, y1, z1]].map(w => put(w, [0, 0, 1], o * .9))); };
  for (const s of [1, -1]) { const x = s * (W + .3), y = -.045, r = .08;
    turned(x, y, [arc(0, .26, .125, -90, 0, 6, .7).map(([a, z, p, q, o]) => [.02 + a * .9, .22 + (z - .135) * .32, p, q, o]), arc(.1125 + .0, .283, .022, -60, 90, 6, .85), arc(.118, .327, .024, 270, 90, 6, .5, -1), arc(.094, .362, .014, -90, 90, 6, .9)]);
    turned(x, y, [Array.from({ length: 10 }, (_, i) => [r, .372 + (5.972 - .372) * i / 9, 1, 0, .85])]);
    const a = W + .006, b = W + .47; box(Math.min(s * a, s * b), Math.max(s * a, s * b), -.2, 0, 0, .22, .02, .8); }
  // the stone over the leaves
  for (const [z, n] of [[5.893, -1], [5.912, 1]]) quad(...[[-W, -.04, z], [W, -.04, z], [W, .42, z], [-W, .42, z]].map((p, i) => put(p, [0, 0, n], i < 2 ? .7 : .3))); quad(...[[-W, -.04, 5.893], [W, -.04, 5.893], [W, -.04, 5.912], [-W, -.04, 5.912]].map(p => put(p, [0, -1, 0], .9)));
  const lo = [9, 9, 9], hi = [-9, -9, -9]; m.P.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); const mid = lo.map((v, k) => (v + hi[k]) / 2), unit = Math.max(...lo.map((v, k) => hi[k] - v)) / 2 / 32000, n = m.P.length / 3, C = new Int16Array(n * 3), D = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { C[i * 3 + k] = Math.round((m.P[i * 3 + k] - mid[k]) / unit); D[i * 4 + k] = Math.round(m.N[i * 3 + k] * 127); } D[i * 4 + 3] = m.O[i]; }
  const blobs = [], keep = v => { const b = new Uint8Array(v.buffer), a = blobs.reduce((t, q) => t + (q.length + 3 & ~3), 0); blobs.push(b); return a; }, at = keep(C), tri_at = keep(new Uint16Array(m.F)), open_at = keep(D), all = new Uint8Array(open_at + D.length + 3 & ~3); [at, tri_at, open_at].forEach((a, i) => all.set(blobs[i], a));
  const X = A.wall, Y = A.middle; if (typeof module === 'object') A.net = m;
  return { arm: 'cross', mirror: [0, 27.15, 5.6], bin: all.buffer, parts: [{ name: 'door arch', matter: 'limestone', unit, middle: mid, corners: n, triangles: m.F.length / 3, at, tri_at, open_at, where: [[1, 1, 1, X, Y, 0, -90], [1, 1, 1, -X, Y, 0, 90]] }], quick: [{ of: [0], as: 0 }], colours: {}, rough: {}, film: {} };
};
Object.assign(churchArches, { half: 2.3, spring: 6.4, apex: 9.59, wall: 22.5, middle: 27.15 });      // the opening as cross_model.py cuts it
if (typeof module === 'object') module.exports = churchArches;
