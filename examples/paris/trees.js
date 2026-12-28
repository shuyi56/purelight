'use strict';
// The trees round the cathedral: placed and measured by trees.py, grown by trees.rs. A tree near by is drawn whole; further off, one card shows the picture of its kind from the nearest of 32 sides.
// The pictures are taken here, from the same grown tree, and hold place and wood or leaf, not light: each tree is lit where it stands.
window.TREES = async ({ gl, prog, tex, store, vao, FIELD, LIGHT, SUNLINE, common }, { w, h, Z, J }) => {
  const get = (f, as) => fetch(f).then(r => { if (!r.ok) throw Error(f); return r[as](); }), [grown, seats, T] = await Promise.all([get('grown.bin', 'arrayBuffer'), get('trees.bin', 'arrayBuffer'), get('trees.json', 'json')]);
  // the leaf calendar, share of the leaf that is up in the middle of each month. April to June: a plane at 41.6 north and 290 m (leaf area .35 bare, 2.76 full; Biogeosciences 22:2351, 2025), taken for Paris (inferred). Leaf fall in November: inferred. How much of it is yellow: guessed
  const UP = [0, 0, 0, .1, .75, 1, 1, 1, 1, .95, .45, 0], YELLOW = [0, 0, 0, 0, 0, 0, 0, 0, .05, .3, .8, 1];
  const AZ = 8, EL = [0, .42, .84, 1.26], CELL = 112, d = new DataView(grown), kinds = []; let at = 4;
  for (let k = 0; k < d.getUint32(0, true); k++) {
    const nl = d.getUint32(at, true), nc = d.getUint32(at + 4, true), H = d.getFloat32(at + 8, true), R = d.getFloat32(at + 12, true), bark = [16, 17, 18].map(i => d.getUint8(at + i) / 255); at += 20; const V = [], I = []; let leaf = 0, zmin = 1e9;
    const add = (p, n, u, v, rank) => { V.push(...p, ...n, u, v, rank); return V.length / 9 - 1; };
    for (let i = 0; i < nl; i++, at += 16) {     // a limb: four sides, wide enough to close at the joints
      const e = [0, 8].map(o => ({ p: [0, 2, 4].map(c => d.getInt16(at + o + c, true) / 100), r: d.getUint16(at + o + 6, true) / 1000 })), t = e[1].p.map((v, c) => v - e[0].p[c]), l = Math.hypot(...t) || 1, z = t.map(v => v / l), a = Math.abs(z[2]) < .9 ? [0, 0, 1] : [1, 0, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], n1 = (x => { const m = Math.hypot(...x); return x.map(v => v / m); })(cr(z, a)), n2 = cr(z, n1), first = V.length / 9;
      for (const q of e) for (let s = 0; s < 4; s++) { const [c, b] = [[1, 0], [0, 1], [-1, 0], [0, -1]][s], n = n1.map((v, i) => v * c + n2[i] * b); add(q.p.map((v, i) => v + n[i] * q.r), n, 9, q.r, 0); }
      for (let s = 0; s < 4; s++) { const t = (s + 1) % 4; I.push(first + s, first + t, first + 4 + s, first + 4 + s, first + t, first + 4 + t); }
    }
    const wood = I.length;
    for (let i = 0; i < nc; i++, at += 16) { const c = [0, 2, 4].map(o => d.getInt16(at + o, true) / 100), l = d.getUint16(at + 6, true) / 1000, b = d.getUint16(at + 8, true) / 1000, A = [10, 11, 12].map(o => d.getInt8(at + o) / 127), B = [13, 14, 15].map(o => d.getInt8(at + o) / 127), q = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => add(c.map((x, i) => x + A[i] * l * u + B[i] * b * v), [0, 0, 1], u, v, (i * .618034) % 1)); leaf += 4 * l * b * .45; zmin = Math.min(zmin, c[2]); I.push(q[0], q[1], q[2], q[2], q[1], q[3]); }
    const half = (H - zmin) / 2 * 1.05, r = R * 1.15; kinds.push({ H, R, bark, V, I, wood, ever: T.ever[k], form: [r, half, (H + zmin) / 2, leaf / (4 / 3 * Math.PI * r * r * half)] });          // the crown as an egg: half width, half height, middle, m2 of leaf in each m3
  }
  const s16 = new Uint16Array(seats), n = s16.length / 6, list = []; for (let i = 0; i < n; i++) { const [x, y, hh, r, k, sp] = s16.subarray(i * 6, i * 6 + 6), X = x / 40, Y = y / 40, K = kinds[k], foot = Z[Math.min(h - 1, Math.floor(Y)) * w + Math.min(w - 1, Math.floor(X))]; list.push({ x: (X - w / 2) / 100, z: (Y - h / 2) / 100, y: foot / 100, k, sp, h: hh / 100, r: r / 100, kh: hh / 100 / K.H, kr: r / 100 / K.R, turn: i * 2.39996 % 6.28318 }); }       // turned by the golden angle one after the other
  const data = new Float32Array(list.flatMap(t => [t.x, t.y, t.z, t.turn, t.kr, t.kh])), seat = store(data), where = kinds.map((_, k) => [list.findIndex(t => t.k === k), list.filter(t => t.k === k).length]);

  // the light in a crown. Leaves lie every way, so what one sends to the eye depends only on the angle between sun and eye (Ross 1981, bi-Lambertian leaves): .063 .092 .041 comes back from a green leaf, .033 .062 .011 goes through;
  // yellow .51 .328 .016 (USGS spectral library; all from the garden's table). A leaf is lit by what the leaf before it lets by: exp(-.5 x leaf area on the way), the garden's own law, with the crown an egg
  const CROWN = `uniform vec4 uForm;uniform vec2 uLeaf;uniform vec3 uBark;
float way(vec3 p,vec3 d){vec3 s=vec3(uForm.x,uForm.x,uForm.y),a=(p-vec3(0.,0.,uForm.z))/s,b=d/s;float A=dot(b,b),B=dot(a,b),C=min(dot(a,a)-1.,0.);return (-B+sqrt(max(B*B-A*C,0.)))/A;}
vec3 crown(vec3 p,vec3 n,float leaf,vec3 sun,vec3 eye,float open){float D=uForm.w*uLeaf.x*.5,T=exp(-D*way(p,sun)),S=.3+.7*exp(-D*way(p,vec3(0.,0.,1.)));vec3 day=dSun.rgb*T*open,sky=dSky.rgb*S;
 if(leaf<.5){return uBark*(day*max(dot(n,sun),0.)+sky*(.6+.4*n.z));}
 float c=clamp(dot(sun,eye),-1.,1.),b=3.14159-acos(c),q=sqrt(1.-c*c);vec3 R=mix(vec3(.063,.092,.041),vec3(.51,.328,.016),uLeaf.y),L=mix(vec3(.033,.062,.011),vec3(.47,.29,.01),uLeaf.y);
 return day*2./9.42478*(R*(q-b*cos(b))+L*(q+(3.14159-b)*cos(b)))+sky*.5*(R+L)+dWx.y*.5*S*(dSky.rgb+dSun.rgb*.5)*smoothstep(.45,1.,S);}
`, SHOOT = `bool gap(vec3 u,float up){if(u.x>5.)return false;if(u.z>=up)return true;vec2 q=vec2(fract((u.x*.5+.5)*4.)-.5,abs(u.y)-.5)/vec2(.36,.4);return dot(q,q)>1.;}`;   // a card is a shoot: four pairs of leaves that fill .45 of it, as the garden counts them
  const RAY = `uniform vec3 uSun;uniform sampler2D uAll;uniform float uCity;
${SUNLINE}vec3 turnIn(vec3 v,float a){float c=cos(a),s=sin(a);v=vec3(v.x,-v.z,v.y);return vec3(c*v.x+s*v.y,-s*v.x+c*v.y,v.z);}vec3 turnOut(vec3 v,float a){float c=cos(a),s=sin(a);v=vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);return vec3(v.x,v.z,-v.y);}
`;
  // 1. the pictures: place in the crown, then wood's own slope and whether it is leaf
  const shot = prog(`in vec3 aP,aN,aU;uniform vec3 uA,uB,uC;uniform vec4 uAt;uniform vec3 uBox;out vec3 vP,vN,vU;out float vA;void main(){vP=aP;vN=aN;vU=aU;vec3 p=aP-vec3(0.,0.,uBox.z);float dot_=uBox.y/float(${CELL - 8}),r=aU.x>5.?aU.y:9.;vA=min(1.,r/dot_);p+=aN*max(dot_-r,0.)*step(5.,aU.x);          // wood thinner than a dot is drawn a dot wide and as faint as it is thin
gl_Position=vec4(vec2(dot(p,uA)/uBox.x,dot(p,uB)/uBox.y)*uAt.zw+uAt.xy,-dot(p,uC)*.01,1.);}`,
    `in vec3 vP,vN,vU;in float vA;uniform float uUp;uniform vec3 uHalf;layout(location=0)out vec4 o;layout(location=1)out vec4 m;${SHOOT}void main(){if(gap(vU,uUp))discard;o=vec4(vP/uHalf*.5+.5,1.)*vA;m=vec4(normalize(vN)*.5+.5,vU.x>5.?0.:1.)*vA;}`);
  const card = prog(`${FIELD}${RAY}in vec2 aC;in vec4 aS;in vec2 aK;uniform mat4 uM;uniform vec3 uEye,uSize;uniform float uRow;uniform vec2 uNear;out vec2 vT;flat out vec3 vSun,vSee;out float vO;
void main(){vec3 mid=aS.xyz+vec3(0.,uSize.y*aK.y*.005,0.),e=uEye-mid;float far=length(e);if(far<uNear.x){gl_Position=vec4(2.,2.,2.,1.);return;}e/=far;vec3 l=turnIn(e,aS.w);float az=atan(l.y,l.x),el=asin(clamp(l.z,-1.,1.)),i=mod(floor(az/6.28318*${AZ}.+.5),${AZ}.),j=clamp(floor(el/.42+.5),0.,3.);
 float a=i*6.28318/${AZ}.,b=j*.42;vec3 right=vec3(-sin(a),cos(a),0.),up=vec3(-sin(b)*cos(a),-sin(b)*sin(a),cos(b));vec2 box=vec2(uSize.x*1.3,uSize.y*.5*cos(b)*1.06+uSize.x*1.3*sin(b));
 vec3 p=(right*aC.x*box.x+up*aC.y*box.y)*vec3(aK.xx,aK.y);p.z+=uSize.y*.5*aK.y;vec3 g=aS.xyz+turnOut(p,aS.w)*.01;vT=(vec2(i+j*${AZ}.,uRow)+.5+aC*${(.5 - 4 / CELL).toFixed(5)});vSun=normalize(turnIn(uSun,aS.w)/vec3(aK.xx,aK.y));vSee=normalize(l);vO=mix(1.,sunny(vec3(mid.x,g.y,mid.z)),uCity);gl_Position=uM*vec4(g,1.);}`,
  `${LIGHT}${CROWN}in vec2 vT;flat in vec3 vSun,vSee;in float vO;uniform highp sampler2D uP,uQ;uniform vec2 uGrid;uniform vec3 uHalf;uniform float uSoft;out vec4 o;void main(){vec2 q=vT/uGrid;vec4 a=texture(uP,q);float A=a.a;if(A<(uSoft>.5?.04:.25))discard;vec4 b=texture(uQ,q);vec3 p=(a.rgb/A*2.-1.)*uHalf;o=vec4(show(crown(p,normalize(b.rgb/A*2.-1.+1e-4),b.a/A,vSun,vSee,vO)),uSoft>.5?min(1.,A*1.6):1.);}`);
  // 2. the whole tree, near by
  const whole = prog(`${FIELD}${RAY}in vec3 aP,aN,aU;in vec4 aS;in vec2 aK;uniform mat4 uM;uniform vec3 uEye,uSize;uniform vec2 uNear;out vec3 vP,vN,vU;flat out vec3 vSun,vSee;out float vO;void main(){vec3 mid=aS.xyz+vec3(0.,uSize.y*aK.y*.005,0.);if(distance(mid,uEye)>=uNear.x){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 g=aS.xyz+turnOut(aP*vec3(aK.xx,aK.y),aS.w)*.01;vP=aP;vN=aN;vU=aU;vSun=normalize(turnIn(uSun,aS.w)/vec3(aK.xx,aK.y));vSee=normalize(turnIn(uEye-g,aS.w));vO=mix(1.,sunny(vec3(mid.x,g.y,mid.z)),uCity);gl_Position=uM*vec4(g,1.);}`,
  `${LIGHT}${CROWN}in vec3 vP,vN,vU;flat in vec3 vSun,vSee;in float vO;uniform float uUp;out vec4 o;${SHOOT}void main(){if(gap(vU,uUp))discard;o=vec4(show(crown(vP,normalize(vN),vU.x>5.?0.:1.,vSun,vSee,vO)),1.);}`);
  // 3. the shade on the ground: how much leaf the sun and the sky come through, on the picture of light the ground is drawn with
  const shade = prog(`${FIELD}uniform vec3 uSun;in vec2 aC;in vec4 aS;in vec2 aK;uniform vec4 uForm;out vec2 vP;flat out vec4 vS;flat out vec2 vK;void main(){float low=max(uSun.y,.08);vec2 d=uSun.xz/low,c=aS.xz+vec2(0.);float r=uForm.x*aK.x*.01,z=uForm.z*aK.y*.01,a=uForm.y*aK.y*.01;vec2 u=normalize(uSun.xz+1e-6),v=vec2(-u.y,u.x);float len=length(d);
 float n0=-(z+a)*len-r,n1=max(r,-(z-a)*len+r);vP=c+u*mix(n0,n1,aC.x*.5+.5)+v*aC.y*r;vS=aS;vK=aK;gl_Position=vec4(vP/uN*200.,0.,1.);}`,
  `${FIELD}uniform vec3 uSun;uniform vec4 uForm;uniform vec2 uLeaf;uniform sampler2D uAll;in vec2 vP;flat in vec4 vS;flat in vec2 vK;out vec4 o;float chord(vec3 a,vec3 b){float A=dot(b,b),B=dot(a,b),D=B*B-A*(dot(a,a)-1.);return D>0.?2.*sqrt(D)/A:0.;}
void main(){vec2 q=uvOf(vP);if(textureLod(uAll,q,0.).r-textureLod(uZ,q,0.).r>2.)discard;vec3 k=vec3(uForm.x*vK.x,uForm.y*vK.y,uForm.x*vK.x),a=(vec3(vP.x-vS.x,hAt(vP)-vS.y,vP.y-vS.z)*100.-vec3(0.,uForm.z*vK.y,0.))/k,s=normalize(vec3(uSun.x,max(uSun.y,.08),uSun.z));float D=uForm.w*uLeaf.x*.5/(vK.x*vK.y)*sqrt(vK.x*vK.y);o=vec4(exp(-D*chord(a,s/k)),1.-.6*(1.-exp(-D*chord(a,vec3(0.,1./k.y,0.)))),1.,1.);}`);

  const cols = AZ * EL.length, wide = cols * CELL, high = kinds.length * CELL, box = K => [K.R * 1.3, 0, K.H / 2], halfOf = K => [K.R * 1.6, K.R * 1.6, K.H * 1.1], F = 4, corner = store(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  const plate = () => tex(() => gl.texStorage2D(gl.TEXTURE_2D, F, gl.RGBA8, wide, high), gl.LINEAR), [pa, pb] = [plate(), plate()], frame = gl.createFramebuffer(), rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, wide, high);
  for (const t of [pa, pb]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pa, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, pb, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  kinds.forEach((K, k) => {
    const b = store(new Float32Array(K.V)), I = new Uint32Array(K.I), mesh = [['aP', b, 3, gl.FLOAT, 36, 0], ['aN', b, 3, gl.FLOAT, 36, 12], ['aU', b, 3, gl.FLOAT, 36, 24]], o = where[k][0] * 24, one = [['aS', seat, 4, gl.FLOAT, 24, o, 1], ['aK', seat, 2, gl.FLOAT, 24, o + 16, 1]], c = [['aC', corner, 2, gl.FLOAT, 0, 0]];
    K.n = I.length; K.shot = vao(shot, mesh, I); K.whole = vao(whole, [...mesh, ...one], I); K.card = vao(card, [...c, ...one]); K.shade = vao(shade, [...c, ...one]); K.V = K.I = null;
  });
  let taken = -1;
  const now = () => me.bare ? 0 : UP[me.month - 1], up = K => me.bare ? 0 : K.ever ? 1 : now(), leaf = K => [Math.max(up(K), .02), K.ever ? 0 : YELLOW[me.month - 1]];
  const take = () => {                        // a new set of pictures when the leaf has changed
    const want = me.bare ? -2 : now(); if (taken === want) return; taken = want; gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, wide, high); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(shot.p);
    kinds.forEach((K, k) => { gl.bindVertexArray(K.shot); gl.uniform1f(shot.u.uUp, up(K)); gl.uniform3fv(shot.u.uHalf, halfOf(K)); for (let j = 0; j < EL.length; j++) for (let i = 0; i < AZ; i++) {
      const a = i * 2 * Math.PI / AZ, b = EL[j], cb = Math.cos(b), sb = Math.sin(b), ca = Math.cos(a), sa = Math.sin(a), x = i + j * AZ; gl.uniform3f(shot.u.uA, -sa, ca, 0); gl.uniform3f(shot.u.uB, -sb * ca, -sb * sa, cb); gl.uniform3f(shot.u.uC, cb * ca, cb * sa, sb); gl.uniform3f(shot.u.uBox, K.R * 1.3, K.H * .5 * cb * 1.06 + K.R * 1.3 * sb, K.H / 2);
      gl.uniform4f(shot.u.uAt, (x + .5) / cols * 2 - 1, (k + .5) / kinds.length * 2 - 1, (1 - 8 / CELL) / cols, (1 - 8 / CELL) / kinds.length); gl.drawElements(gl.TRIANGLES, K.n, gl.UNSIGNED_INT, 0); } });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); for (const t of [pa, pb]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); }
  };
  const put = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  const me = { stand: list, count: n, on: true, month: 7, take };
  me.cast = (sun, all) => {                   // into the picture of light, while it is being made
    if (!me.on) return; common(shade, sun); gl.uniform1i(shade.u.uAll, 7); put(7, all); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); kinds.forEach((K, k) => { if (!where[k][1]) return; gl.uniform4fv(shade.u.uForm, K.form); gl.uniform2fv(shade.u.uLeaf, leaf(K)); gl.bindVertexArray(K.shade); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, where[k][1]); }); gl.disable(gl.BLEND);
  };
  me.draw = (sun, eye, quick, all, city) => {
    if (!me.on) return; const near = quick ? 0 : 1.1, look = (p, K, k) => { gl.uniform4fv(p.u.uForm, K.form); gl.uniform2fv(p.u.uLeaf, leaf(K)); gl.uniform3fv(p.u.uBark, K.bark); gl.uniform3f(p.u.uSize, K.R, K.H, 0); }, first = p => { common(p, sun); gl.uniform3fv(p.u.uEye, eye); gl.uniform2f(p.u.uNear, near, 0); gl.uniform1i(p.u.uAll, 7); gl.uniform1f(p.u.uCity, city ? 1 : 0); put(7, all); };
    first(card); gl.uniform1i(card.u.uP, 3); gl.uniform1i(card.u.uQ, 4); put(3, pa); put(4, pb); gl.uniform2f(card.u.uGrid, cols, kinds.length); gl.uniform1f(card.u.uSoft, quick ? 0 : 1); if (!quick) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    kinds.forEach((K, k) => { if (!where[k][1]) return; look(card, K); gl.uniform1f(card.u.uRow, k); gl.uniform3fv(card.u.uHalf, halfOf(K)); gl.bindVertexArray(K.card); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, where[k][1]); }); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (quick) return; const by = kinds.map(() => 0); for (const t of list) if (Math.hypot(t.x - eye[0], t.y - eye[1], t.z - eye[2]) < near + .2) by[t.k]++; if (!by.some(v => v)) return;
    first(whole); kinds.forEach((K, k) => { if (!by[k]) return; look(whole, K); gl.uniform1f(whole.u.uUp, up(K)); gl.bindVertexArray(K.whole); gl.drawElementsInstanced(gl.TRIANGLES, K.n, gl.UNSIGNED_INT, 0, where[k][1]); });
  };
  me.up = () => [now(), YELLOW[me.month - 1]];
  me.say = (x, z) => { let b = null, l = 9; for (const t of list) { const q = Math.hypot(t.x - x, t.z - z) * 100 / t.r; if (q < 1 && q < l) { l = q; b = t; } } if (!b) return ''; const s = T.species[b.sp]; return s ? `${/^[aeiou]/.test(s) ? 'An' : 'A'} ${s}, ${Math.round(b.h)} m tall.` : `A tree, ${Math.round(b.h)} m tall. The city's list does not name it.`; };
  return me;
};
