'use strict';
// The square before the cathedral and the gardens round it (square.py): paving, clipped limes, low beds, benches and the fountain. EXPERIMENTAL
// Lengths are metres in the church's own frame, `a` along the nave from the west front and `b` across it to the north; a unit of the page is 100 m.
window.SQUARE = async ({ gl, prog, tex, store, vao, pixels, FIELD, LIGHT, SUNLINE, common }, { along, stone, trees }) => {
  const [Q, px] = await Promise.all([fetch('square.json').then(r => { if (!r.ok) throw Error('square.json'); return r.json(); }), pixels('square.webp')]), [A0, A1, B0, B1] = Q.frame, W = px.w || Math.round((A1 - A0) * 4), H = (px.h || W * 0 + (B1 - B0) * 8) / 2;
  gl.deleteTexture(px.t);
  const map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, map); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, W, H, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.a.buffer, px.a.byteOffset, W * H * 8)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  let seed = 7; const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // what is clipped: a box of leaf, its middle, its way, half its length and width, its underside and its top
  const rows = Q.clipped.map(c => { const l = Math.hypot(c.a[1] - c.a[0], c.b[1] - c.b[0]); return { a: (c.a[0] + c.a[1]) / 2, b: (c.b[0] + c.b[1]) / 2, way: [(c.a[1] - c.a[0]) / l, (c.b[1] - c.b[0]) / l], half: [l / 2, c.half], low: c.under, top: c.top, thick: 1.6, kind: 'lime', card: [.34, .19], per: 7 }; });
  const strip = (p, q, half, top, kind) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { a: (p[0] + q[0]) / 2, b: (p[1] + q[1]) / 2, way: [(q[0] - p[0]) / l, (q[1] - p[1]) / l], half: [l / 2, half], low: 0, top, thick: 4, kind, card: kind === 'flowers' ? [.13, .1] : [.12, .07], per: kind === 'flowers' ? 38 : 45 }; };
  // a low bed runs square to the nave: its outline, cut into oblongs at every corner
  for (const ring of Q.beds) {
    const cuts = [...new Set(ring.map(p => Math.round(p[0] * 2) / 2))].sort((s, t) => s - t), in_ = (x, y) => { let o = false; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if (p[1] > y !== q[1] > y && x < p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])) o = !o; }); return o; }, ys = ring.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
    for (let i = 0; i + 1 < cuts.length; i++) { const x = (cuts[i] + cuts[i + 1]) / 2; if (cuts[i + 1] - cuts[i] < .6) continue; let from = null; for (let y = lo - .05; y <= hi + .15; y += .1) { const on = in_(x, y); if (on && from === null) from = y; if (!on && from !== null) { if (y - from > .6) rows.push({ ...strip([cuts[i], (from + y) / 2], [cuts[i + 1], (from + y) / 2], (y - from) / 2, Q.bed, 'bed') }); from = null; } } }
  }
  // flowers round the oval lawn, 1.5 m deep, a step in from its edge
  { const o = Q.oval, c = [0, 1].map(k => o.reduce((s, p) => s + p[k], 0) / o.length), at = p => p.map((v, k) => c[k] + (v - c[k]) * .9); o.forEach((p, i) => { const q = o[(i + 1) % o.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 1) rows.push(strip(at(p), at(q), .75, .42, 'flowers')); }); }
  const place = (r, s, t) => along(r.a + r.way[0] * s - r.way[1] * t, r.b + r.way[1] * s + r.way[0] * t);
  for (const r of rows) {
    const [L, D] = r.half, h = r.top - r.low, face = [4 * L * D, 2 * L * h, 2 * L * h, 2 * D * h, 2 * D * h, r.low ? 4 * L * D : 0], all = face.reduce((s, v) => s + v, 0), n = Math.round(all * r.per), P = new Float32Array(n * 4); r.mid = along(r.a, r.b); r.area = all;
    const e0 = along(0, 0), e1 = along(r.way[0] * 100, r.way[1] * 100); r.dir = [e1[0] - e0[0], e1[1] - e0[1]];
    for (let i = 0; i < n; i++) {          // over the faces by their share, up to a card's length in
      let k = 0, w = chance() * all; while (k < 5 && w > face[k]) w -= face[k++]; const u = chance() * 2 - 1, v = chance() * 2 - 1, d = r.card[0] * (chance() * 1.3 - .35); let s = u * L, t = v * D, y = r.low + (v * .5 + .5) * h;
      if (k === 0) y = r.top - d; else if (k === 5) y = r.low + d; else if (k < 3) t = (k === 1 ? 1 : -1) * (D - d); else { s = (k === 3 ? 1 : -1) * (L - d); t = u * D; }
      P.set([s, y, t, chance()], i * 4);
    }
    r.n = n; r.buf = store(P);
  }
  const quad = store(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), box = []; for (const [n, u, v] of [[[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]]]) for (const [s, t] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) box.push(...n.map((k, i) => k + u[i] * s + v[i] * t)); const cube = store(new Float32Array(box));

  // The light in clipped leaf is the light in the trees' crowns (trees.js): leaves lie every way, and a leaf is lit by what the leaf before it lets by, exp(-.5 x leaf area on the way). Only the crown is a box
  const LEAF = `uniform vec3 uMid;uniform vec4 uBox;uniform vec2 uDir;uniform vec3 uLeaf;uniform vec4 uBloom;uniform vec3 uSun,uEye;uniform sampler2D uAll;
${SUNLINE}vec3 inB(vec3 v){return vec3(v.x*uDir.x+v.z*uDir.y,v.y,-v.z*uDir.x+v.x*uDir.y);}vec3 outB(vec3 v){return vec3(v.x*uDir.x+v.z*uDir.y,v.y,v.x*uDir.y-v.z*uDir.x);}
float way(vec3 p,vec3 d){vec3 m=vec3(0.,.5*(uBox.z+uBox.w),0.),h=vec3(uBox.x,.5*(uBox.w-uBox.z),uBox.y);d+=1e-5;vec3 t=(sign(d)*h-(p-m))/d;return max(0.,min(t.x,min(t.y,t.z)));}
vec3 leaf(vec3 p,vec3 g,vec3 eye,float bloom){vec3 s=inB(uSun);float D=uLeaf.z*uLeaf.x*.5,T=exp(-D*way(p,s)),S=.3+.7*exp(-D*way(p,vec3(0.,1.,0.)));vec3 day=dSun.rgb*T*sunny(g+vec3(0.,.004,0.)),sky=dSky.rgb*S;
 float c=clamp(dot(uSun,eye),-1.,1.),b=3.14159-acos(c),q=sqrt(1.-c*c);vec3 R=mix(vec3(.063,.092,.041),vec3(.51,.328,.016),uLeaf.y),L=mix(vec3(.033,.062,.011),vec3(.47,.29,.01),uLeaf.y);if(bloom>.5){R=uBloom.rgb;L=uBloom.rgb*.6;}
 return day*2./9.42478*(R*(q-b*cos(b))+L*(q+(3.14159-b)*cos(b)))+sky*.5*(R+L)+dWx.y*.5*S*(dSky.rgb+dSun.rgb*.5)*smoothstep(.45,1.,S);}
`;
  // the box itself, a hand's breadth in, seen between the shoots; far off it stands for them
  const solid = prog(`${FIELD}${LEAF}in vec3 aC;uniform mat4 uM;uniform float uIn;out vec3 vP,vG;void main(){vec3 h=vec3(uBox.x-uIn,.5*(uBox.w-uBox.z)-uIn,uBox.y-uIn);vP=aC*h+vec3(0.,.5*(uBox.z+uBox.w),0.);vec3 g=uMid+outB(vP)*.01;g.y+=hAt(g.xz);vG=g;gl_Position=uM*vec4(g,1.);}`,
    `${FIELD}${LEAF}${LIGHT.replace('uniform vec3 uSun;', '')}uniform float uFar,uCells;in vec3 vP,vG;out vec4 o;float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){vec3 f=fwidth(vP);float w=max(f.x,max(f.y,f.z)),k=mix(1.,.55+.9*h3(floor(vP*uCells)),clamp(1.4-w*uCells,0.,1.));vec3 q=vP;q.y=min(q.y,uBox.w-.02);bool b=uBloom.a>0.&&uCells<4.&&h3(floor(vP*7.)+3.)<uBloom.a;o=vec4(show(leaf(q,vG,normalize(uEye-vG),b?1.:0.)*k*uFar),1.);}`);
  const shoot = prog(`${FIELD}${LEAF}in vec2 aC;in vec4 aS;uniform mat4 uM;uniform vec2 uCard;out vec2 vU;flat out vec3 vL;flat out float vR;flat out vec2 vMany;void main(){float a=aS.w*6.28318*37.,z=fract(aS.w*97.3)*1.6-.8,r=sqrt(1.-z*z);vec3 A=vec3(r*cos(a),z,r*sin(a)),B=normalize(cross(A,vec3(sin(a*3.1),cos(a*1.7),.3)));
 vec3 q=aS.xyz,p=q+A*aC.x*uCard.x+B*aC.y*uCard.y,g=uMid+outB(p)*.01;g.y=uMid.y+p.y*.01+hAt(uMid.xz+outB(q).xz*.01);vMany=distance(uEye,g)*100.<30.&&uCard.x>.2?vec2(7.,4.):vec2(4.,2.);vU=aC;vR=fract(aS.w*511.7);vL=leaf(q,g,normalize(uEye-g),fract(aS.w*313.)<uBloom.a?1.:0.);gl_Position=uM*vec4(g,1.);}`,
    `${LIGHT}in vec2 vU;flat in vec3 vL;flat in float vR;flat in vec2 vMany;uniform float uUp;out vec4 o;void main(){vec3 c=vL;if(vR>=uUp){if(abs(vU.y)>max(.05,.7*fwidth(vU.y)))discard;c=vec3(.13,.1,.08);}else{vec2 q=(fract((vU*.5+.5)*vMany)-.5)/vec2(.36,.4);          // seen from near, a lime's leaves are 8 cm wide
 if(dot(q,q)>1.)discard;}o=vec4(show(c),1.);}`);
  // its shade: how much leaf the sun and the sky come through on their way to the ground
  const shade = prog(`${FIELD}uniform vec3 uSun,uMid;uniform vec4 uBox;uniform vec2 uDir;in vec2 aC;out vec3 vP;void main(){vec3 s=vec3(uSun.x*uDir.x+uSun.z*uDir.y,max(uSun.y,.08),-uSun.z*uDir.x+uSun.x*uDir.y);vec2 d=-s.xz/s.y*uBox.w,h=uBox.xy,lo=min(-h,-h+d),hi=max(h,h+d),q=mix(lo,hi,aC*.5+.5);vP=vec3(q.x,0.,q.y);vec2 g=uMid.xz+vec2(q.x*uDir.x+q.y*uDir.y,q.x*uDir.y-q.y*uDir.x)*.01;gl_Position=vec4(g/uN*200.,0.,1.);}`,
    `uniform vec3 uSun;uniform vec4 uBox;uniform vec2 uDir;uniform float uThick;in vec3 vP;out vec4 o;float chord(vec3 d){d+=1e-5;vec3 a=(vec3(-uBox.x,uBox.z,-uBox.y)-vP)/d,b=(vec3(uBox.x,uBox.w,uBox.y)-vP)/d,l=min(a,b),h=max(a,b);return max(0.,min(h.x,min(h.y,h.z))-max(max(l.x,0.),max(l.y,l.z)));}
void main(){vec3 s=normalize(vec3(uSun.x*uDir.x+uSun.z*uDir.y,max(uSun.y,.08),-uSun.z*uDir.x+uSun.x*uDir.y));o=vec4(exp(-.5*uThick*chord(s)),1.-.6*(1.-exp(-.5*uThick*chord(vec3(0.,1.,0.)))),1.,1.);}`);

  // stone, wood and water: trunks, benches, the fountain without its figures
  const G = [], BARK = [.13, .1, .08], WATER = [.03, .045, .04], tri = (p, q, r, c, wet = 0) => { const w = [p, q, r].map(([a, b, y]) => { const [x, z] = along(a, b); return [x, y / 100, z]; }), e = w[1].map((v, i) => v - w[0][i]), f = w[2].map((v, i) => v - w[0][i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1; for (const v of w) G.push(...v, ...n.map(k => k / l), ...c, wet); };
  const ring = (a, b, r, n, turn, y, sq = null) => Array.from({ length: n }, (_, i) => { const t = turn + i * 2 * Math.PI / n, k = sq && i % 2 ? sq : r; return [a + k * Math.cos(t), b + k * Math.sin(t), y]; });
  const skin = (p, q, c) => p.forEach((_, i) => { const j = (i + 1) % p.length; tri(p[i], p[j], q[i], c); tri(q[i], p[j], q[j], c); }), lid = (p, c, wet) => { for (let i = 1; i + 1 < p.length; i++) tri(p[0], p[i], p[i + 1], c, wet); };
  for (const [a, b, r] of Q.trunks) skin(ring(a, b, r, 7, a, 0), ring(a, b, r * .8, 7, a, 3.4), BARK), skin(ring(a, b, r * .8, 7, a, 3.4), ring(a, b, .04, 7, a, 7), BARK);
  // its limbs, five times two of them, which the leaves hide in summer; how they lie is a guess
  for (const [a, b, r] of Q.trunks) for (let i = 0; i < 10; i++) { const f = i * 2.4 + a, y = 2.9 + i * .36, l = 1.7 - (i % 3) * .3; skin(ring(a, b, r * .38, 4, a, y), ring(a + Math.cos(f) * l, b + Math.sin(f) * l, .02, 4, a, y + 1.1), BARK); }
  const oblong = (a0, b0, a1, b1, y0, y1, c) => { const p = y => [[a0, b0, y], [a1, b0, y], [a1, b1, y], [a0, b1, y]]; skin(p(y0), p(y1), c); lid(p(y1), c); };
  const granite = Q.colour.pale; for (const [a0, b0, a1, b1] of Q.benches) oblong(a0, b0, a1, b1, 0, .45, granite);
  { const { at: [a, b], r: R } = Q.fountain, S = stone, t = Math.PI / 6, hex = (r, y) => ring(a, b, r, 6, t, y), three = (r, k, y) => ring(a, b, r, 6, t, y, r * k);
    const wall = (r, thick, y0, y1, water) => { skin(hex(r, y0), hex(r, y1), S); skin(hex(r, y1), hex(r - thick, y1), S); skin(hex(r - thick, y1), hex(r - thick, y0), S); lid(hex(r - thick, water), WATER, 1); };
    wall(R, .4, 0, .5, .36); skin(hex(1.5, .3), hex(1.1, 1), S); skin(hex(1.1, 1), hex(2.2, 1.35), S); wall(2.2, .18, 1.35, 1.6, 1.52);
    skin(three(1.15, .72, 1.5), three(1.0, .72, 3), S); skin(three(1.0, .72, 3), three(1.2, .74, 3.15), S); skin(three(1.2, .74, 3.15), three(1.2, .74, 3.3), S); lid(three(1.2, .74, 3.3), S);
    for (let i = 0; i < 3; i++) { const f = t + i * 2 * Math.PI / 3, c = [a + .82 * Math.cos(f), b + .82 * Math.sin(f)]; skin(ring(...c, .2, 6, f, 3.3), ring(...c, .17, 6, f, 3.5), S); skin(ring(...c, .11, 6, f, 3.5), ring(...c, .11, 6, f, 5.7), S); skin(ring(...c, .11, 6, f, 5.7), ring(...c, .24, 6, f, 5.95), S);
      skin(ring(...c, .16, 4, f, 6.2), ring(...c, .13, 4, f, 7), S); skin(ring(...c, .19, 4, f, 7), ring(...c, .01, 4, f, 7.9), S);                                                                 // a pinnacle over each column
      const g = f + Math.PI / 3, n = [Math.cos(g), Math.sin(g)], s = [-n[1], n[0]], m = [a + n[0] * .6, b + n[1] * .6], p = (k, y, d) => [m[0] + s[0] * k + n[0] * d, m[1] + s[1] * k + n[1] * d, y]; for (const d of [0, .16]) tri(p(-.62, 6.2, d), p(.62, 6.2, d), p(0, 7.35, d), S); skin([p(-.62, 6.2, 0), p(.62, 6.2, 0), p(0, 7.35, 0)], [p(-.62, 6.2, .16), p(.62, 6.2, .16), p(0, 7.35, .16)], S);          // and a gable between
      const o = [a + 1.12 * Math.cos(f), b + 1.12 * Math.sin(f)], out = [Math.cos(f), Math.sin(f)], jet = k => { const x = k * .75, y = 2.35 - 1.1 * k * k * .75; return [o[0] + out[0] * x, o[1] + out[1] * x, y]; }; for (let k = 0; k < 6; k++) { const p0 = jet(k / 6), p1 = jet((k + 1) / 6); skin(ring(p0[0], p0[1], .025, 4, 0, p0[2]), ring(p1[0], p1[1], .035, 4, 0, p1[2]), [.6, .68, .72]); } }
    skin(three(1.12, .74, 5.95), three(1.12, .74, 6.2), S); lid(three(1.12, .74, 5.95).reverse(), S); lid(three(1.12, .74, 6.2), S); skin(three(.62, .8, 6.2), three(.5, .8, 7.1), S); skin(three(.62, .8, 7.1), three(.05, .9, 9.75), S);
    for (let y = 7.3; y < 9.5; y += .34) for (let i = 0; i < 6; i++) { const f = t + i * Math.PI / 3, r = .62 * (i % 2 ? .8 : 1) * (9.8 - y) / 2.7 + .04, c = [a + r * Math.cos(f), b + r * Math.sin(f)]; skin(ring(...c, .05, 4, f, y), ring(...c, .085, 4, f, y + .07), S); skin(ring(...c, .085, 4, f, y + .07), ring(...c, .01, 4, f, y + .14), S); }
    skin(ring(a, b, .12, 6, t, 9.72), ring(a, b, .15, 6, t, 9.85), S); skin(ring(a, b, .15, 6, t, 9.85), ring(a, b, .01, 6, t, 10), S);
    const far = along(1, 0), near_ = along(0, 0); Q.shaft = { mid: along(a, b), dir: [(far[0] - near_[0]) * 100, (far[1] - near_[1]) * 100], half: [.62, .62], low: 0, top: 8.2, thick: 60 };
  }
  const things = prog(`${FIELD}${SUNLINE}in vec3 aP,aN;in vec4 aK;uniform mat4 uM;out vec3 vW,vK;flat out vec3 vN;out float vO,vA;void main(){vW=aP;vW.y+=hAt(aP.xz);vN=aN;vK=aK.rgb;vA=aK.a;vO=sunny(vW+aN*.004+vec3(0.,.002,0.));gl_Position=uM*vec4(vW,1.);}`,
    `${FIELD}${LIGHT}in vec3 vW,vK;flat in vec3 vN;in float vO,vA;uniform vec3 uEye;out vec4 o;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;if(vA>.5){vec3 r=lit(vK,vec3(0.,1.,0.),vO,1.);o=vec4(show(mix(r,dayLook(vec3(0.,max(v.y,0.),0.)),.02+.98*pow(1.-max(v.y,0.),5.))),1.);return;}o=vec4(show(lit(vK,n,vO,.8)),1.);}`);
  // the grass that stands near the eye: 5 blades a tuft, 4 to 8 cm tall, on whatever the map calls lawn; further off the lawn's own colour is their mean
  const REACH = 13, TUFTS = 26000, blades = []; for (let i = 0; i < 5; i++) { const f = i * 2.4 + .3, l = .35 + .13 * (i % 3), c = [Math.cos(f), Math.sin(f)]; for (const [k, y] of [[-1, 0], [1, 0], [0, 1]]) blades.push(c[0] * (.01 * i + y * l * .06) - c[1] * k * .0035, y * (.65 + .09 * i), c[1] * (.01 * i + y * l * .06) + c[0] * k * .0035); }
  const spots = new Float32Array(TUFTS * 3).map(chance), turf = prog(`precision highp sampler2DArray;${FIELD}in vec3 aB,aT;uniform mat4 uM;uniform vec3 uEye;uniform vec4 uO,uSf;uniform sampler2D uS;uniform sampler2DArray uSq;out vec3 vC;void main(){vec2 e=uEye.xz*100.,q=(aT.xy-fract(e/${(REACH * 2).toFixed(1)}));q=(fract(q+.5)-.5)*${(REACH * 2).toFixed(1)};vec2 w=(e+q)*.01,m=vec2(dot(w-uO.xy,uO.zw),dot(w-uO.xy,vec2(uO.w,-uO.z)))*100.;vec2 k=vec2((m.x-uSf.x)/(uSf.y-uSf.x),(uSf.w-m.y)/(uSf.w-uSf.z));
 float far=length(vec3(q,uEye.y*100.-hAt(w)*100.)),big=(1.-smoothstep(${(REACH * .5).toFixed(1)},${REACH}.,far))*step(.6,textureLod(uSq,vec3(k,0.),0.).g);if(big<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float a=aT.z*6.28318,c=cos(a),s=sin(a);vec3 b=vec3(aB.x*c-aB.z*s,aB.y*(.05+.03*fract(aT.z*53.))*big,aB.x*s+aB.z*c);vec3 g=vec3(w.x,hAt(w),w.y)+b*.01;vec2 l=textureLod(uS,uvOf(w),0.).rg;vC=mix(vec3(.05,.068,.024),vec3(.082,.105,.04),aB.y)*(.8+.4*fract(aT.z*91.))*(dSun.rgb*l.r*max(uSun.y,0.)+dSky.rgb*l.g);gl_Position=uM*vec4(g,1.);}`.replace('uniform vec3 uEye;', 'uniform vec3 uEye,uSun;'),
    `${LIGHT}in vec3 vC;out vec4 o;void main(){o=vec4(show(vC),1.);}`), blade = store(new Float32Array(blades)), uv_ = vao(turf, [['aB', blade, 3, gl.FLOAT, 0, 0], ['aT', store(spots), 3, gl.FLOAT, 0, 0, 1]]);
  const gb = store(new Float32Array(G)), many = G.length / 10, tv = vao(things, [['aP', gb, 3, gl.FLOAT, 40, 0], ['aN', gb, 3, gl.FLOAT, 40, 12], ['aK', gb, 4, gl.FLOAT, 40, 24]]);
  for (const r of rows) { r.v = vao(shoot, [['aC', quad, 2, gl.FLOAT, 0, 0], ['aS', r.buf, 4, gl.FLOAT, 16, 0, 1]]); } const sv = vao(solid, [['aC', cube, 3, gl.FLOAT, 0, 0]]), hv = vao(shade, [['aC', quad, 2, gl.FLOAT, 0, 0]]);

  const leafed = r => r.kind === 'lime' ? trees.up() : r.kind === 'bed' ? [1, 0] : [trees.month > 2 && trees.month < 12 ? 1 : .35, 0], BLOOM = { 3: [.55, .5, .1], 4: [.6, .08, .05], 5: [.6, .08, .05] };          // pansies, then tulips (frenchmoments.eu); from June the summer's planting, white and rose (guessed)
  const shape = (p, r) => { gl.uniform3f(p.u.uMid, r.mid[0], 0, r.mid[1]); gl.uniform4f(p.u.uBox, r.half[0], r.half[1], r.low, r.top); gl.uniform2f(p.u.uDir, ...r.dir); };
  const me = { map, frame: Q.frame, colour: [...Q.colour.gravel, ...Q.colour.pale] };
  me.cast = sun => { common(shade, sun); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.bindVertexArray(hv); for (const r of [...rows, Q.shaft]) { const up = r.kind ? leafed(r)[0] : 1; shape(shade, r); gl.uniform1f(shade.u.uThick, r.thick * Math.max(up, .06)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND); };
  me.draw = (sun, eye, quick, seen) => {
    common(things, sun); gl.uniform3fv(things.u.uEye, eye); gl.bindVertexArray(tv); gl.drawArrays(gl.TRIANGLES, 0, many);
    const show_ = rows.filter(r => { const s = (r.half[0] + r.half[1]) / 100; return seen({ x0: r.mid[0] - s, x1: r.mid[0] + s, z0: r.mid[1] - s, z1: r.mid[1] + s }); }), far = r => Math.max(0, Math.hypot(r.mid[0] - eye[0], eye[1], r.mid[1] - eye[2]) - r.half[0] / 100), set = (p, r) => { shape(p, r); const [up, yellow] = leafed(r); gl.uniform3f(p.u.uLeaf, Math.max(up, .02), yellow, r.thick); const b = r.kind === 'flowers' && up === 1 ? [...(BLOOM[trees.month] || (Math.round(r.mid[0] * 50) & 1 ? [.62, .6, .55] : [.6, .22, .32])), .3] : [0, 0, 0, 0]; gl.uniform4fv(p.u.uBloom, b); return up; };
    for (const r of show_) r.close = quick ? 0 : Math.max(0, Math.min(1, (r.kind === 'lime' ? 2.2 : .9) / Math.max(far(r), .01) - .25));          // so many of its shoots, by how far it is
    common(solid, sun); gl.uniform3fv(solid.u.uEye, eye); gl.bindVertexArray(sv); for (const r of show_) { const up = set(solid, r); if (up < .5) continue; gl.uniform1f(solid.u.uIn, r.close ? Math.min(.3, r.card[0] * .9) : 0); gl.uniform1f(solid.u.uFar, r.close ? .8 : .9); gl.uniform1f(solid.u.uCells, r.close ? 13 : 3); gl.drawArrays(gl.TRIANGLES, 0, 36); }
    common(shoot, sun); gl.uniform3fv(shoot.u.uEye, eye); for (const r of show_) { const up = set(shoot, r), n = Math.round(r.n * (up < .5 ? Math.max(r.close, .3) * .45 : r.close)); if (!n) continue; gl.uniform2f(shoot.u.uCard, ...r.card.map(c => c * Math.min(1.8, Math.sqrt(1 / Math.max(r.close, .3))))); gl.uniform1f(shoot.u.uUp, up); gl.bindVertexArray(r.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    if (!quick && eye[1] < .22) { const o = along(0, 0), q = along(100, 0); common(turf, sun); gl.uniform3fv(turf.u.uEye, eye); gl.uniform4f(turf.u.uO, ...o, q[0] - o[0], q[1] - o[1]); gl.uniform4f(turf.u.uSf, ...Q.frame); gl.uniform1i(turf.u.uSq, 9); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D_ARRAY, map); gl.bindVertexArray(uv_); gl.drawArraysInstanced(gl.TRIANGLES, 0, blades.length / 3, TUFTS); }
    gl.bindVertexArray(null);
  };
  // what lies at a place, in words
  const o = along(0, 0), p = along(100, 0), ea = p[0] - o[0], eb = p[1] - o[1];
  me.say = (x, z) => { const u = (x - o[0]) * 100, v = (z - o[1]) * 100, a = u * ea + v * eb, b = u * eb - v * ea; for (const r of rows) { const s = (a - r.a) * r.way[0] + (b - r.b) * r.way[1], t = (b - r.b) * r.way[0] - (a - r.a) * r.way[1]; if (Math.abs(s) < r.half[0] && Math.abs(t) < r.half[1]) return r.kind === 'lime' ? `Limes clipped to a hedge, ${r.top.toFixed(1)} m tall.` : r.kind === 'bed' ? 'A low planted bed.' : 'Flowers round the lawn.'; }
    const f = Q.fountain; if (Math.hypot(a - f.at[0], b - f.at[1]) < f.r) return 'The Fountain of the Virgin, 1845, 10 m tall, drawn without its figures.'; if (a < A0 || a >= A1 || b <= B0 || b > B1) return ''; const i = Math.floor((B1 - b) * 4) * W + Math.floor((a - A0) * 4), k = c => px.a[i * 4 + c] > 127, g = px.a[(i + W * H) * 4] > 127; return k(2) ? 'A pale line in the paving: an old street or house stood here.' : k(1) ? 'A lawn.' : k(0) ? 'Fine gravel.' : g ? 'The square, paved in granite.' : ''; };
  me.stops = (x, z) => { const u = (x - o[0]) * 100, v = (z - o[1]) * 100, a = u * ea + v * eb, b = u * eb - v * ea; if (Math.hypot(a - Q.fountain.at[0], b - Q.fountain.at[1]) < Q.fountain.r + .4) return true; for (const [p, q, r] of Q.trunks) if (Math.hypot(a - p, b - q) < r + .25) return true; for (const r of rows) if (r.kind !== 'lime') { const s = (a - r.a) * r.way[0] + (b - r.b) * r.way[1], t = (b - r.b) * r.way[0] - (a - r.a) * r.way[1]; if (Math.abs(s) < r.half[0] + .2 && Math.abs(t) < r.half[1] + .2) return true; } return false; };
  me.garden = Q.fountain.at;
  return me;
};
