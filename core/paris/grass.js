'use strict';
// The lawns' grass, plant by plant (tools/solvers/garden/generator/ground). EXPERIMENTAL
// One square of 6 m holds the plants and repeats. Two things are drawn from the same plants, so they agree: a picture of how high the sward stands and which way it leans (read by ground.js, near and far),
// and blades that stand up round the eye, fewer and broader farther off. What lets one lawn differ from the next is not here: it is the kinds, the feet and the shade (sward.py, ground.py).
// INFERRED: a tussock of ryegrass or fescue in a mown lawn is 5 to 16 cm across, some 80 to a square metre, and stands a little higher in its middle than at its rim. The mower cuts at 45 mm; a week adds up to 4 cm, more to some plants than to others.
// The mower's deck cannot reach the last 10 cm by a curb, a wall or a trunk: there the grass is longer. GUESSED: how much longer (up to 13 cm), how far a plant leans.
window.GRASS = (() => {
  const W = 6, N = 1024, MANY = 80; let seed = 77; const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647, bell = () => (chance() + chance() + chance() - 1.5) * 2;
  const plants = []; for (let i = 0; i < W * W * MANY; i++) { const f = chance() * 6.28318, l = .32 * Math.sqrt(chance()); plants.push([chance() * W, chance() * W, .046 * Math.exp(.3 * bell()), .5 + .2 * bell(), l * Math.cos(f), l * Math.sin(f), chance()]); }          // place, half its width, how grown, lean, lot
  return { W,
    // red: how high, green and blue: which way the leaf runs, alpha: the plant's lot
    tufts(gl) {
      // drawn leaf by leaf from straight above, 2 400 strokes to a square metre, each a few leaves that lie together (6 mm, the picture's own dot). A leaf rises from its plant's foot, bows outward and is highest three quarters along
      const H = new Float32Array(N * N), T = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) T.set([20, 128, 128, 128], i * 4); const k = N / W;
      for (let i = 0; i < W * W * 2400; i++) { const p = plants[Math.floor(chance() * plants.length)], f = chance() * 6.28318, d = p[2] * .8 * Math.sqrt(chance()), g = f + .9 * bell(), ux = Math.cos(g) * .55 + p[4] * 1.6, uy = Math.sin(g) * .55 + p[5] * 1.6, L = (.03 + .035 * chance()) * k, n = Math.ceil(L * Math.hypot(ux, uy)) + 1, h = Math.max(.15, Math.min(1, p[3] * (1 - .45 * d / p[2]) + .25 * chance())), l = Math.hypot(ux, uy);
        for (let j = 0; j <= n; j++) { const t = j / n, z = h * (.45 + .55 * Math.sin(Math.min(1, t / .75) * 1.5708)) - (t > .75 ? .3 * (t - .75) : 0), x = Math.floor((p[0] + d * Math.cos(f)) * k + ux * L * t), y = Math.floor((p[1] + d * Math.sin(f)) * k + uy * L * t), at = ((y % N + N) % N) * N + (x % N + N) % N; if (z <= H[at]) continue; H[at] = z; T[at * 4] = z * 255; T[at * 4 + 1] = 128 + 127 * Math.max(-1, Math.min(1, ux)); T[at * 4 + 2] = 128 + 127 * Math.max(-1, Math.min(1, uy)); T[at * 4 + 3] = Math.max(0, Math.min(255, (p[6] + .16 * bell()) * 255)); } }
      const t = gl.createTexture(), a = gl.getExtension('EXT_texture_filter_anisotropic'); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, N, N); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, T); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t;
    },
    blades({ gl, prog, store, vao, FIELD, LIGHT, common }, { along, frame }) {
      // the square is cut in four by four, so what lies behind the eye is not drawn. In each the blades come in a shuffled order: the first few of them stand for all, farther off
      const CUT = 4, S = W / CUT, PER = 11250, REACH = 17, NEAR = 1.4, sets = Array.from({ length: CUT * CUT }, () => []);
      let left = CUT * CUT * PER; while (left) { const p = plants[Math.floor(chance() * plants.length)], a = chance() * 6.28318, far = chance() < .6 ? 2.3 : 1, d = p[2] * far * Math.sqrt(chance()), x = ((p[0] + d * Math.cos(a)) % W + W) % W, y = ((p[1] + d * Math.sin(a)) % W + W) % W, s = sets[Math.floor(y / S) * CUT + Math.floor(x / S)]; if (!s || s.length >= PER * 8) continue;
        s.push(x, y, p[4] + (.55 / far) * d / p[2] * Math.cos(a) + .22 * bell(), p[5] + (.55 / far) * d / p[2] * Math.sin(a) + .22 * bell(), Math.max(.1, Math.min(1.2, p[3] + .18 * bell())), chance(), p[6], s.length / 8 / PER); left--; }
      const shape = []; for (const y of [0, .4, .75]) shape.push(-1, y, 1, y); shape.push(0, 1);
      const p = prog(`precision highp sampler2DArray;${FIELD}in vec2 aB;in vec4 aP,aQ;uniform mat4 uM;uniform vec3 uEye,uSun;uniform vec4 uO,uSf;uniform vec2 uTile;uniform vec3 uTree[8];uniform float uSome;uniform sampler2D uS,uField,uSward;uniform sampler2DArray uSq,uGrit;out vec3 vC;
vec2 turf(vec2 m){vec2 k=textureLod(uSq,vec3((m.x-uSf.x)/(uSf.y-uSf.x),(uSf.w-m.y)/(uSf.w-uSf.z),0.),0.).rg;return vec2((k.g-.5)*1.2+.78*(textureLod(uGrit,vec3(m/5.1,5.),0.).r-.5)*k.r-.03*k.r,k.r);}/* ground.js, frayed() */vec2 world(vec2 m){return uO.xy+.01*vec2(uO.z*m.x+uO.w*m.y,uO.w*m.x-uO.z*m.y);}
void main(){vec2 m=uTile+aP.xy,w=world(m);vec2 edge=turf(m);float ground=hAt(w),g=edge.x,d=distance(vec3(w.x,ground,w.y),uEye)*100.;gl_Position=vec4(2.,2.,2.,1.);if(g<0.||dWx.y>.3)return;
 vec2 k=vec2((m.x-uSf.x)/(uSf.y-uSf.x),(uSf.w-m.y)/(uSf.w-uSf.z));vec3 F=textureLod(uField,k,0.).rgb,s_=textureLod(uSward,k,0.).rgb;float feet=(exp2(F.r*10.)-1.)/64.,cover=(.2+.8*smoothstep(.12,.5,F.g)/(1.+pow(feet/.05,1.5)))*mix(1.,mix(.35,1.,smoothstep(0.,.35,g)),edge.y);if(aQ.z>cover*1.02)return;
 // so many of the blades stand for all at this distance; each grows out of the ground as the eye comes near, and those that stand are broader
 float some=uSome*min(1.,pow(${NEAR.toFixed(1)}/d,1.7))*(1.-smoothstep(${(REACH * .7).toFixed(1)},${REACH}.,d)),up=clamp((some-aQ.w)/(.25*some+.0005),0.,1.);if(up<=0.)return;
 float rim=1.-smoothstep(0.,.12,g);for(int i=0;i<8;i++){float e=distance(m,uTree[i].xy)-uTree[i].z;if(e<0.)return;rim=max(rim,1.-smoothstep(.04,.22,e));}
 float tall=(.046+.046*aQ.x)*(1.+rim*(.25+.85*aQ.y))*mix(.75,1.,cover)*up,wide=mix(.0016,.0030,aQ.y)*(1.-.45*s_.b)*min(4.5,max(1.,pow(d/${NEAR.toFixed(1)},.72)))*sqrt(1.-aB.y*aB.y*.92);
 vec2 lean=aP.zw*(1.+.4*rim);float l=length(lean),y=aB.y;vec3 at=vec3(lean.x*y*y*1.1,y*(1.-.35*min(l,1.)*y),lean.y*y*y*1.1)*tall;
 // the leaf's flat side turns with its lot; a leaf edge on still shows a third of its width, because it is folded along its midrib
 float a=aQ.y*39.;vec2 f=vec2(cos(a),sin(a)),e2=normalize(m-vec2(dot(uEye.xz-uO.xy,uO.zw),dot(uEye.xz-uO.xy,vec2(uO.w,-uO.z)))*100.+1e-4),side=vec2(-e2.y,e2.x);f*=sign(dot(f,side)+1e-5);side=normalize(mix(side,f,.6));
 vec2 q=at.xz+side*aB.x*wide;w=world(m+q);vec3 P=vec3(w.x,ground+at.y*.01,w.y);
 vec2 c2=lean/max(l,.05);vec3 t=normalize(vec3(c2.x*l*2.2*y,1.,c2.y*l*2.2*y)),n=normalize(cross(vec3(side.x,0.,side.y),t));n=normalize(vec3(world(n.xz)-uO.xy,0.).xzy*100.+vec3(0.,n.y,0.));vec3 E=normalize(uEye-P);if(dot(n,E)<0.)n=-n;
 vec2 li=textureLod(uS,uvOf(w),0.).rg;float nl=dot(n,uSun),deep=mix(.16,1.,smoothstep(.1,.85,y));
 // a leaf sends back as much as it lets through; what comes through is yellower (leaf optics, PROSPECT: green light passes, blue does not)
 vec3 own=vec3(.071,.095,.031)*(vec3(1.)+s_.r*vec3(-.12,.02,.25)+s_.g*vec3(.42,.34,.15)+s_.b*vec3(-.18,-.2,.02))*(.78+.44*aQ.y)*mix(vec3(1.),vec3(1.22,1.06,.9),aQ.z*.8),through=own*vec3(1.05,1.15,.45);
 vC=(own*max(nl,0.)+through*max(-nl,0.))*1.5*dSun.rgb*li.r*mix(deep,1.,.25)+own*dSky.rgb*li.g*deep*1.15;{vec3 h=normalize(E+uSun);vC+=dSun.rgb*li.r*.035*pow(max(dot(n,h),0.),24.)*deep;}
 gl_Position=uM*vec4(P,1.);}`, `${LIGHT}in vec3 vC;out vec4 o;void main(){o=vec4(show(vC),1.);}`);
      const flat = store(new Float32Array(shape)), v = sets.map(s => { const b = store(new Float32Array(s)); return vao(p, [['aB', flat, 2, gl.FLOAT, 0, 0], ['aP', b, 4, gl.FLOAT, 32, 0, 1], ['aQ', b, 4, gl.FLOAT, 32, 16, 1]]); }), o = along(0, 0), x1 = along(1, 0), ax = x1.map((q, i) => (q - o[i]) * 100), metres = (x, z) => { const u = (x - o[0]) * 100, w = (z - o[1]) * 100; return [u * ax[0] + w * ax[1], u * ax[1] - w * ax[0]]; };
      let lawns = null;
      const me = { drawn: 0, field: null, stems: null, lawn: null, draw(sun, eye, high, seen, map, quick) { const some = quick ? .35 : 1;       // while the view moves, a third of them
       
        me.drawn = 0; const y = eye[1] - high; if (y > .1 || !me.field || !me.lawn) return; const e = metres(eye[0], eye[2]), list = [];
        const a0 = Math.floor((e[0] - REACH) / S), a1 = Math.floor((e[0] + REACH) / S), b0 = Math.floor((e[1] - REACH) / S), b1 = Math.floor((e[1] + REACH) / S);
        for (let i = a0; i <= a1; i++) for (let j = b0; j <= b1; j++) { const dx = Math.max(i * S - e[0], 0, e[0] - (i + 1) * S), dy = Math.max(j * S - e[1], 0, e[1] - (j + 1) * S), d = Math.hypot(dx, dy, y * 100); if (d > REACH || !me.lawn(i * S, j * S, S)) continue; const c = along((i + .5) * S, (j + .5) * S), r = S * .0072; if (!seen({ x0: c[0] - r, x1: c[0] + r, z0: c[1] - r, z1: c[1] + r })) continue; const n = Math.ceil(PER * some * Math.min(1, (NEAR / Math.max(d, .1)) ** 1.7) * (1 - Math.max(0, Math.min(1, (d / REACH - .7) / .3)) ** 2)); if (n) list.push([i, j, n]); }
        if (!list.length) return; common(p, sun); const u = p.u; gl.uniform3fv(u.uEye, eye); gl.uniform4f(u.uO, ...o, ...ax); gl.uniform4f(u.uSf, ...frame); gl.uniform1f(u.uSome, some);
        const near = (me.stems ? me.stems() : []).map(t => { const m = metres(t.x, t.z); return [...m, .012 * t.h + .05, Math.hypot(m[0] - e[0], m[1] - e[1])]; }).sort((p, q) => p[3] - q[3]).slice(0, 8); const T = new Float32Array(24).fill(1e4); near.forEach((t, i) => T.set(t.slice(0, 3), i * 3)); gl.uniform3fv(u['uTree[0]'], T);
        [['uSq', 9, gl.TEXTURE_2D_ARRAY, map], ['uField', 11, gl.TEXTURE_2D, me.field[0]], ['uSward', 13, gl.TEXTURE_2D, me.field[1]], ['uGrit', 17, gl.TEXTURE_2D_ARRAY, me.field[2]]].forEach(([n, k, kind, t]) => { gl.uniform1i(u[n], k); gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(kind, t); });
        const cull = gl.isEnabled(gl.CULL_FACE); gl.disable(gl.CULL_FACE); for (const [i, j, n] of list) { const f = (k => (k % CUT + CUT) % CUT); gl.uniform2f(u.uTile, Math.floor(i / CUT) * W, Math.floor(j / CUT) * W); gl.bindVertexArray(v[f(j) * CUT + f(i)]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 7, n); me.drawn += n; } gl.bindVertexArray(null); if (cull) gl.enable(gl.CULL_FACE);
      } }; return me;
    } };
})();
