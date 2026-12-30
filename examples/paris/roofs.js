'use strict';
self.BREATH ||= (() => { let t = 0; const c = new MessageChannel(), l = []; c.port1.onmessage = () => { t = performance.now(); l.shift()(); }; const f = () => new Promise(r => { l.push(r); c.port2.postMessage(0); }); f.due = () => performance.now() - t > 8; return f; })();          // a rest every 8 ms while a long list is worked through (unhurried.py)
// The houses' clean roofs, from roofs.bin (roofs.py): slate below the break, zinc above it, dormers, and stone walls down to the ground. One unit is 100 m.
window.ROOFS = async (kit, me, tools) => {
  const { gl, prog, store, vao, FIELD, LIGHT, common } = kit, { w, h } = me, { STONES, RAY, stone, inSight } = tools, faces = window.FACADES(kit, me, tools);
  const file = await fetch('roofs.bin').then(r => { if (!r.ok) throw Error('roofs.bin'); return r.blob(); }), raw = await new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const [roofs, points, corners, walls] = new Uint32Array(raw, 0, 4), q = new Uint16Array(raw, 16), F = 10; let at = 0; const take = n => q.subarray(at, at += n), run = n => { const a = take(n), o = new Uint16Array(n); let s = 0; for (let i = 0; i < n; i++) o[i] = s += a[i]; return o; };
  const head = take(roofs * F), X = run(points), Y = run(points), Z = run(points), T = take(corners), ax = run(walls), ay = run(walls), bx = run(walls), by = run(walls), code = run(walls), lin = v => (v / 255) ** 2.2;
  const ZINC = [.287, .301, .301], SLATE = [.0615, .0625, .0632], DORMER = [1.3, 1.8];           // zinc: the middle of 523 roofs here the tax register calls zinc, in the air photo, not calibrated; slate: L* 30, solved by the Angers slate thread
  const plan = [], P = [], C = [], N = [], steep = [], rest = [], small = [], tiles = [], put = (x, y, z, c, k) => { P.push((x - w / 2) / 100, y / 100, (z - h / 2) / 100); C.push(...c, k); N.push(0, 1, 0); return P.length / 3 - 1; }, face = (i, j, k) => { const [a, b, c] = [i, j, k].map(v => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]), u = b.map((v, m) => v - a[m]), v = c.map((v, m) => v - a[m]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = (Math.hypot(...n) || 1) * (n[1] < 0 ? -1 : 1); return n.map(v => v / l); }, facing = (list, i, j, k) => { const n = face(i, j, k); N[k * 3] = n[0]; N[k * 3 + 1] = n[1]; N[k * 3 + 2] = n[2]; list.push(i, j, k); };         // a face is lit by the normal its last corner carries          // k: 0 zinc, 1 slate, 2 plain colour, 4 glass; walls: less than 0, the height of their top
  let p = 0, t = 0, d = 0, was = -1, dormers = 0, gone = 0;
  for (let r = 0; r < roofs; r++) {
    if (BREATH.due()) await BREATH(); 
    const [n, a, b, form, m, R, G, U, eaves, bears] = head.subarray(r * F, r * F + F), cover = form >> 2, top = [ZINC, SLATE, [lin(R), lin(G), lin(U)]][cover], tile = Math.min(5, Math.floor(Y[p] / 40 / 180)) * 8 + Math.min(7, Math.floor(X[p] / 40 / 170));
    if (tile !== was) { tiles.push({ s: steep.length, r: rest.length, m: small.length, x0: 9, x1: -9, z0: 9, z1: -9 }); was = tile; } const here = tiles[tiles.length - 1], f = P.length / 3, edge = new Map();
    for (let i = p; i < p + n; i++) { const x = X[i] / 40, y = Y[i] / 40, k = put(x, Z[i] / 100, y, top, cover) * 3; here.x0 = Math.min(here.x0, P[k]); here.x1 = Math.max(here.x1, P[k]); here.z0 = Math.min(here.z0, P[k + 2]); here.z1 = Math.max(here.z1, P[k + 2]); }
    for (let i = 0; i < a + b; i++) { const c = T.subarray(t + i * 3, t + i * 3 + 3); const l = (f + c[2]) * 3; facing(i < a ? steep : rest, f + c[0], f + c[1], put(P[l] * 100 + w / 2, P[l + 1] * 100, P[l + 2] * 100 + h / 2, top, cover)); for (let e = 0; e < 3; e++) { const u = c[e], v = c[(e + 1) % 3], k = u < v ? u * 65536 + v : v * 65536 + u; edge.set(k, edge.has(k) ? -1 : c[(e + 2) % 3]); } }
    // a wall that has its face is not built a second time behind it
    const E = eaves / 100, proud = new Set(), on = (u, v) => { for (let i = d; i < d + m; i++) { const x = (bx[i] - ax[i]) / 40, y = (by[i] - ay[i]) / 40, l = Math.hypot(x, y); if ([u, v].every(k => { const a = (X[k] - ax[i]) / 40, b = (Y[k] - ay[i]) / 40, s = (a * x + b * y) / l; return s > -.05 && s < l + .05 && Math.abs(a * y - b * x) / l < .06; })) return i; } return -1; };
    // nor is a party wall that a neighbour's roof hides from end to end
    const hidden = (u, v, c) => { const x = (X[v] - X[u]) / 40, y = (Y[v] - Y[u]) / 40, l = Math.hypot(x, y) || 1, s = ((X[c] - X[u]) * y - (Y[c] - Y[u]) * x) > 0 ? -1 : 1; for (const f of [.05, .5, .95]) for (const o of [.8, 1.6]) { const i = Math.floor(Y[u] / 40 + y * f - x / l * s * o) * w + Math.floor(X[u] / 40 + x * f + y / l * s * o); if (!(me.over[i] > Math.max(Z[u], Z[v]) / 100 + .3)) return false; } return true; };
    for (const [k, c] of edge) if (c >= 0) { const u = p + Math.floor(k / 65536), v = p + k % 65536; plan.push([X[u] / 40, Y[u] / 40, X[v] / 40, Y[v] / 40]); const hu = Z[u] / 100, hv = Z[v] / 100, face_ = on(u, v); if (face_ >= 0) { if (Math.max(Math.abs(hu - E), Math.abs(hv - E)) < .03) continue; proud.add(face_); } if (face_ < 0 && hidden(u, v, p + c)) { gone++; continue; } const g = -Math.max(hu, hv) / 100, i = put(X[u] / 40, 0, Y[u] / 40, stone, g); put(X[v] / 40, 0, Y[v] / 40, stone, g); put(X[u] / 40, hu, Y[u] / 40, stone, g); put(X[v] / 40, hv, Y[v] / 40, stone, g); facing(rest, i, i + 1, i + 2); facing(rest, i + 2, i + 1, i + 3); }
    const ends = new Map(), starts = new Map(); for (let i = d; i < d + m; i++) { const x = bx[i] - ax[i], y = by[i] - ay[i], l = Math.hypot(x, y); const it = [x / l, y / l, code[i], l, (ax[i] + bx[i]) / 80, (ay[i] + by[i]) / 80]; starts.set(ax[i] * 65536 + ay[i], it); ends.set(bx[i] * 65536 + by[i], it); }
    for (let e = d + m; d < e; d++) {
      const A = [ax[d] / 40, ay[d] / 40], f = faces.wall(tile, A, [bx[d] / 40, by[d] / 40], code[d], E, ends.get(ax[d] * 65536 + ay[d]), starts.get(bx[d] * 65536 + by[d]), proud.has(d) ? .02 : 0); if (!bears) continue;
      for (let c = 0; c < f.m; c++) {         // over each bay of the face a dormer: a stone front with its window, zinc cheeks and top, standing on the steep slope
      const [ox, oy] = f.n, x = A[0] + f.d[0] * f.l * (c + .5) / f.m, y = A[1] + f.d[1] * f.l * (c + .5) / f.m, v = (s, z, i, c, k) => put(x - ox * i - oy * s, E + z, y - oy * i + ox * s, c, k), [W, H] = DORMER, lo = .2, hi = lo + H, quad = (...c) => { facing(small, c[0], c[1], c[2]); facing(small, c[2], c[1], c[3]); }; dormers++;
      const s = W / 2; quad(v(-s, lo, .1, stone, 2), v(s, lo, .1, stone, 2), v(-s, hi, .1, stone, 2), v(s, hi, .1, stone, 2)); quad(v(-s + .2, lo + .15, .07, stone, 4), v(s - .2, lo + .15, .07, stone, 4), v(-s + .2, hi - .2, .07, stone, 4), v(s - .2, hi - .2, .07, stone, 4));
      quad(v(-s, lo, .1, ZINC, 2), v(-s, lo, .75, ZINC, 2), v(-s, hi, .1, ZINC, 2), v(-s, hi, .75, ZINC, 2)); quad(v(s, lo, .1, ZINC, 2), v(s, lo, .75, ZINC, 2), v(s, hi, .1, ZINC, 2), v(s, hi, .75, ZINC, 2)); quad(v(-s - .1, hi, 0, ZINC, 2), v(s + .1, hi, 0, ZINC, 2), v(-s - .1, hi + .12, .85, ZINC, 2), v(s + .1, hi + .12, .85, ZINC, 2));
    } }
    p += n; t += (a + b) * 3; here.sn = steep.length - here.s; here.rn = rest.length - here.r; here.mn = small.length - here.m;
  }
  await BREATH(); const pr = prog(`in vec3 aP;in vec3 aN;in vec4 aC;uniform mat4 uM;out vec3 vW;flat out vec4 vC;flat out vec3 vN;void main(){vW=aP;vN=aN;vC=aC;gl_Position=uM*vec4(aP,1.);}`,
    `${FIELD}${LIGHT}${STONES}in vec3 vW;flat in vec4 vC;flat in vec3 vN;uniform sampler2D uS,uAll;uniform vec3 uEye;uniform vec4 uSlate;uniform bool uQuick;out vec4 o;
${RAY}void main(){vec4 C=uSlate.a>0.?uSlate:vC;vec3 n=normalize(vN);if(dot(n,uEye-vW)<0.)n=-n;bool wall=C.a<0.;
 vec2 s=texture(uS,uvOf(vW.xz+n.xz*.015)).rg;s.r=dot(n,uSun)<=0.?0.:sunny(vW+n*.012);
 if(wall){float g=textureLod(uZ,uvOf(vW.xz+n.xz*.02),0.).r*.01;o=vec4(show(lit(C.rgb,n,s.r,mix(s.g,1.,clamp((vW.y-g)/max(-C.a-g,.01),0.,1.))*.75)),1.);return;}
 vec3 a=C.rgb,e,u;float turn=round(atan(n.z,n.x+1e-6)/.0873)*.0873;e=vec3(sin(turn),0.,-cos(turn));u=normalize(cross(n,e));vec2 m=vec2(dot(vW,e),dot(vW,u))*100.;
 if(C.a>3.5){float c=max(dot(normalize(uEye-vW),n),0.);o=vec4(show(mix(plainly(vec3(.03),n,s.r,1.),mix(dG.rgb,dayLook(vec3(0.,.3,0.)),.6),.04+.96*pow(1.-c,5.))),1.);return;}
 if(n.y<.999){if(C.a<.5){float x=m.x/.65;a*=1.-.4*joint(x,.05/.65,fwidth(x));}else if(C.a<1.5)a*=stones(m,vec2(.22,.11),.004);}          // seams run by the nearest 5 degrees, so that the triangles of one slope, rounded to a centimetre, share their lines. Zinc: a batten every .65 m, the sheet's width (Culture ministry's record of the Paris zinc roofers); slate: courses of .11 m
 o=vec4(show(lit(a,n,s.r,1.)),1.);}`);
  const all = [steep, rest, small], from = [0, steep.length, steep.length + rest.length], I = new Uint32Array(steep.length + rest.length + small.length); all.forEach((l, k) => I.set(l, from[k])); const v = vao(pr, [['aP', store(new Float32Array(P)), 3, gl.FLOAT, 0, 0], ['aC', store(new Float32Array(C)), 4, gl.FLOAT, 0, 0], ['aN', store(new Float32Array(N)), 3, gl.FLOAT, 0, 0]], I);
  await BREATH(); const front = faces.make();
  return {
    plan, gone, veil: front.veil, count: roofs, dormers, triangles: I.length / 3,
    draw: (sun, eye, quick, shade, M) => {
      front.draw(sun, eye, quick, shade, M); common(pr, sun); gl.uniform1i(pr.u.uAll, 7); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, shade); gl.uniform1i(pr.u.uQuick, quick); gl.uniform3fv(pr.u.uEye, eye); gl.bindVertexArray(v); const far = t => Math.hypot((t.x0 + t.x1) / 2 - eye[0], (t.z0 + t.z1) / 2 - eye[2]), near = tiles.filter(t => inSight(M, t)).sort((a, b) => far(a) - far(b)), part = (o, a, n, reach = 99) => { for (const t of near) if (t[n] && far(t) < reach) gl.drawElements(gl.TRIANGLES, t[n], gl.UNSIGNED_INT, (from[o] + t[a]) * 4); };
      gl.uniform4f(pr.u.uSlate, ...SLATE, 1); part(0, 's', 'sn'); gl.uniform4f(pr.u.uSlate, 0, 0, 0, 0); part(1, 'r', 'rn'); part(2, 'm', 'mn', quick ? 4 : 99);          // while the view moves, dormers over 400 m away wait: there one is a dot wide
    },
  };
};
