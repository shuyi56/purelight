'use strict';
self.BREATH ||= (() => { let t = 0; const c = new MessageChannel(), l = []; c.port1.onmessage = () => { t = performance.now(); l.shift()(); }; const f = () => new Promise(r => { l.push(r); c.port2.postMessage(0); }); f.due = () => performance.now() - t > 8; return f; })();          // a rest every 8 ms while a long list is worked through (unhurried.py)
// The cathedral's ground at full size: the island in the Seine, cleared (site.py). Here one unit is 100 m; x runs east, y up from the river, z south.
// land.js hands over its tools and draws the frame; this file makes the ground, the marks and the place the finished bay stands on.
window.SITE = async kit => {
  kit = { ...kit, common: (common => (p, sun) => { common(p, sun); if (p.u.uFree) gl_.uniform1i(p.u.uFree, 8); })(kit.common) }; const gl_ = kit.gl;
  const OPEN = 1.25, SHOWN = `${DAYLIGHT}${AIRLAW}vec3 shown(vec3 c){c=c*${OPEN};c=c*(1.+c*.12)/(1.+c*.72);return pow(clamp(c,0.,1.),vec3(1./2.2));}vec3 show(vec3 c){c=dayAir(c);c=c*${OPEN};c=c*(1.+c*.12)/(1.+c*.72);return pow(clamp(c,0.,1.),vec3(1./2.2));}`; let first = CATHEDRAL.outside(SHOWN); first.catch(() => { first = null; });          // the church is made ready beside the city, not after it
  const { gl, prog, tex, store, vao, pixels, wall, FIELD, LIGHT, common, ask } = kit;
  const [J, px, edge, town, lines, lawn] = await Promise.all([fetch('site.json').then(r => { if (!r.ok) throw Error('site.json'); return r.json(); }), pixels('site.webp'), pixels('cut.webp'), pixels('city.webp'), fetch('city.bin').then(r => { if (!r.ok) throw Error('city.bin'); return r.arrayBuffer(); }), pixels('lawn.webp')]), w = J.w, h = J.h;
  const Z = new Float32Array(w * h); for (let i = 0; i < Z.length; i++) Z[i] = Math.max(0, (px.a[i * 4] * 256 + px.a[i * 4 + 1]) / 100 - J.river); // metres over the river: half floats keep a centimetre there
  const me = { w, h, Z, ex: 1000, J, kind: px.a, top: Z.reduce((a, b) => Math.max(a, b), 0), floor: (J.floor - J.river) / 100 };
  for (let i = 0; i < Z.length; i++) if (lawn.a[i * 4] > 127 && (px.a[i * 4 + 2] === 0 || px.a[i * 4 + 2] === 32)) px.a[i * 4 + 2] = 96;       // lawns and beds (trees.py)
  for (let i = 2; i < px.a.length; i += 4) if (px.a[i] === 64) px.a[i] = 32;
  gl.bindTexture(gl.TEXTURE_2D, px.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.a.buffer, px.a.byteOffset, w * h * 4));
  // Where the sun reaches a wall does not hang on how high the spot is: over each metre of ground lies one height above which it is free. So that height is worked out once
  // for each place of the sun, with how soft the shade's edge is there, and a wall reads it instead of looking along a ray for every dot.
  const SUNLINE = `uniform sampler2D uFree;
float sunny(vec3 p){vec2 g=uvOf(p.xz)*uN-.5,f=fract(g);ivec2 i=ivec2(floor(g)),m=ivec2(uN)-1;float r=0.;for(int k=0;k<4;k++){ivec2 e=ivec2(k&1,k>>1);vec4 t=texelFetch(uFree,clamp(i+e,ivec2(0),m),0)*255.;r+=((k&1)==1?f.x:1.-f.x)*(k>1?f.y:1.-f.y)*clamp(.5+(p.y-(t.r*256.+t.g)*5e-5)/(t.b/255.*.1+.004),0.,1.);}return r;}
`;
  kit.SUNLINE = SUNLINE;
  await new Promise(r => setTimeout(r, 0)); const trees = me.trees = await window.TREES(kit, me);
  me.z = tex(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, Z), gl.LINEAR);
  me.s = tex(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null), gl.LINEAR);
  me.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, me.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, me.s, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  // three layers: the river, the upper ground, the low quays. Each layer's heights run on past its edge, and the picture is cut at the edge (site.py)
  for (const t of [edge.t]) { gl.bindTexture(gl.TEXTURE_2D, t); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); }
  const heights = a => tex(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, a), gl.LINEAR), cut_ = [null, i => edge.a[i * 4], i => edge.a[i * 4 + 1]];
  await new Promise(r => setTimeout(r, 0)); const layers = [0, 1, 2].map(k => {
    const a = Z.slice(); if (!k) return { k, z: heights(a.fill(0)) };
    const have = new Uint8Array(w * h); let line = []; for (let i = 0; i < have.length; i++) have[i] = cut_[k](i) >= 128 && cut_[k](i) > cut_[3 - k](i);          // a metre on the line between two plates holds one height, so neither takes it: read by both, it put teeth in the quay. 17 m out, because the mesh used while moving has squares of 8 m
    for (let i = w; i < a.length - w; i++) if (!have[i] && (have[i - 1] || have[i + 1] || have[i - w] || have[i + w])) line.push(i);
    for (let n = 0; n < 17; n++) { const v = line.map(i => { let s = 0, m = 0; for (const t of [-1, 1, -w, w]) if (have[i + t]) { s += a[i + t]; m++; } return s / m; }), next = []; line.forEach((i, j) => { a[i] = v[j]; have[i] = 1; }); for (const i of line) for (const t of [-1, 1, -w, w]) { const q = i + t; if (q >= w && q < a.length - w && !have[q]) { have[q] = 2; next.push(q); } } for (const q of next) have[q] = 0; line = next; }
    return { k, z: heights(a) };
  });
  // with the houses standing, they are what throws shade and what the eye may not walk into
  const tops = new Float32Array(w * h), over = Z.slice(); for (let i = 0; i < over.length; i++) { tops[i] = (town.a[i * 4] * 256 + town.a[i * 4 + 1]) / 10; over[i] = Math.max(over[i], tops[i]); } let all_ = null, bare_ = null; const top0 = me.top, top1 = over.reduce((a, b) => Math.max(a, b), 0);
  me.city = on => { me.houses = on; me.shade = on ? all_ : bare_; me.Z = on ? over : Z; me.top = on ? top1 : top0; };
  const at = ([x, y]) => [(x - w / 2) / 100, (y - h / 2) / 100], [ea, eb] = J.east, along = (a, b) => { const o = at(J.origin); return [o[0] + (ea * a + eb * b) / 100, o[1] + (eb * a - ea * b) / 100]; }; // metres east along the nave, north across it
  me.at = at; me.along = along; me.metres = (x, z) => { const o = along(0, 0), u = (x - o[0]) * 100, v = (z - o[1]) * 100; return [u * ea + v * eb, u * eb - v * ea]; };

  const STONES = `// how much of a pixel the joints take: x in stones, w the joint's share of a stone, f the pixel's width in stones. Exact, so far off the stones keep their mean colour
float joint(float x,float w,float f){f=max(f,1e-4);float a=x-.5*f,b=x+.5*f;return clamp((floor(b)*w+min(fract(b),w)-floor(a)*w-min(fract(a),w))/f,0.,1.);}
float stones(vec2 p,vec2 size,float gap){vec2 q=p/size,f=fwidth(q);float a=joint(q.y,gap/size.y,f.y),b=joint(q.x+.5*mod(floor(q.y),2.),gap/size.x,f.x);return 1.-.45*(a+b-a*b);}
`;
  const laid = await GROUND.load(kit), ground = bay => prog(`${FIELD}in vec2 aP;uniform mat4 uM;out vec2 vP;out vec3 vW;void main(){vP=aP;vW=vec3(aP.x,hAt(aP),aP.y);gl_Position=uM*vec4(vW,1.);}`,
    `${bay ? 'precision highp sampler2DShadow;uniform mat4 uIn[16];uniform int uBays;' + bay.SHADE.replace('float lit(', 'uniform bool uQuick;float bayLit(').replace('q.xyz=q.xyz*.5+.5;', 'q.xyz=q.xyz*.5+.5;q.z=min(q.z,.9999);').replace('float s=0.;', 'if(uQuick)return texture(uD,vec3(q.xy,q.z-.0012));float s=0.;').replace(/\buS\b/g, 'uB') : ''}${FIELD}${LIGHT}in vec2 vP;in vec3 vW;uniform sampler2D uT,uS;uniform highp sampler2DArray uSq;uniform vec3 uSc[2];uniform vec4 uSf;uniform vec3 uC[7],uEye;uniform vec4 uAxis;uniform sampler2D uCut;uniform int uLayer;uniform bool uOpen_;uniform sampler2D uAll;uniform float uFloor;out vec4 o;
${STONES}${GROUND.text}${LANE}void main(){float lies=0.;bool ours=false;vec2 q=uvOf(vP);float in_=9.;bool dry=false;if(uLayer==0&&uOpen_){vec2 c=texture(uCut,q).rg;dry=max(c.r,c.g)*255.>=128.;}if(uLayer>0){vec3 c=texture(uCut,q).rgb;in_=((uLayer==1?c.r:c.g)*255.-128.)/16.;if(in_<0.)discard;}vec2 g=q*uN-.5,f=fract(g);ivec2 i=ivec2(floor(g)),m=ivec2(uN)-1;float e=.01;vec3 n=normalize(vec3(hAt(vP-vec2(e,0.))-hAt(vP+vec2(e,0.)),2.*e,hAt(vP-vec2(0.,e))-hAt(vP+vec2(0.,e)))),a=vec3(0.);float wet=0.,tool=1.;
 vec2 m2=vec2(dot(vP-uAxis.xy,uAxis.zw),dot(vP-uAxis.xy,vec2(uAxis.w,-uAxis.z)))*100.;        // metres along the nave and across it
 // quay: setts of 21 cm in rows square to the edge; its coping blocks are 1.2 m long and .6 m deep; the paving's slabs are .6 by .4 (a guess)
 if(uLayer==2)a=uC[5]*stones(m2,vec2(.21),.01);
 else{float hard=0.;for(int k=0;k<4;k++){float t=texelFetch(uT,clamp(i+ivec2(k&1,k>>1),ivec2(0),m),0).b,c=((k&1)==1?f.x:1.-f.x)*((k>>1)==1?f.y:1.-f.y);if(uLayer==0&&(!uOpen_||!dry))wet+=c;else if(uLayer==0)a+=c*uC[4];else{a+=c*(t>.4&&t<.6?uC[4]:t<.1?uC[0]:t>.35&&t<.4?uC[6]:uC[4]);if(t<.2)hard+=c;}}
  if(uLayer==1){vec2 b=vec2(m2.x<66.?abs(m2.x-66.)-67.5:length(vec2(m2.x-109.6,m2.y))-29.2,abs(m2.y)-27.6);float d=m2.x>109.6?b.x:max(m2.x<66.?b.x:-1.,b.y),w=fwidth(d);a=mix(a,uC[1]*stones(m2,vec2(.6,.4),.01),clamp(.5-d/max(w,1e-4),0.,1.));}
  vec2 k=vec2((m2.x-uSf.x)/(uSf.y-uSf.x),(uSf.w-m2.y)/(uSf.w-uSf.z));vec3 k0=texture(uSq,vec3(k,0.)).rgb,k1=texture(uSq,vec3(k,1.)).rgb;k0=clamp((k0-.5)/max(fwidth(k0),vec3(.1))+.5,0.,1.);k1=clamp((k1-.5)/max(fwidth(k1),vec3(.1))+.5,0.,1.);if(false&&k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.){}if(uLayer==1)a=made(m2,vP,vW,a,hard>.5,tool,1.,lies,uSf,ours);}
 if(uLayer>0&&in_<.6)a=uC[5];
 vec2 s=texture(uS,q).rg;${bay ? 'for(int k=0;k<uBays&&s.r>0.;k++)s.r*=bayLit((uIn[k]*vec4(vW,1.)).xyz,vec3(0.,0.,1.));' : ''}
 if(wet>.5){n=vec3(0.,1.,0.);float c=max(normalize(uEye-vW).y,0.);vec3 r=plainly(uC[3],n,s.r,s.g);float m=.02+.98*pow(1.-c,5.);o=vec4(show(mix(r,dayLook(reflect(-normalize(uEye-vW),n)),m)),1.);return;}
 if(uLayer==0)s=vec2(0.,.6);           // the ground lifted off: bare earth at the river's level, in the shade of what stood over it
 if(uLayer>0){float T=texture(uS,q).b;if(T<.97&&s.r>.002)s.r=min(s.r/max(T,.004),1.)*dapple(m2,T);}s.r*=tool;vec3 c=lit(a,n,s.r,s.g);if(eve()&&uLayer==1&&lane(m2)<1.62){vec4 w=swept(m2);vec3 k=dayWet(a*(.87+.24*w.z),w.y);k=mix(k,vec3(.30,.22,.15),w.w*.85);k=mix(k,vec3(.66,.67,.69),w.x);c=mix(plainly(k,n,s.r,s.g),c,smoothstep(1.52,1.62,lane(m2)));}if((dWx.x>0.||lies>0.)&&uLayer>0){vec3 v=normalize(uEye-vW);float F=.02+.98*pow(1.-max(v.y,0.),5.);if(F>.0){float pool;
  pool=max(.22*dWx.x*(n.y>.99?1.:.3)*(1.+min(lies,0.)),.95*lies);vec3 r=reflect(-v,vec3(0.,1.,0.)),m=dayLook(r);float t=.02;for(int i=0;i<20+uNil;i++){vec3 q=vW+r*t;vec2 e=vec2(dot(q.xz-uAxis.xy,uAxis.zw),dot(q.xz-uAxis.xy,vec2(uAxis.w,-uAxis.z)))*100.;float y=(q.y-uFloor)*100.,top=abs(e.y)<21.&&e.x>0.&&e.x<13.?69.:abs(e.y)<(e.x>62.&&e.x<77.?24.:10.)&&e.x>0.&&e.x<118.?40.:abs(e.y)<22.&&e.x>0.&&e.x<118.?22.:0.;bool hit=y<top;if(hit||q.y<textureLod(uAll,uvOf(q.xz),0.).r*.01){m=(hit?uC[2]:vec3(.55,.5,.42))*dayOn(vec3(-r.x,0.,-r.z))*.8;break;}t*=1.28;}
  c=mix(c,m,F*pool*smoothstep(.2,.8,s.g));}}o=vec4(show(c),1.);}`);
  const line = prog(`uniform mat4 uM;uniform vec2 uPx;in vec4 aA,aB;in vec2 aC;void main(){vec4 a=uM*vec4(aA.xyz,1.),b=uM*vec4(aB.xyz,1.),c=mix(a,b,aC.x);vec2 s=normalize((b.xy/b.w-a.xy/a.w)*vec2(uPx.x,1.)+1e-9);
 float r=max(aA.w*uPx.y/c.w,.7);c.xy+=vec2(-s.y/uPx.x,s.x)*aC.y*r/uPx.y*c.w;c.z-=.0003;gl_Position=c;if(a.w<.01||b.w<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
  `uniform vec3 uInk;out vec4 o;void main(){o=vec4(uInk,1.);}`);

  // the ground: a point every 2 m, and every 8 m while it is moved
  const grid = k => { const a = Math.floor((w - 1) / k) + 1, b = Math.floor((h - 1) / k) + 1, P = new Float32Array(a * b * 2), I = new Uint32Array((a - 1) * (b - 1) * 6); let n = 0; for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) { const i = y * a + x; P[i * 2] = (x * k + .5 - w / 2) / 100; P[i * 2 + 1] = (y * k + .5 - h / 2) / 100; if (x + 1 < a && y + 1 < b) { const q = (u, v) => Z[(y + v) * k * w + (x + u) * k]; I.set(Math.abs(q(0, 1) - q(1, 0)) <= Math.abs(q(0, 0) - q(1, 1)) ? [i, i + a, i + 1, i + 1, i + a, i + a + 1] : [i, i + a, i + a + 1, i, i + a + 1, i + 1], n); n += 6; } // cut along the level corner pair, so a quay wall keeps a straight top
    } return { P: store(P), I, n, a, k, x1: P[a * 2 - 2], z1: P[P.length - 1], x0: P[0], z0: P[1] }; };
  await new Promise(r => setTimeout(r, 0)); const fine = grid(2), rough = grid(8); let g = ground(null); const part = (G, k) => { const o = new Uint32Array(G.n); let n = 0; for (let i = 0; i < G.n; i += 6) { const p = G.I[i], x = (p % G.a) * G.k, y = Math.floor(p / G.a) * G.k; let in_ = false; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5]]) if (cut_[k]((y + Math.round(v * G.k)) * w + x + Math.round(u * G.k)) > 96) in_ = true; if (in_) { o.set(G.I.subarray(i, i + 6), n); n += 6; } } return o.slice(0, n); };
  for (const G of [fine, rough]) G.of = [G.I.subarray(0, G.n), part(G, 1), part(G, 2)];
  // in tiles of 170 m, so ground out of sight is not drawn
  for (const G of [fine, rough]) { await new Promise(r => setTimeout(r, 0)); G.tiles = []; G.of = G.of.map((I, j) => {
    const c = Math.round(168 / G.k), many = Math.ceil(G.a / c), bins = new Map(); for (let i = 0; i < I.length; i += 6) { const p = Math.min(I[i], I[i + 1], I[i + 2], I[i + 3], I[i + 4], I[i + 5]), x = Math.floor(p % G.a / c), y = Math.floor(Math.floor(p / G.a) / c), k = y * many + x; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(i); }
    const o = new Uint32Array(I.length); let n = 0; G.tiles[j] = [...bins].map(([k, l]) => { const from = n; for (const i of l) { o.set(I.subarray(i, i + 6), n); n += 6; } const s = c * G.k / 100, x = k % many * s - w / 200, z = Math.floor(k / many) * s - h / 200; return { from, n: n - from, x0: x, x1: x + s + .02, z0: z, z1: z + s + .02 }; }); return o; }); }
  const link = () => { for (const k of [fine, rough]) k.v = k.of.map(I => vao(g, [['aP', k.P, 2, gl.FLOAT, 0, 0]], I)); }; link();
  const W = [], side = (a, b, n) => { const m = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 50); for (let i = 0; i < m; i++) { const p = [i, i + 1].map(t => [a[0] + (b[0] - a[0]) * t / m, a[1] + (b[1] - a[1]) * t / m]); for (const [k, t] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) W.push(...p[k], t, ...n); } }, { x0, x1, z0, z1 } = fine;
  side([x0, z0], [x1, z0], [0, -1]); side([x1, z0], [x1, z1], [1, 0]); side([x1, z1], [x0, z1], [0, 1]); side([x0, z1], [x0, z0], [-1, 0]); const wb = store(new Float32Array(W)), wv = vao(wall, [['aW', wb, 3, gl.FLOAT, 20, 0], ['aN', wb, 2, gl.FLOAT, 20, 12]]);
  // a wall under each edge, from the river up: rubble of 20 by 40 cm with 2 cm joints, and a coping 34 cm high of blocks 1.2 m long (the port's rule book)
  await new Promise(r => setTimeout(r, 0)); const lift = prog(`in vec2 aQ;void main(){gl_Position=vec4(aQ,0.,1.);}`, `uniform sampler2D uAll;uniform vec2 uN;uniform vec3 uSun;out vec4 o;void main(){vec2 p=gl_FragCoord.xy/uN,d=normalize(uSun.xz);float rise=uSun.y/length(uSun.xz),top=0.,at=0.;for(float s=.012;s<1.8;s+=max(.01,s*.08)){float z=textureLod(uAll,p+d*s*100./uN,0.).r*.01-s*rise;if(z>top){top=z;at=s;}}float v=floor(min(top,3.27)/5e-5+.5);o=vec4(floor(v/256.),mod(v,256.),min(at*.5,1.)*255.,255.)/255.;}`);
  const free = tex(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null), gl.NEAREST), freeF = gl.createFramebuffer(), all3 = vao(lift, [['aQ', store(new Float32Array([-1, -1, 3, -1, -1, 3])), 2, gl.FLOAT, 0, 0]]); gl.bindFramebuffer(gl.FRAMEBUFFER, freeF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, free, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const RAY = `// a wall's shade changes with height, so each point of it looks along its own ray to the sun
float ray(vec3 p){vec2 d=normalize(uSun.xz);float rise=uSun.y/length(uSun.xz),sun=1.,s=.012;for(int i=0;i<26+uNil&&s<1.6&&sun>0.;i++){sun=min(sun,.5+(p.y+s*rise-textureLod(uAll,uvOf(p.xz+d*s),0.).r*.01)/(s*.05+.004));s+=max(.012,s*.14);}return clamp(sun,0.,1.);}
`;
  const quays = prog(`${FIELD}in vec3 aW;in vec3 aN;uniform mat4 uM;out vec3 vW,vN;out float vS,vT;void main(){float t=hAt(aW.xy);vW=vec3(aW.x,t*aW.z,aW.y);vN=vec3(aN.x,0.,aN.y);vS=aN.z;vT=t*100.;gl_Position=uM*vec4(vW,1.);}`,
    `${FIELD}${LIGHT}${STONES}in vec3 vW,vN;in float vS,vT;uniform sampler2D uS;uniform vec3 uC;uniform sampler2D uAll;uniform bool uQuick;out vec4 o;
${SUNLINE}void main(){vec3 n=normalize(vN);float y=vW.y*100.,d=vT-y;vec2 s=texture(uS,uvOf(vW.xz+n.xz*.015)).rg;if(dot(n,uSun)>0.)s.r=sunny(vW+n*.012);
 float a=stones(vec2(vS,y),vec2(.4,.2),.02),b=stones(vec2(vS,.1),vec2(1.2,.34),.005);o=vec4(show(lit(uC*(d<.34?b:a),n,s.r,mix(.5,1.,s.g))),1.);}`);
  await new Promise(r => setTimeout(r, 0)); const R = J.rim.map((rings, which) => {
    const o = [], c = cut_[which + 1], deep = (x, y) => c(Math.min(h - 1, Math.max(0, Math.floor(y))) * w + Math.min(w - 1, Math.max(0, Math.floor(x)))), long = .02;
    for (const r of rings) {
      let s = 0, side = 0; const E = r.map((a, i) => { const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9, n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; side += l * (deep(x - n[0], y - n[1]) - deep(x + n[0], y + n[1])); return { a: at(a), b: at(b), l: l / 100, n, rim: a[0] === b[0] && (a[0] <= 0 || a[0] >= w) || a[1] === b[1] && (a[1] <= 0 || a[1] >= h) }; }); side = side < 0 ? -1 : 1;     // which way is out
      for (const { a, b, l, n, rim } of E) { if (rim) continue; const m = Math.ceil(l / long); for (let k = 0; k < m; k++) for (const [e, t] of [[k, 0], [k + 1, 0], [k, 1], [k, 1], [k + 1, 0], [k + 1, 1]]) o.push(a[0] + (b[0] - a[0]) * e / m, a[1] + (b[1] - a[1]) * e / m, t, n[0] * side, n[1] * side, (s + l * e / m) * 100); s += l; }
    }
    const b = store(new Float32Array(o)); return { n: o.length / 6, v: vao(quays, [['aW', b, 3, gl.FLOAT, 24, 0], ['aN', b, 3, gl.FLOAT, 24, 12]]) };
  });
  // the houses. Each has its own roof and walls: its roof is drawn on its own ground alone, half a metre fine, so no roof sags to its neighbour's
  const block = prog(`${FIELD}in vec4 aP;in vec4 aC;uniform mat4 uM;out vec3 vW;flat out vec4 vC;void main(){vW=aP.xyz;vC=vec4(pow(aC.rgb,vec3(2.2)),aP.w);gl_Position=uM*vec4(vW,1.);}`,
    `precision highp usampler2D;${FIELD}${LIGHT}in vec3 vW;flat in vec4 vC;uniform sampler2D uS,uAll;uniform usampler2D uWho;uniform vec3 uC,uEye;uniform bool uQuick;out vec4 o;
${SUNLINE}void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,uEye-vW)<0.)n=-n;
 if(vC.a<0.){n.y=0.;n=normalize(n);vec2 s=texture(uS,uvOf(vW.xz+n.xz*.015)).rg;if(dot(n,uSun)>0.)s.r=sunny(vW+n*.012);float g=textureLod(uZ,uvOf(vW.xz+n.xz*.02),0.).r*.01;o=vec4(show(lit(uC,n,s.r,mix(s.g,1.,clamp((vW.y-g)/max(-vC.a-g,.01),0.,1.))*.75)),1.);return;}
 if(texelFetch(uWho,ivec2(uvOf(vW.xz)*uN*2.),0).r!=uint(vC.a+.5))discard;vec2 s=texture(uS,uvOf(vW.xz)).rg;o=vec4(show(lit(vC.rgb,n,s.r,s.g)),1.);}`);
  const w2 = w * 2, h2 = h * 2, who = new Uint16Array(w2 * h2), homes = [], q16 = new Int16Array(lines);
  for (let i = 0; i < q16.length;) { const c = [q16[i], q16[i + 1], q16[i + 2]], rings = []; let n = q16[i + 3]; i += 4; while (n--) { const m = q16[i++], o = []; for (let k = 0; k < m; k++, i += 2) o.push([q16[i] / 20, q16[i + 1] / 20]); rings.push(o); } homes.push({ c, rings }); }
  homes.forEach(o => { const [x, y] = o.rings[0][0]; o.tile = Math.min(5, Math.floor(y / 180)) * 8 + Math.min(7, Math.floor(x / 170)); }); const byTile = homes.map((_, k) => k).sort((a, b) => homes[a].tile - homes[b].tile || a - b);        // block by block, so that what is out of sight is not drawn
  const inSight = (M, t) => { const out = [0, 0, 0, 0, 0]; for (let i = 0; i < 8; i++) { const p = [i & 1 ? t.x1 : t.x0, i & 2 ? me.top / 100 : 0, i & 4 ? t.z1 : t.z0], [x, y, w] = [0, 1, 3].map(k => M[k] * p[0] + M[4 + k] * p[1] + M[8 + k] * p[2] + M[12 + k]); if (x < -w) out[0]++; if (x > w) out[1]++; if (y < -w) out[2]++; if (y > w) out[3]++; if (w < 0) out[4]++; } return !out.includes(8); };
  const built = async fineness => {               // squares of so many metres, each corner at its own house's height
    const P = [], C = [], I = [], add = (x, y, z, id, c) => { P.push((x - w / 2) / 100, y / 100, (z - h / 2) / 100, id); C.push(...c, 255); return P.length / 4 - 1; };
    const tiles = []; let was = -1; for (const k of byTile) {
      if (BREATH.due()) await BREATH(); 
      const { c, rings, tile } = homes[k]; if (tile !== was) { tiles.push({ from: I.length, n: 0, x0: 9, x1: -9, z0: 9, z1: -9 }); was = tile; } const here = tiles[tiles.length - 1];
      const id = k + 1, X = rings[0].map(p => p[0]), Y = rings[0].map(p => p[1]), x0 = Math.max(0, Math.floor(Math.min(...X)) - 2), x1 = Math.min(w, Math.ceil(Math.max(...X)) + 2), y0 = Math.max(0, Math.floor(Math.min(...Y)) - 2), y1 = Math.min(h, Math.ceil(Math.max(...Y)) + 2), a = x1 - x0, b = y1 - y0;
      if (!homes[k].h) {                  // even-odd rows, then the heights carried out past the edge
        for (let y = y0 * 2; y < y1 * 2; y++) { const v = (y + .5) / 2, xs = []; for (const r of rings) for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; if (p[1] > v !== q[1] > v) xs.push(p[0] + (v - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); } xs.sort((s, t) => s - t); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i] * 2 - .5)); x < xs[i + 1] * 2 - .5 && x < w2; x++) who[y * w2 + x] = id; }
        const H = new Float32Array(a * b); for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) { const X = x + x0, Y = y + y0; if (who[(Y * 2 + 1) * w2 + X * 2 + 1] === id && tops[Y * w + X]) H[y * a + x] = tops[Y * w + X]; }
        for (let go = true, n = 0; go && n < 40; n++) { go = false; const G = H.slice(); for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) if (!G[y * a + x]) { let s = 0, m = 0; for (const [u, v] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (x + u >= 0 && x + u < a && y + v >= 0 && y + v < b && G[(y + v) * a + x + u]) { s += G[(y + v) * a + x + u]; m++; } if (m) H[y * a + x] = s / m; else go = true; } }
        homes[k].h = H;
      }
      const H = homes[k].h, top = (x, y) => { x = Math.min(a - 1.001, Math.max(0, x - x0 - .5)); y = Math.min(b - 1.001, Math.max(0, y - y0 - .5)); const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, o = j * a + i; return a < 2 || b < 2 ? H[0] : (H[o] * (1 - f) + H[o + 1] * f) * (1 - g) + (H[o + a] * (1 - f) + H[o + a + 1] * f) * g; };
      const seen = new Map(), at_ = (x, y) => { const s = y * 4096 + x; if (!seen.has(s)) seen.set(s, add(x, top(x, y), y, id, c)); return seen.get(s); }, F = fineness;
      for (let y = y0 - y0 % F; y < y1; y += F) for (let x = x0 - x0 % F; x < x1; x += F) { let mine = false; for (let v = Math.max(0, y * 2); v < Math.min(h2, (y + F) * 2) && !mine; v++) for (let u = Math.max(0, x * 2); u < Math.min(w2, (x + F) * 2); u++) if (who[v * w2 + u] === id) { mine = true; break; } if (!mine) continue;
        const p = at_(x, y), q = at_(x + F, y), r = at_(x, y + F), s = at_(x + F, y + F); if (Math.abs(P[p * 4 + 1] - P[s * 4 + 1]) < Math.abs(P[q * 4 + 1] - P[r * 4 + 1])) I.push(p, r, s, p, s, q); else I.push(p, r, q, q, r, s); }
      for (const r of rings) r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.ceil(l / (F * 2)) || 1; for (let e = 0; e < m; e++) { const [s, t] = [e, e + 1].map(n => [p[0] + (q[0] - p[0]) * n / m, p[1] + (q[1] - p[1]) * n / m]), [hs, ht] = [top(...s), top(...t)], d = -Math.max(hs, ht) / 100, i0 = add(s[0], 0, s[1], d, c); add(t[0], 0, t[1], d, c); add(s[0], hs, s[1], d, c); add(t[0], ht, t[1], d, c); I.push(i0, i0 + 1, i0 + 2, i0 + 2, i0 + 1, i0 + 3); } });
      here.n = I.length - here.from; const [xa, za] = at([x0, y0]), [xb, zb] = at([x1, y1]); here.x0 = Math.min(here.x0, xa); here.x1 = Math.max(here.x1, xb); here.z0 = Math.min(here.z0, za); here.z1 = Math.max(here.z1, zb);
    }
    return { n: I.length, tiles, v: vao(block, [['aP', store(new Float32Array(P)), 4, gl.FLOAT, 0, 0], ['aC', store(new Uint8Array(C)), 4, gl.UNSIGNED_BYTE, 0, 0]], new Uint32Array(I)) };
  };
  await new Promise(r => setTimeout(r, 0)); const homes2 = await built(2); await new Promise(r => setTimeout(r, 0)); const homes8 = await built(8); await new Promise(r => setTimeout(r, 0)); const whose = tex(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16UI, w2, h2, 0, gl.RED_INTEGER, gl.UNSIGNED_SHORT, who), gl.NEAREST);
  // the marks: a line on the ground round the walls, the square and the bays, and pegs as tall as a person (1.7 m) with a cord, as masons set out a plan
  const L = [], cut = (a, b, y0, y1, r) => L.push(a[0], y0, a[1], r, b[0], y1, b[1], r), y = p => { const i = Math.round(p[1] * 100 + h / 2 - .5) * w + Math.round(p[0] * 100 + w / 2 - .5); return Z[i] / 100 + .0004; };
  const loop = (ps, r) => ps.forEach((p, i) => { const q = ps[(i + 1) % ps.length], m = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .04), t = k => [p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m]; for (let k = 0; k < m; k++) cut(t(k), t(k + 1), y(t(k)), y(t(k + 1)), r); });
  const church = J.church.map(at); loop(church, .0025); loop(J.square.map(at), .0015);
  const pegs = []; let run = 9; church.forEach((p, i) => { const q = church[(i + 1) % church.length]; if (run >= .05) { pegs.push(p); run = 0; } const d = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let k = 1; k * .06 < d - .03; k++) { pegs.push([p[0] + (q[0] - p[0]) * k * .06 / d, p[1] + (q[1] - p[1]) * k * .06 / d]); run = 0; } run += d; });
  pegs.forEach((p, i) => { const q = pegs[(i + 1) % pegs.length]; cut(p, [p[0] + 1e-6, p[1]], y(p), y(p) + .017, .0006); cut(p, q, y(p) + .015, y(q) + .015, .0001); });
  const all = L.length / 8; for (const b of J.bays) { const [p, q] = b.map(at); cut(p, q, y(p), y(q), .001); }            // the bays' lines come last: where the nave stands they are left out
  const lb = store(new Float32Array(L)), cb = store(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1])), lv = vao(line, [['aA', lb, 4, gl.FLOAT, 32, 0, 1], ['aB', lb, 4, gl.FLOAT, 32, 16, 1], ['aC', cb, 2, gl.FLOAT, 0, 0]]);
  const col = c => [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2), paint = new Float32Array(['other', 'granite', 'church', 'water', 'earth', 'quay'].flatMap(k => col(J.colour[k])).concat([.06, .08, .029]));          // the last is a lawn, measured (USGS spectral library, Lawn Grass GDS91; from the garden's table)

  await new Promise(r => setTimeout(r, 0)); const sq = me.square = await window.SQUARE(kit, { along, stone: [...paint.subarray(6, 9)], trees, high: (x, z) => me.plain(x, z) }); gl.useProgram(g.p);
  await new Promise(r => setTimeout(r, 0)); me.over = over; const clean = await window.ROOFS(kit, me, { STONES, RAY: SUNLINE, stone: [...paint.subarray(6, 9)], inSight });
  await new Promise(r => setTimeout(r, 0)); const bridges = await window.BRIDGES(kit, me, { STONES, RAY, stone: [...paint.subarray(15, 18)] }); all_ = heights(bridges.raise(over.slice())); bare_ = heights(bridges.raise(Z.slice())); me.city(true); me.cast = sun => { bridges.cast(sun, me.z); trees.cast(sun, me.shade); sq.cast(sun);
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, freeF); gl.viewport(0, 0, w, h); gl.useProgram(lift.p); gl.uniform2f(lift.u.uN, w, h); gl.uniform3fv(lift.u.uSun, sun); gl.uniform1i(lift.u.uAll, 7); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, me.shade); gl.bindVertexArray(all3); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, free); gl.activeTexture(gl.TEXTURE0); };
  // the finished bays of the nave, from the arch's own files: across the nave, along it, up, in metres from a point 42.6 m behind the west front
  // bay.json may say where its bays stand (`stands`, metres from the west front to each middle): one set of blocks, drawn once a place
  let bay = null, stands = [], within = new Float32Array(16 * 16); const k = .01;
  const set = list => {
    if (list.length > 16) throw Error('at most 16 bays'); stands = list.map(d => { const c = along(d, 0); return new Float32Array([-eb * k, 0, ea * k, 0, ea * k, 0, eb * k, 0, 0, k, 0, 0, c[0], me.floor, c[1], 1]); });
    stands.forEach((_, i) => { const c = along(list[i], 0); within.set([-eb / k, ea / k, 0, 0, 0, 0, 1 / k, 0, ea / k, eb / k, 0, 0, (eb * c[0] - ea * c[1]) / k, -(ea * c[0] + eb * c[1]) / k, -me.floor / k, 1], i * 16); });
  };
  me.set = set;
  // how high one stands at a place, between the metres round it, or null where a house, the river or a thing in the gardens is
  const deck = bridges.raise(Z.slice()), solid = new Uint8Array(w * h); for (const t of trees.stand) solid[Math.floor(t.z * 100 + h / 2) * w + Math.floor(t.x * 100 + w / 2)] = 1;
  me.ground = (x, z) => { const u = x * 100 + w / 2 - .5, v = z * 100 + h / 2 - .5, i = Math.floor(u), j = Math.floor(v), n = Math.round(v) * w + Math.round(u); if (i < 0 || j < 0 || i > w - 2 || j > h - 2 || me.houses && tops[n] > 0 || solid[n] && trees.on || sq.stops(x, z)) return null; const up = deck[n] > Z[n] + .3; if (px.a[n * 4 + 2] === 255 && !up) return null;
    let s = 0, m = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = (j + b) * w + i + a, k = (a ? u - i : 1 - u + i) * (b ? v - j : 1 - v + j); if (Math.abs(deck[q] - deck[n]) < .5) { s += deck[q] * k; m += k; } } return m > .01 ? s / m / 100 : deck[n] / 100; };
  const DAY = () => ({ sun: kit.air.light.sun, sky: kit.air.light.sky, bounce: kit.air.light.bounce }), shaped = () => { const s = kit.air.light.dir; return { facing: kit.air.light.facing, at: [-eb * s[0] + ea * s[2], ea * s[0] + eb * s[2], s[1]] }; }; let raising = null;
  me.raise = async () => { await (raising = raising || (first || CATHEDRAL.outside(SHOWN)).then(async b => { set([42.6]); const g_ = ground(b); await kit.made(); bay = b; g = g_; me.lit = ''; }).catch(e => { raising = null; throw e; })); me.bay = true; };
  me.indoors = () => !!(bay && bay.whole); me.dark = () => !!(bay && bay.dark); me.nightfall = say => bay.nightfall(say); me.enter = async () => { await me.raise(); if (bay.whole) return; await bay.enter(); me.lit = ''; };
  // under the vaults, in the church's own metres. There the church alone is drawn: nothing of the city is seen through coloured glass
  const under_ = eye => { const i = within; if (!me.bay || !bay || me.roots) return false; const p = [0, 1, 2].map(r => i[r] * eye[0] + i[4 + r] * eye[1] + i[8 + r] * eye[2] + i[12 + r]); return bay.indoors(p) || CLIMB.inside(...p); };
  const lit = (sun, quick) => { if (me.lit !== sun.join() || me.lightly && !quick) { me.lit = sun.join(); me.lightly = quick; bay.shade([-eb * sun[0] + ea * sun[2], ea * sun[0] + eb * sun[2], sun[1]], quick); } };
  me.choose = eye => { if (under_(eye) && !bay.whole) me.enter().then(ask, console.error); };
  // the eye opens wider in the dark of the aisles; everything it sees brightens with it
  me.opens = eye => { me.choose(eye); const i = within, p = eye.map((v, c) => i[c] * eye[0] + i[4 + c] * eye[1] + i[8 + c] * eye[2] + i[12 + c]); return me.open = me.bay && bay && bay.opens && stands.length === 1 ? bay.opens(p) : 1; };
  me.sky = eye => { const k = me.opens(eye) * OPEN; return (kit.air.light ? kit.air.light.hor : [.527, .629, .8075]).map(v => { v *= k; v = v * (1 + v * .12) / (1 + v * .72); return Math.min(1, v) ** (1 / 2.2); }); };          // the same sky that lights the ground
  me.w = w; me.h = h; me.church = () => me.bay && bay && !me.roots ? { depth: bay.depth, to: bay.toSun, within, many: stands.length, place: stands[0] } : null; me.stems = trees.stand; me.panes = u => { if (me.bay && bay && !me.roots) { CATHEDRAL.lent = true; try { for (const place of stands) { kit.gl.uniformMatrix4fv(u.uM, false, place); bay.church.hang(u); } } finally { CATHEDRAL.lent = false; } } }; const outside = me.sky; me.sky = (eye, M, sun, quick) => { me.inside_ = under_(eye) && bay.whole; if (!me.inside_) return outside(eye); kit.air.set(sun, M, eye, 1, true, true); lit(sun, quick); me.eye = bay.settles(M, stands[0], eye, DAY(), quick); return CATHEDRAL.night ? [.012, .016, .028] : [.6, .71, .83].map((v, i) => Math.min(1, v * me.eye[i] ** .4545)); };
  me.draw = (M, sun, eye, quick, hpx) => {
    if (me.inside_) { bay.draw(M, stands[0], eye, { facing: null, eye: me.eye, ...Object.fromEntries(Object.entries(DAY()).map(([n, c]) => [n, c.map((v, i) => v * me.eye[i])])) }, quick); gl.bindVertexArray(null); return; }
    me.opens(eye);
    const up = me.bay && bay && !me.roots; if (up) lit(sun, quick);
    common(wall, sun); gl.bindVertexArray(wv); gl.uniform1f(wall.u.uFlat, 0); gl.drawArrays(gl.TRIANGLES, 0, W.length / 5);
    common(quays, sun); gl.uniform1i(quays.u.uAll, 7); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, me.shade); gl.uniform1i(quays.u.uQuick, quick);
    gl.uniform3fv(quays.u.uC, paint.subarray(15, 18)); R.forEach((r, i) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, layers[i + 1].z); gl.bindVertexArray(r.v); gl.drawArrays(gl.TRIANGLES, 0, r.n); });
    if (me.houses && !me.roots) { clean.draw(sun, eye, quick, me.shade, M); const b = quick ? homes8 : homes2; common(block, sun); gl.uniform1i(block.u.uAll, 7); gl.uniform1i(block.u.uWho, 4); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, whose); gl.uniform1i(block.u.uQuick, quick); gl.uniform3fv(block.u.uC, paint.subarray(6, 9)); gl.uniform3fv(block.u.uEye, eye); gl.bindVertexArray(b.v); for (const t of b.tiles) if (inSight(M, t)) gl.drawElements(gl.TRIANGLES, t.n, gl.UNSIGNED_INT, t.from * 4); }
    bridges.draw(sun, quick, me.shade, b => inSight(M, b));
    if (!me.roots) sq.draw(sun, eye, quick, b => inSight(M, b));
    // the ground after what stands on it: a spot a house hides is never worked out
    common(g, sun); gl.uniform1i(g.u.uT, 2); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, px.t); gl.uniform3fv(g.u['uC[0]'], paint); gl.uniform3fv(g.u.uEye, eye); gl.uniform1i(g.u.uSq, 9); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D_ARRAY, sq.map); gl.uniform4f(g.u.uSf, ...sq.frame); gl.uniform3fv(g.u['uSc[0]'], sq.colour); laid(g); gl.uniform1i(g.u.uCut, 6); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, edge.t); gl.uniform4f(g.u.uAxis, ...along(0, 0), ea, eb);
    if (bay) { gl.uniform1i(g.u.uD, 5); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, bay.depth); gl.uniform1i(g.u.uBays, up ? stands.length : 0); gl.uniform1i(g.u.uQuick, quick); gl.uniformMatrix4fv(g.u['uIn[0]'], false, within); gl.uniformMatrix4fv(g.u.uB, false, bay.toSun); }
    gl.uniform1i(g.u.uAll, 7); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, me.shade); gl.uniform1f(g.u.uFloor, me.floor); gl.uniform1i(g.u.uOpen_, me.roots ? 1 : 0); const m = quick ? rough : fine; for (const l of me.roots ? layers.slice(0, 1) : layers) {
      const v = m.v[l.k]; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, l.z); gl.uniform1i(g.u.uLayer, l.k); gl.bindVertexArray(v); for (const t of m.tiles[l.k]) if (inSight(M, t)) gl.drawElements(gl.TRIANGLES, t.n, gl.UNSIGNED_INT, t.from * 4);
    }
    if (!me.roots && sq.shade) sq.shade(sun, eye);
    trees.draw(sun, eye, quick, me.shade, me.houses, M, hpx, kit.air && kit.air.noel, kit.air && kit.air.weather.white); if (me.houses && !me.roots) clean.veil(sun, eye, quick, me.shade, M); if (me.noel && !me.roots) { me.noel.M = M; me.noel.draw(sun, eye, quick); }
    gl.useProgram(line.p); gl.uniformMatrix4fv(line.u.uM, false, M); gl.uniform2f(line.u.uPx, M.a, hpx * M.f / 2); if (!up) { gl.uniform3f(line.u.uInk, 1, 1, 1); gl.bindVertexArray(lv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, up ? all : L.length / 8); }
    if (me.roots) { if (me.houses) { gl.uniform3f(line.u.uInk, .62, .6, .56); gl.bindVertexArray(pv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, clean.plan.length); } me.roots.draw(sun, eye, quick, hpx, M, me.look); }
    if (up) for (const place of stands) bay.draw(M, place, eye, { ...shaped(), ...Object.fromEntries(Object.entries(DAY()).map(([n, c]) => [n, c.map(v => v * me.open)])) }, quick); gl.bindVertexArray(null);
  };
  // where the houses stand, as lines on the street, for when the ground is lifted off
  const ph = (x, y) => Z[Math.min(h - 1, Math.max(0, Math.floor(y))) * w + Math.min(w - 1, Math.max(0, Math.floor(x)))] / 100, pl = store(new Float32Array(clean.plan.flatMap(([a, b, c, d]) => [(a - w / 2) / 100, ph(a, b), (b - h / 2) / 100, .0006, (c - w / 2) / 100, ph(c, d), (d - h / 2) / 100, .0006]))), pv = vao(line, [['aA', pl, 4, gl.FLOAT, 32, 0, 1], ['aB', pl, 4, gl.FLOAT, 32, 16, 1], ['aC', cb, 2, gl.FLOAT, 0, 0]]);
  let under = null; me.dig = async on => { const turn = me.turn = (me.turn || 0) + 1; trees.bare = on; me.look = me.look || [0, 0]; if (!on) { me.roots = null; return; } under = under || await window.ROOTS(kit, kit); if (turn === me.turn) me.roots = under; };
  me.on = p => bridges.on(p);
  me.say = (x, z) => { const water = me.touch && me.touch(x, z); if (water) return water; const bridge = bridges.say(x, z); if (bridge) return bridge; const tree = trees.on && trees.say(x, z); if (tree) return tree; const spot = !(me.houses && tops[Math.floor(z * 100 + h / 2) * w + Math.floor(x * 100 + w / 2)] > 0) && sq.say(x, z); if (spot) return spot; const i = Math.floor(z * 100 + h / 2) * w + Math.floor(x * 100 + w / 2), t = px.a[i * 4 + 2], roof = tops[i] > 0, m = (Z[i] + J.river).toFixed(1); return me.houses && roof ? `A house, ${Math.round(over[i] - Z[i])} m tall here.` : t === 255 ? `The Seine, ${m} m over the sea.` : t > 100 ? `Inside the cathedral's walls. Level at ${J.floor} m.` : t === 96 ? `Lawn or a planted bed, ${m} m over the sea.` : t > 50 ? `The square, ${m} m over the sea.` : `${m} m over the sea.`; };
  me.tags = [['West front', ...along(0, 0)], ['East end', ...along(J.long, 0)], ['Square', ...along(-75, 0)], ['Garden', ...along(...sq.garden)], ['Seine', ...at([1040, 560])], ['Seine', ...along(60, -95)]];
  me.above = () => { const p = along(38, 0); return { yaw: -.35, tilt: .95, far: 4.6, x: p[0], z: p[1], y: me.floor, lens: .31 }; };
  me.inside = fit => { const p = along(51.6, 0); return { yaw: Math.atan2(-ea, -eb), tilt: -Math.asin(5.46 / 30), far: .3 / fit, x: p[0], z: p[1], y: me.floor + .0726, lens: Math.min(.8, .52 * Math.max(1, fit)) }; };
  me.stand = fit => { const p = along(0, 0), away = 1.01, aim = .29;          // metres to the eye / 100: far enough for both towers, and still on the square; the eye 1.7 m up looks at the rose
    return { yaw: Math.atan2(-ea * .99 - eb * .12, -eb * .99 + ea * .12), tilt: Math.asin((.017 - aim) / away), far: away / fit, x: p[0], z: p[1], y: me.floor + aim, lens: Math.min(.72, .53 * Math.max(1, fit)) }; };
  me.garden = fit => { const p = along(176, 5); return { yaw: .75, tilt: .05, far: Math.min(.36, Math.max(.21, .2 * fit)) / fit, x: p[0], z: p[1], y: me.floor + .016, lens: Math.min(.62, .5 * Math.max(1, fit)) }; };          // before the fountain, the eye near 3 m up, the church's east end before it
  me.plain = (x, z) => { const u = x * 100 + w / 2 - .5, v = z * 100 + h / 2 - .5, i = Math.floor(u), j = Math.floor(v), f = u - i, e = v - j, n = j * w + i; return (Z[n] * (1 - f) + Z[n + 1] * f) * (1 - e) + (Z[n + w] * (1 - f) + Z[n + w + 1] * f) * e; };
  await window.POND(kit, me); await window.CHRISTMAS(kit, me); await kit.made();
  return me;
};
