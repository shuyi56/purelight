// The gilded cross at the end of the choir, after Marc Couturier's "La Croix et la Gloire", 1994 (EXPERIMENTAL). tools/solvers/metal/cross/README.md
// churchCross() -> one carving for bay.js, as churchBowl() (metal/bowl): no file is fetched
const churchCross = async () => {
  const net = () => ({ P: [], N: [], F: [] }), G = net(), W = net(), S = net();
  // a carved beam: each cut is a rectangle with round corners, |X|^p + |Y|^p = 1 worn by hand; `half(t)` gives its half breadths, `at(t)` its middle, along the unit axes L (length), U, V. Ends are rounded off by the same radius
  const beam = (m, len, n, R, half, at, L, U, V, wave) => {
    const ts = []; for (let i = 0; i <= 6; i++) ts.push([(1 - Math.cos(i / 6 * Math.PI / 2)) * R, i / 6 * Math.PI / 2]); const mid = Math.max(2, Math.round(len / .045)); const all = [...ts, ...Array.from({ length: mid - 1 }, (_, i) => [R + (len - 2 * R) * (i + 1) / mid, null]), ...ts.slice().reverse().map(([s, a]) => [len - s, -a - 1e-9])];
    const ring = (h, r) => { const pts = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) { for (let i = 0; i <= 4; i++) { const a = (a0 + i / 4) * Math.PI / 2; pts.push([sx * (h[0] - R) + r * Math.cos(a), sy * (h[1] - R) + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
      const q = pts.at(-1), nx = a0 % 2 ? [-1, -1, 2] : null, ex = [[-1, 1], [-1, -1], [1, -1], [1, 1]][a0], b = (a0 + 1) * Math.PI / 2, e = [ex[0] * (h[0] - R) + r * Math.cos(b), ex[1] * (h[1] - R) + r * Math.sin(b)]; for (let k = 1; k < n; k++) pts.push([q[0] + (e[0] - q[0]) * k / n, q[1] + (e[1] - q[1]) * k / n, q[2], q[3]]); } return pts; };
    const o = m.P.length / 3; let w = 0; const put = (p, q) => { const l = Math.hypot(...q); for (const k of [0, 1, 2]) { m.P.push(p[k]); m.N.push(q[k] / l); } };
    for (const [s, a] of all) { const c = a === null ? 1 : Math.sin(Math.abs(a)), end = a === null ? 0 : -Math.sign(a || 1) * Math.cos(a), pts = ring(half(s / len), Math.max(1e-4, R * c)), M = at(s / len); w = pts.length;
      for (const [x, y, nx, ny] of pts) { const [g, gl, gt] = wave(s, x, y), p = [0, 1, 2].map(k => M[k] + L[k] * s + U[k] * (x + nx * g * c) + V[k] * (y + ny * g * c)), T = [-ny, nx]; put(p, [0, 1, 2].map(k => U[k] * (nx * c - T[0] * gt) + V[k] * (ny * c - T[1] * gt) + L[k] * (end - gl * c))); } }
    for (let j = 0; j + 1 < all.length; j++) for (let i = 0; i < w; i++) { const a = o + j * w + i, b = o + j * w + (i + 1) % w; m.F.push(a, b, a + w, b, b + w, a + w); }
    for (const [j, s] of [[0, -1], [all.length - 1, 1]]) { const c = [0, 1, 2].map(k => { let v = 0; for (let i = 0; i < w; i++) v += m.P[(o + j * w + i) * 3 + k]; return v / w; }), q = m.P.length / 3; put(c, L.map(v => v * s)); for (let i = 0; i < w; i++) { const a = o + j * w + i, b = o + j * w + (i + 1) % w; s < 0 ? m.F.push(q, b, a) : m.F.push(q, a, b); } } };
  // the wood was planed and rubbed by hand under the leaf: slow waves, the same steepness at every length (GUESSED: .022). [height, slope along, slope across]
  const hand = e => (s, x, y) => { let g = 0, l = 0, t = 0; for (const [a, b, f] of [[9, -7, .4], [15, 5, 2.1], [13, -21, 4.4], [29, 17, 1.3]]) { const k = Math.hypot(a, b), u = a * s + b * (x - y) + f + e, c = Math.cos(u) * .022; g += Math.sin(u) * .022 / k; l += c * a / k; t += c * b / k; } return [g, l, t]; };
  const H = 6, SPAN = 1.93, DROP = .74, UP = [.18, .11], ARM = [.165, .108], R = .03, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  beam(G, H, 6, R, t => [UP[0] * (1.06 - .06 * t), UP[1]], () => [0, 0, 0], Z, X, Y, hand(0));                                     // broader at the foot than at the head
  for (const s of [1, -1]) { const from = UP[0] - .04, len = SPAN / 2 - from, a = .02, L = [s * Math.cos(a), 0, Math.sin(a)], V = [-s * Math.sin(a), 0, Math.cos(a)];
    beam(G, len, 6, R, () => [ARM[1], ARM[0]], () => [s * from, 0, H - DROP], L, s > 0 ? Y : [0, -1, 0], V, hand(s * 2)); }          // the arms lean up a hair (HOW MUCH is GUESSED: 1.1 degrees)
  // the Gloire: a lying fish, as long as the cross is broad, floating over it; nearly flat at the tail, fuller at the head
  const fish = t => .012 + .058 * Math.sin(Math.PI * Math.min(1, t) ** .62) ** .8 * (1 - .35 * t) + .02 * t * (1 - t);
  { const n = 28, L = 60, o = 0; for (let j = 0; j <= L; j++) for (let i = 0; i < n; i++) { const t = .5 - .5 * Math.cos(Math.PI * j / L), f = i / n * 2 * Math.PI, e = Math.min(1, Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 16))), r = v => fish(v), b = 1e-3, d = (r(Math.min(1, t + b)) - r(Math.max(0, t - b))) / (2 * b * SPAN), x = (t - .5) * SPAN, q = [-d + (j === 0 ? -9 : j === L ? 9 : 0), Math.cos(f) / 1.5, Math.sin(f)], l = Math.hypot(...q);
      W.P.push(x, 1.5 * r(t) * e * Math.cos(f), H + .46 + r(t) * e * Math.sin(f)); W.N.push(...q.map(v => v / l)); if (j < L) { const a = j * n + i, c = j * n + (i + 1) % n; W.F.push(a, c, a + n, c, c + n, a + n); } } }
  // the stone it stands on, hidden behind the altar
  beam(S, 1.2, 3, .02, () => [.42, .3], () => [0, 0, -1.2], Z, X, Y, () => [0, 0, 0]);
  let seed = 7; const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;      // a slope is kept in steps of 1/127: rounded by chance, or the slow waves would show as stripes
  const parts = [], blobs = [], quick = []; let at = 0; const put = v => { const b = new Uint8Array(v.buffer), a = at; blobs.push([a, b]); at += b.length + 3 & ~3; return a; };
  for (const [name, m, matter] of [['great cross', G, 'gilt'], ['great cross glory', W, 'white gold'], ['great cross foot', S, 'step stone']]) { const lo = [9, 9, 9], hi = [-9, -9, -9]; m.P.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); const mid = lo.map((v, k) => (v + hi[k]) / 2), unit = Math.max(...lo.map((v, k) => hi[k] - v)) / 2 / 32000, n = m.P.length / 3, C = new Int16Array(n * 3), D = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { C[i * 3 + k] = Math.round((m.P[i * 3 + k] - mid[k]) / unit); D[i * 4 + k] = Math.max(-127, Math.min(127, Math.floor(m.N[i * 3 + k] * 127 + (m === G ? chance() : .5)))); } D[i * 4 + 3] = m === S ? 90 : 127; }
    parts.push({ name, matter, unit, middle: mid, corners: n, triangles: m.F.length / 3, at: put(C), tri_at: put(new Uint16Array(m.F)), open_at: put(D), where: [[1, 1, 1, 0, churchCross.y, churchCross.z, 0]] }); }
  const all = new Uint8Array(at); for (const [a, b] of blobs) all.set(b, a);
  return { arm: 'east', mirror: [0, 59.3, 3.6], bin: all.buffer, parts, quick: parts.map((_, i) => ({ of: [i], as: i })), colours: { gilt: [1.0, .7335, .366], 'white gold': [.93, .86, .70], 'step stone': [.74, .655, .54] }, rough: { gilt: -.12, 'white gold': -.14 }, film: {} };
};
churchCross.y = 68.115; churchCross.z = 2.35;      // m: behind the altar, on a hidden stone 1.2 m over the choir's floor
