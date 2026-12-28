'use strict';
// The whole of France while the view moves. What is smaller than a dot is drawn with the fewest faces that give the same outline and shade, and what is out of sight is not drawn at all.
// The picture at rest does not come through here.
window.SWIFT = ({ gl, prog, store, vao, tex, FIELD, LIGHT, common, put }, { plants, rivers, W, H, SIZE, GAIN, plant, river, form, corners }) => {
  const TILE = 1.25, tiles = (n, at) => {                                    // instances sorted into tiles of 125 km
    const wide = Math.ceil(W / 100 / TILE), bins = new Map(); for (let i = 0; i < n; i++) { const [x, z] = at(i), k = Math.floor((z + H / 200) / TILE) * wide + Math.floor((x + W / 200) / TILE); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(i); }
    const order = [], list = [...bins].sort((a, b) => a[0] - b[0]).map(([k, l]) => { const from = order.length; for (const i of l) order.push(i); const x = k % wide * TILE - W / 200, z = Math.floor(k / wide) * TILE - H / 200; return { from, n: l.length, x0: x - .04, x1: x + TILE + .04, z0: z - .04, z1: z + TILE + .04 }; }); return { order, list };
  };
  // how many dots a unit is wide in each tile in sight; none for the rest. `run` draws neighbours of one kind of detail together
  const sizes = (list, M, eye, top, px) => list.map(t => {
    const out = [0, 0, 0, 0, 0]; for (let i = 0; i < 8; i++) { const p = [i & 1 ? t.x1 : t.x0, i & 2 ? top : -.05, i & 4 ? t.z1 : t.z0], [x, y, w] = [0, 1, 3].map(k => M[k] * p[0] + M[4 + k] * p[1] + M[8 + k] * p[2] + M[12 + k]); if (x < -w) out[0]++; if (x > w) out[1]++; if (y < -w) out[2]++; if (y > w) out[3]++; if (w < 0) out[4]++; }
    return out.includes(8) ? 0 : px / Math.max(.05, Math.hypot(eye[0] - Math.min(t.x1, Math.max(t.x0, eye[0])), eye[1], eye[2] - Math.min(t.z1, Math.max(t.z0, eye[2]))));
  });
  const run = (list, size, want, draw) => { let from = -1, n = 0; list.forEach((t, i) => { if (size[i] && want(size[i])) { if (from < 0) from = t.from; n = t.from + t.n - from; } else if (from >= 0) { draw(from, n); from = -1; } }); if (from >= 0) draw(from, n); };
  const inst = (v, p, b, list, stride, from, type) => { gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [name, at] of list) { const l = gl.getAttribLocation(p.p, name); gl.vertexAttribPointer(l, 4, type, false, stride, from * stride + at); } };

  // a round tree is an egg: one flat piece facing the eye, cut to the egg's outline, each dot given the slope the egg has there
  const egg = prog(`${FIELD}in vec2 aC;in vec4 aI;uniform mat4 uM;uniform sampler2D uK,uS;uniform float uKind;uniform vec3 uSize,uEye;out vec2 vQ;flat out vec3 vR,vT,vD,vC;flat out vec2 vS;
void main(){vec2 p=(aI.xy/20.-uN*.5)/100.,q=uvOf(p);vec3 c=vec3(p.x,hAt(p)+.56*uSize.y,p.y),S=vec3(uSize.x,.44*uSize.y,uSize.x);vD=normalize((uEye-c)/S);vR=normalize(cross(vec3(0.,1.,1e-4),vD));vT=cross(vD,vR);vQ=aC;
 vec2 k8=uN*2./16.;vC=pow(textureLod(uK,vec2(q.x*k8.x/ceil(k8.x),(clamp(q.y*k8.y,.5,ceil(k8.y)-.5)/ceil(k8.y)+uKind)/4.),0.).rgb,vec3(2.2))*2.3;vS=texture(uS,q).rg;gl_Position=uM*vec4(c+S*(aC.x*vR+aC.y*vT),1.);vec4 f=uM*vec4(c+S*vD*.8,1.);gl_Position.z=f.z/f.w*gl_Position.w;}`,
  `${LIGHT}in vec2 vQ;flat in vec3 vR,vT,vD,vC;flat in vec2 vS;uniform float uGain,uKind;out vec4 o;void main(){float h=dot(vQ,vQ);if(h>1.)discard;vec3 p=vQ.x*vR+vQ.y*vT+sqrt(1.-h)*vD;o=vec4(show(lit(vC*uGain,normalize(p*vec3(1.,uKind<2.?.75:1.,1.)),vS.r,vS.g*mix(.55,1.,.56+.44*p.y))),1.);}`);
  const kinds = plants.map(({ k, a }) => {
    const { order, list } = tiles(a.length / 4, i => [(a[i * 4] / 20 - W / 2) / 100, (a[i * 4 + 1] / 20 - H / 2) / 100]), o = new Int16Array(a.length); order.forEach((i, j) => o.set(a.subarray(i * 4, i * 4 + 4), j * 4));
    const b = store(o), shape = f => ({ m: f.n, v: vao(plant, [['aV', f.b, 3, gl.FLOAT, 24, 0], ['aO', f.b, 3, gl.FLOAT, 24, 12], ['aI', b, 4, gl.SHORT, 8, 0, 1]]) });
    return { k, b, list, egg: k === 0 || k === 3 ? vao(egg, [['aC', corners, 2, gl.FLOAT, 0, 0], ['aI', b, 4, gl.SHORT, 8, 0, 1]]) : null, near: shape(k === 1 ? form.spire : k === 2 ? form.vine : form.field), far: shape(k === 1 ? form.spire : k === 2 ? form.field : form.top) };
  });
  // rivers: the steps of half a kilometre, and the same lines in steps of 3 km
  const steps = gap => {
    const s = [], n = rivers.length / 4, P = i => rivers.subarray(i * 4, i * 4 + 4); let last = 0;
    for (let i = 1; i < n; i++) { if (rivers[i * 4 + 3] > .5) { last = i; continue; } const end = i + 1 === n || rivers[i * 4 + 7] > .5, a = P(last), b = P(i); if (end || Math.hypot(b[0] - a[0], b[1] - a[1]) >= gap) { s.push([...a, b[0], b[1], b[2], 0]); last = i; } }
    const { order, list } = tiles(s.length, i => s[i]), b = store(new Float32Array(order.flatMap(i => s[i]))); return { b, list, v: vao(river, [['aA', b, 4, gl.FLOAT, 32, 0, 1], ['aB', b, 4, gl.FLOAT, 32, 16, 1], ['aC', corners.river, 2, gl.FLOAT, 0, 0]]) };
  }, fine = steps(0), rough = steps(.03);
  // the shade the trees throw on the ground, laid down once for each place of the sun, a dot a kilometre
  const shade = tex(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null), gl.LINEAR), frame = gl.createFramebuffer(), down = new Float32Array([200 / W, 0, 0, 0, 0, 0, 0, 0, 0, 200 / H, 0, 0, 0, 0, 0, 1]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shade, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return {
    shade,
    cast(sun, list) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); common(plant, sun); gl.uniformMatrix4fv(plant.u.uM, false, down); gl.uniform1f(plant.u.uFlat, 1);
      for (const p of list) if (p.s) { gl.uniform1i(plant.u.uKind, p.k); gl.uniform3fv(plant.u.uSize, SIZE[p.k]); gl.bindVertexArray(p.s); gl.drawArraysInstanced(gl.TRIANGLES, 0, p.sm, p.n); } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    plants(sun, M, eye, top, px, tex) {
      for (const p of kinds) {
        const size = sizes(p.list, M, eye, top, px), use = q => { common(q, sun); gl.uniform1i(q.u.uK, 4); put(4, tex.k); gl.uniform3fv(q.u.uSize, SIZE[p.k]); gl.uniform1f(q.u.uGain, GAIN[p.k]); };
        if (p.egg) { use(egg); gl.uniform1f(egg.u.uKind, p.k); gl.uniform3fv(egg.u.uEye, eye); run(p.list, size, () => true, (from, n) => { inst(p.egg, egg, p.b, [['aI', 0]], 8, from, gl.SHORT); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }); continue; }
        use(plant); gl.uniform1i(plant.u.uG, 3); put(3, tex.g); gl.uniform1f(plant.u.uFlat, 0); gl.uniform1i(plant.u.uKind, p.k); const close = s => s * (p.k === 2 ? .005 : .004) > .7;         // a row of vines, or a field's edge, has grown to a dot
        for (const [f, want] of [[p.near, close], [p.far, s => !close(s)]]) run(p.list, size, want, (from, n) => { inst(f.v, plant, p.b, [['aI', 0]], 8, from, gl.SHORT); gl.drawArraysInstanced(gl.TRIANGLES, 0, f.m, n); });
      }
    },
    rivers(M, eye, top, px) { const r = px / Math.max(.05, eye[1]) * .03 < 1.5 ? rough : fine; run(r.list, sizes(r.list, M, eye, top, px), () => true, (from, n) => { inst(r.v, river, r.b, [['aA', 0], ['aB', 16]], 32, from, gl.FLOAT); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }); },
  };
};
