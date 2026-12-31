// What makes a door shut tight (EXPERIMENTAL). tools/solvers/masonry/doorarch/README.md
// churchShut() -> one carving for bay.js, as churchArches(). The leaves are planks with open joints, hung clear of the stone all round. A church door is made of two layers of boards, the joints of one covered by the other, and shuts into a groove (rebate) in the stone.
// So each leaf gets one flat inner board inside its planks' thickness, 5 cm wider than the leaf on every side: that much stands in the stone, unseen. In a leaf's own metres: x from the hinge, y inward from the outer face (planks 0 to .045), z up
const churchShut = async () => {
  const LAP = .05, Y = [.02, .03], LEAVES = [['middle', 2.612, 5.69, [[-1, 1, 1, 2.945, -38.5, 0, 0], [1, 1, 1, -2.945, -38.5, 0, 0]]], ['side', 2.311, 5.49, [[-1, 1, 1, 16.09, -38.5, 0, 0], [1, 1, 1, 10.8, -38.5, 0, 0], [-1.089, 1, 1, -11.175, -38.5, 0, 0], [1.089, 1, 1, -16.935, -38.5, 0, 0]]],
    ['arm', 1.959, 5.89, [[-1, 1, 1, 22.92, 29.445, 0, 90], [1, 1, 1, 22.92, 24.855, 0, 90], [1, 1, 1, -22.92, 29.445, 0, -90], [-1, 1, 1, -22.92, 24.855, 0, -90]]]];      // the leaves' own places, as their planks have them
  const blobs = []; let size = 0; const keep = v => { const at = size; blobs.push([at, new Uint8Array(v.buffer)]); size += v.byteLength + 3 & ~3; return at; };
  const parts = LEAVES.map(([name, wide, high, where]) => { const lo = [-LAP, Y[0], -LAP], hi = [wide + LAP, Y[1], high + LAP], mid = lo.map((v, k) => (v + hi[k]) / 2), unit = (high / 2 + LAP) / 32000, C = new Int16Array(24), D = new Int8Array(32), T = new Uint16Array([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
    for (const [j, y] of Y.entries()) [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([a, b], i) => { const n = j * 4 + i; C.set([a ? hi[0] : lo[0], y, b ? hi[2] : lo[2]].map((v, k) => Math.round((v - mid[k]) / unit)), n * 3); D.set([0, j ? 127 : -127, 0, 60], n * 4); });
    return { name: `door board ${name}`, matter: 'oak', unit, middle: mid, corners: 8, triangles: 4, at: keep(C), tri_at: keep(T), open_at: keep(D), where }; });
  const all = new Uint8Array(size); for (const [at, b] of blobs) all.set(b, at);
  return { arm: 'cross', mirror: [0, 27.15, 5.6], bin: all.buffer, parts, quick: parts.map((_, i) => ({ of: [i], as: i })), colours: {}, rough: {}, film: {} };
};
if (typeof module === 'object') module.exports = churchShut;
