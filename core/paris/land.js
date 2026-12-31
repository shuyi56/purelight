'use strict';
// Miniature France: a height field cut out along its border. One unit is 100 km; x runs east, y up, z south.
{
const $ = i => document.getElementById(i), cv = $('c'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, stencil: true, powerPreference: 'high-performance' });
const BASE = .22;                                   // the plinth, in units (a drawing choice)
const V = { yaw: -.2, tilt: .86, far: 16, x: .35, z: .3, y: 0, lens: .31 }, HOME = { ...V };
const S = { look: 0, ex: 6, day: .84, hour: null, month: 7, only: 0, water: true };
let site = null, LIM = { tilt: [.12, 1.55], far: [1.1, 26], x: 6, z: 6 };          // the cathedral's ground, when it is what is shown (site.js)
const LAND = LIM, here = () => site || { w: W1, h: H1, Z, ex: S.ex, z: buf.z, s: buf.s, f: buf.f, top: 4810 };
const air = AIR(gl); let grain = .6, last = 0, was = false, stir = -1e9, rest = 0, D, Z, W1, H1, lut, busy = 0, dirtySun = true, glide = null;

const FIELD = `uniform highp sampler2D uZ;uniform vec2 uN;uniform float uEx;
vec2 uvOf(vec2 p){return p/uN*100.+.5;}
float hAt(vec2 p){return textureLod(uZ,uvOf(p),0.).r*uEx*1e-5;}`;            // metres to units, stretched
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
${DAYLIGHT}
`;
const LIGHT = `uniform vec3 uSun;uniform float uOpen;
${AIRLAW}
vec3 plainly(vec3 a,vec3 n,float sun,float sky){return a*(dSun.rgb*max(dot(n,uSun),0.)*sun+dayOn(n)*sky);}
// rain darkens what it wets, a wall about half as much as level ground; snow lies on what is less steep than 63 degrees and open to the sky
vec3 lit(vec3 a,vec3 n,float sun,float sky){if(dWx.x+dWx.y>0.){a=dayWet(a,dWx.x*mix(.3,1.,smoothstep(.2,.7,n.y)));a=mix(a,vec3(.86,.88,.9),dWx.y*smoothstep(.45,.8,n.y)*smoothstep(.15,.6,sky));}return plainly(a,n,sun,sky);}
vec3 show(vec3 c){c=dayAir(c);c=c*uOpen;c=c*(1.+c*.12)/(1.+c*.72);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;

// begun without waiting: all are made side by side while the page works on, and each is asked for its numbers when it is first drawn with (the cathedral test page's `later`)
const spare = gl && gl.getExtension('KHR_parallel_shader_compile'), begun = new Set();
function prog(v, f) {
  const p = gl.createProgram(), at = {}; let n = 0; for (const m of v.matchAll(/\bin\s+\w+\s+([\w\s,]+);/g)) for (const a of m[1].split(',')) { at[a.trim()] = n; gl.bindAttribLocation(p, n++, a.trim()); }
  const s = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, x]) => { const o = gl.createShader(t); gl.shaderSource(o, HEAD + 'uniform int uNil;' + x); gl.compileShader(o); gl.attachShader(p, o); return o; }); gl.linkProgram(p); begun.add(p);
  return { p, at, get u() {
    begun.delete(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(s.map(o => gl.getShaderInfoLog(o) || '').join('') || gl.getProgramInfoLog(p)); for (const o of s) gl.deleteShader(o);
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    Object.defineProperty(this, 'u', { value: u }); return u; } };
}
// when every program begun so far is made; a browser that cannot say so is not asked
const made_ = async () => { if (spare) for (const p of [...begun]) while (gl.isProgram(p) && !gl.isContextLost() && !gl.getProgramParameter(p, spare.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 12)); };
const tex = (set, f, wrap = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); set(); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; };
const put = (at, t) => { gl.activeTexture(gl.TEXTURE0 + at); gl.bindTexture(gl.TEXTURE_2D, t); };
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };

// ---------- the picture's programs
const land = prog(`${FIELD}in vec2 aP;uniform mat4 uM;out vec2 vP;out vec3 vW;void main(){vP=aP;vW=vec3(aP.x,hAt(aP),aP.y);gl_Position=uM*vec4(vW,1.);}`,
`${FIELD}${LIGHT}in vec2 vP;in vec3 vW;uniform sampler2D uG,uR,uL,uS,uT;uniform bool uCast;uniform int uLook;uniform float uOnly;uniform vec4 uBox;out vec4 o;
void main(){vec2 q=uvOf(vP),n2=uN*2.,t=1./n2;
 float in_=0.;vec2 g=q*n2-.5,f=fract(g);ivec2 i=ivec2(floor(g)),m=ivec2(n2)-1;
 vec4 r[4];for(int k=0;k<4;k++)r[k]=texelFetch(uR,clamp(i+ivec2(k&1,k>>1),ivec2(0),m),0);
 in_=mix(mix(r[0].g,r[1].g,f.x),mix(r[2].g,r[3].g,f.x),f.y);if(in_<128./255.)discard;
 float e=.01;vec3 n=normalize(vec3(hAt(vP-vec2(e,0.))-hAt(vP+vec2(e,0.)),2.*e,hAt(vP-vec2(0.,e))-hAt(vP+vec2(0.,e))));
 vec3 a;
 if(uLook==0||uLook==3)a=pow(texture(uG,q).rgb,vec3(2.2))*2.3;
 else if(uLook==2)a=vec3(.62);
 else{a=vec3(0.);for(int k=0;k<4;k++){int id=int(r[k].r*255.+.5)+256*int(r[k].b*255.+.5);vec4 c=texelFetch(uL,ivec2(id,0),0);vec3 b=pow(c.rgb,vec3(2.2));
   bool here=c.a>.5&&vP.x>uBox.x&&vP.x<uBox.z&&vP.y>uBox.y&&vP.y<uBox.w;
   b=mix(b,here?vec3(.86,.62,.27):vec3(dot(b,vec3(.2,.7,.1)))*.35+.18,uOnly);
   a+=b*((k&1)==1?f.x:1.-f.x)*((k>>1)==1?f.y:1.-f.y);}a*=.8;}
 vec2 s=texture(uS,q).rg;o=vec4(show(lit(a,n,s.r,s.g)),1.);if(uCast)o.rgb*=1.-texture(uT,q).a;}`);
const river = prog(`${FIELD}in vec4 aA,aB;in vec2 aC;uniform mat4 uM;uniform vec2 uPx;uniform float uWide,uFine;out float vA;out vec2 vP;out float vSide;
void main(){vec4 a=mix(aA,aB,aC.x);vec2 d=normalize(aB.xy-aA.xy+1e-9);vec3 w=vec3(a.x,hAt(a.xy),a.y);vec4 c=uM*vec4(w,1.),c2=uM*vec4(w+vec3(d.x,0.,d.y)*.01,1.);
 float wide=sqrt(pow(10.,a.z))*uWide,px=wide*uPx.y/c.w;vec2 s=normalize((c2.xy/c2.w-c.xy/c.w)*vec2(uPx.x,1.)+1e-9);
 float full=max(px,1.5),at=px/uFine;vA=clamp(at/1.1,.42,1.)*(max(at,1.5)*uFine/full);vSide=aC.y;vP=a.xy;
 c.xy+=vec2(-s.y/uPx.x,s.x)*aC.y*full/uPx.y*c.w;c.z-=.0025*c.w*(6./c.w);gl_Position=c;if(aB.w>.5)gl_Position=vec4(2.,2.,2.,1.);}`,
`${FIELD}${LIGHT}in float vA,vSide;in vec2 vP;uniform sampler2D uS,uR;uniform vec3 uCol;out vec4 o;void main(){vec2 q=uvOf(vP);if(texelFetch(uR,ivec2(q*uN*2.),0).g<.5)discard;vec2 s=texture(uS,q).rg;
 o=vec4(show(lit(uCol,vec3(0.,1.,0.),s.r,s.g)),vA*smoothstep(1.,.7,abs(vSide)));}`);
const wall = prog(`${FIELD}in vec3 aW;in vec2 aN;uniform mat4 uM;uniform vec3 uSun;uniform float uFlat;out vec3 vN;void main(){float y=mix(-${BASE},max(hAt(aW.xy),0.),aW.z);vec3 w=vec3(aW.x,y,aW.y);
 if(uFlat>.5){w-=uSun/uSun.y*(y+${BASE});}vN=vec3(aN.x,0.,aN.y);gl_Position=uM*vec4(w,1.);}`,
`${LIGHT}in vec3 vN;uniform float uFlat;out vec4 o;void main(){o=uFlat>.5?vec4(0.,0.,0.,.22):vec4(show(lit(vec3(.5),normalize(vN),1.,.75)),1.);}`);
// a plant stands for many: one tree for 9 km2 of wood, one plot for 4 km2 of vines (plants.py). Its colour is the ground's own from space, that month, at its foot
const plant = prog(`${FIELD}in vec3 aV,aO;in vec4 aI;uniform mat4 uM;uniform sampler2D uG,uK,uS;uniform int uKind;uniform vec3 uSize,uSun;uniform float uFlat;out vec3 vN,vC;out vec2 vS;out float vU;
void main(){vec2 p=(aI.xy/20.-uN*.5)/100.,q=uvOf(p),b;vec3 w,n=aO;float side=aI.w/2000.;
 if(uKind==4){b=aV.xz*side*.94;}else if(uKind==2){float t=aI.w*.0628318;mat2 r=mat2(cos(t),sin(t),-sin(t),cos(t));b=r*(aV.xz*uSize.xz);n.xz=r*n.xz;}else b=aV.xz*uSize.xz;
 bool each=uKind==4||uKind==2;float y=aV.y*uSize.y,g=hAt(each?p+b:p);
 if(uFlat>.5){vec2 away=-uSun.xz/max(uSun.y,.2)*uSize.y*.55;float along=dot(normalize(away),aV.xz);vec2 e=aV.xz*uSize.x+away*(.5+.5*along);w=vec3(p.x+e.x,hAt(p+e),p.y+e.y);}
 else w=vec3(p.x+b.x,g+y,p.y+b.y);
 vec2 k8=uN*2./16.;vC=pow((uKind==4?textureLod(uG,q,3.):textureLod(uK,vec2(q.x*k8.x/ceil(k8.x),(clamp(q.y*k8.y,.5,ceil(k8.y)-.5)/ceil(k8.y)+float(uKind))/4.),0.)).rgb,vec3(2.2))*2.3;vS=texture(uS,q).rg;vN=normalize(n*vec3(1.,uKind<2?.75:1.,1.));vU=clamp(aV.y,0.,1.);
 gl_Position=uM*vec4(w,1.);if(uFlat>.5)gl_Position.z-=.004;}`,
`${LIGHT}in vec3 vN,vC;in vec2 vS;in float vU;uniform float uFlat,uGain;uniform int uKind;out vec4 o;void main(){if(uFlat>.5){o=vec4(0.,0.,0.,.34*vS.r);return;}
 float low=uKind==4?1.:mix(.55,1.,vU);o=vec4(show(lit(vC*uGain,normalize(vN),vS.r,vS.g*low)),1.);}`);
// one look at the sun and the sky from every kilometre; made again only when the sun or the stretch changes
const seen = prog(`in vec2 aP;out vec2 q;void main(){q=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`,
`${FIELD}uniform vec3 uSun;uniform float uTop;in vec2 q;out vec4 o;void main(){vec2 p=(q-.5)*uN/100.;float h=hAt(p)+.0008;
 vec2 d=normalize(uSun.xz);float rise=uSun.y/length(uSun.xz),sun=1.,end=min((uTop-h)/rise,4.),s=.012;
 for(int i=0;i<90+uNil&&s<end;i++){sun=min(sun,.5+(h+s*rise-hAt(p+d*s))/(s*.05+.004));s+=max(.01,s*.035);}
 float sky=0.;for(int k=0;k<8;k++){float a=float(k)*.7854+.3;vec2 e=vec2(cos(a),sin(a));float t=0.;for(int j=0;j<9;j++){float r=.012*pow(1.6,float(j));t=max(t,(hAt(p+e*r)-h)/r);}sky+=1.-t*t/(1.+t*t);}
 o=vec4(clamp(sun,0.,1.),sky/8.,1.,1.);}`);

let buf = {};
function vao(p, list, index) {
  const v = gl.createVertexArray(); gl.bindVertexArray(v);
  for (const [name, b, n, type, stride, at, div] of list) { const l = p.at[name]; if (l === undefined) continue; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, type, type === gl.UNSIGNED_BYTE, stride, at); gl.vertexAttribDivisor(l, div || 0); }
  if (index) { const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); }
  gl.bindVertexArray(null); return v;
}
const store = a => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); return b; };

async function pixels(url) {           // exact bytes: no colour management, no premultiplied alpha
  const b = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const t = tex(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, b), gl.NEAREST), f = gl.createFramebuffer(), a = new Uint8Array(b.width * b.height * 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.readPixels(0, 0, b.width, b.height, gl.RGBA, gl.UNSIGNED_BYTE, a); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f);
  return { t, a, w: b.width, h: b.height };
}

// ---------- plants' shapes: one unit wide or tall, stretched where they are drawn
function shapes() {
  const ball = (fine => {               // a ball of 20 or 80 faces, standing on the ground
    const t = (1 + 5 ** .5) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(a => a.map(x => x / Math.hypot(1, t)));
    let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map(a => a.map(i => v[i]));
    const mid = (a, b) => { const m = a.map((x, i) => x + b[i]), l = Math.hypot(...m); return m.map(x => x / l); }; if (fine) f = f.flatMap(([a, b, c]) => { const p = mid(a, b), q = mid(b, c), r = mid(c, a); return [[a, p, r], [b, q, p], [c, r, q], [p, q, r]]; });
    return f.flat().flatMap(p => [p[0], .56 + p[1] * .44, p[2], ...p]);
  });
  const cone = (m_, tiers) => { const cone = []; for (const [r, a, b] of tiers) for (let i = 0; i < m_; i++) { const P = k => { const t = k * Math.PI * 2 / m_; return [Math.cos(t), Math.sin(t)]; }, p = P(i), q = P(i + 1), m = P(i + .5); cone.push(p[0] * r, a, p[1] * r, p[0], .4, p[1], 0, b, 0, m[0], .4, m[1], q[0] * r, a, q[1] * r, q[0], .4, q[1]); } return cone; };
  const box = (x0, x1, z0, z1, o) => { const f = (n, ...q) => { for (const k of [0, 1, 2, 0, 2, 3]) o.push(...q[k], ...n); }; f([0, 1, 0], [x0, 1, z0], [x0, 1, z1], [x1, 1, z1], [x1, 1, z0]); f([-1, 0, 0], [x0, 0, z0], [x0, 0, z1], [x0, 1, z1], [x0, 1, z0]); f([1, 0, 0], [x1, 0, z0], [x1, 1, z0], [x1, 1, z1], [x1, 0, z1]); f([0, 0, -1], [x0, 0, z0], [x0, 1, z0], [x1, 1, z0], [x1, 0, z0]); f([0, 0, 1], [x0, 0, z1], [x1, 0, z1], [x1, 1, z1], [x0, 1, z1]); return o; };
  const vine = []; for (let k = -1.5; k < 2; k++) box(-.48, .48, k * .25 - .06, k * .25 + .06, vine); const field = box(-.5, .5, -.5, .5, []);
  const disc = []; for (let i = 0; i < 10; i++) { const P = k => [Math.cos(k * Math.PI / 5), 0, Math.sin(k * Math.PI / 5), 0, 1, 0]; disc.push(0, 0, 0, 0, 1, 0, ...P(i), ...P(i + 1)); }
  const round = ball(true), rough = ball(false); return [round, cone(8, [[1, .12, .62], [.7, .42, 1]]), vine, round, field, disc, rough, cone(5, [[1, .1, 1]])].map(a => ({ b: store(new Float32Array(a)), n: a.length / 6 }));
}
//            across, height, across (units of 100 km); a tree is as wide as the wood it stands for, and as tall for its width as an oak or a spruce (heights inferred)
const SIZE = [[.0169, .046, .0169], [.0145, .062, .0145], [.02, .0055, .02], [.0113, .022, .0113], [1, .004, 1]], GAIN = [1.3, 1.3, 1.1, 1.2, 1.12];
const months = [];
function month(m) {                    // fetched the first time it is wanted; until it is here the last one stays
  if (!months[m]) months[m] = Promise.all(['month', 'kinds'].map(f => pixels(`${f}-${String(m).padStart(2, '0')}.webp`))).then(([p, k]) => { gl.bindTexture(gl.TEXTURE_2D, k.t); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); k.a = null; gl.bindTexture(gl.TEXTURE_2D, p.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); p.a = null; return [p.t, k.t]; }, e => { months[m] = null; throw e; });
  return months[m].then(t => { if (S.month === m) { [buf.g, buf.k] = t; ask(); } });
}

async function start() {
  const HEAVY = !matchMedia('(pointer: coarse)').matches; OPENING.files({ ...FILES, ...Object.fromEntries(['month', 'kinds'].map((f, i) => [`${f}-${String(S.month).padStart(2, '0')}.webp`, [255000, 5000][i]])) }); OPENING.counts(.7); OPENING.offer(20000);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const [land_, hi, ro, pl, rv] = await Promise.all([fetch('land.json').then(r => r.json()), pixels('height.webp'), pixels('rock.webp'), bytes('plants.bin'), bytes('rivers.bin')]);
  D = land_; W1 = hi.w; H1 = hi.h; Z = new Float32Array(W1 * H1); for (let i = 0; i < Z.length; i++) { const v = hi.a[i * 4] * 256 + hi.a[i * 4 + 1]; Z[i] = v ? v - 100 : 0; }
  gl.deleteTexture(hi.t); buf.rock = ro;
  buf.z = tex(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, W1, H1, 0, gl.RED, gl.FLOAT, Z), gl.LINEAR);
  lut = new Uint8Array(512 * 4); D.rocks.forEach((r, i) => { const c = parseInt((r[0] || '#888888').slice(1), 16); lut.set([c >> 16, c >> 8 & 255, c & 255, r[1] === 'limestone' && r[2] === 33.9 && r[3] === 56 ? 255 : 0], i * 4); });
  buf.l = tex(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 512, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, lut), gl.NEAREST);
  buf.s = tex(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W1, H1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null), gl.LINEAR); buf.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, buf.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, buf.s, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  // the land: a point a kilometre, only squares that touch it
  const P = new Float32Array(W1 * H1 * 2), I = new Uint32Array(W1 * H1 * 6); let n = 0;
  for (let y = 0; y < H1; y++) for (let x = 0; x < W1; x++) {
    const i = y * W1 + x; P[i * 2] = (x + .5 - W1 / 2) / 100; P[i * 2 + 1] = (y + .5 - H1 / 2) / 100;
    if (x + 1 < W1 && y + 1 < H1) { let in_ = false; for (let b = 1; b < 3 && !in_; b++) for (let a = 1; a < 3; a++) if (ro.a[((y * 2 + b) * ro.w + x * 2 + a) * 4 + 1] > 118) in_ = true; if (in_) { I.set([i, i + W1, i + 1, i + 1, i + W1, i + W1 + 1], n); n += 6; } }
  }
  const pb = store(P); buf.land = vao(land, [['aP', pb, 2, gl.FLOAT, 0, 0]], I.subarray(0, n)); buf.n = n;
  // and a point every 3 km, for the time it is being moved
  const J = new Uint32Array(n); let m3 = 0; const wet = new Uint8Array(W1 * H1); for (let i = 0; i < n; i += 6) { const p = I[i], x = p % W1, y = (p - x) / W1; wet[(y - y % 3) * W1 + x - x % 3] = 1; }
  for (let y = 0; y + 3 < H1; y += 3) for (let x = 0; x + 3 < W1; x += 3) { const i = y * W1 + x; if (wet[i]) { J.set([i, i + 3 * W1, i + 3, i + 3, i + 3 * W1, i + 3 * W1 + 3], m3); m3 += 6; } }
  buf.rough = vao(land, [['aP', pb, 2, gl.FLOAT, 0, 0]], J.subarray(0, m3)); buf.rough_n = m3;
  // the cut edge
  const w = []; for (const r of D.rings) {
    const m = r.length / 2, p = [], N = [], at = [0]; let A = 0;
    for (let i = 0; i < m; i++) p.push([(r[i * 2] / 40 - W1 / 2) / 100, (r[i * 2 + 1] / 40 - H1 / 2) / 100]);
    for (let i = 0; i < m; i++) { const a = p[i], b = p[(i + 1) % m]; A += a[0] * b[1] - b[0] * a[1]; at.push(at[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    for (let i = 0; i < m; i++) {        // the side's direction is that of the border over 3 km to either hand
      let a = i, b = i, s = 0; while (s < .03 && i - a < m / 3) { a--; s += at[(a + m) % m + 1] - at[(a + m) % m]; } s = 0; while (s < .03 && b - i < m / 3) { s += at[b % m + 1] - at[b % m]; b++; }
      const q = p[(a + m) % m], t = p[b % m], l = (Math.hypot(t[0] - q[0], t[1] - q[1]) || 1) * Math.sign(A); N.push([(t[1] - q[1]) / l, (q[0] - t[0]) / l]);
    }
    for (let i = 0; i < m; i++) { const k = (i + 1) % m; for (const [g, t] of [[i, 0], [k, 0], [i, 1], [i, 1], [k, 0], [k, 1]]) w.push(...p[g], t, ...N[g]); }
  }
  const wb = store(new Float32Array(w)); buf.wall = vao(wall, [['aW', wb, 3, gl.FLOAT, 20, 0], ['aN', wb, 2, gl.FLOAT, 20, 12]]); buf.wn = w.length / 5;
  // rivers: one ribbon a step
  const q = new Int16Array(rv), R = new Float32Array(q.length); for (let i = 0; i < q.length; i += 4) { R[i] = (q[i] / 20 - W1 / 2) / 100; R[i + 1] = (q[i + 1] / 20 - H1 / 2) / 100; R[i + 2] = q[i + 2] / 1000; R[i + 3] = q[i + 3]; }
  const rb = store(R), cb = store(new Float32Array([0, -1, 1, -1, 0, 1, 1, 1])); buf.river = vao(river, [['aA', rb, 4, gl.FLOAT, 16, 0, 1], ['aB', rb, 4, gl.FLOAT, 16, 16, 1], ['aC', cb, 2, gl.FLOAT, 0, 0]]); buf.rn = q.length / 4 - 1;
  { // plants, kind by kind, as plants.py wrote them
    const every = new Int16Array(pl), a = every.filter((_, i) => { const j = i - i % 4; return !CITY.under([(every[j] / 20 - W1 / 2) / 100, (every[j + 1] / 20 - H1 / 2) / 100], every[j + 2] === 4 ? every[j + 3] / 4000 : .02); }), b = store(a), form = shapes(); buf.plants = []; let i = 0;
    while (i < a.length) { const k = a[i + 2]; let e = i; while (e < a.length && a[e + 2] === k) e += 4; const set = f => vao(plant, [['aV', f.b, 3, gl.FLOAT, 24, 0], ['aO', f.b, 3, gl.FLOAT, 24, 12], ['aI', b, 4, gl.SHORT, 8, i * 2, 1]]); buf.plants.push({ k, n: (e - i) / 4, v: set(form[k]), m: form[k].n, s: k === 4 || k === 2 ? null : set(form[5]), sm: form[5].n }); i = e; }
    const spare = buf.plants.map((p, j) => ({ k: p.k, a: a.subarray(buf.plants.slice(0, j).reduce((t, q) => t + q.n, 0) * 4).subarray(0, p.n * 4) })), top = store(new Float32Array([[-.5, -.5], [-.5, .5], [.5, .5], [-.5, -.5], [.5, .5], [.5, -.5]].flatMap(([x, z]) => [x, 1, z, 0, 1, 0]))), corners = store(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); corners.river = cb;
    buf.swift = window.SWIFT({ gl, prog, store, vao, tex, FIELD, LIGHT, common, put }, { plants: spare, rivers: R, W: W1, H: H1, SIZE, GAIN, plant, river, form: { spire: form[7], vine: form[2], field: form[4], top: { b: top, n: 6 } }, corners });
  }
  await Promise.all([month(S.month), made_()]);
  buf.quad = vao(seen, [['aP', store(new Float32Array([-1, -1, 3, -1, -1, 3])), 2, gl.FLOAT, 0, 0]]);
  names(); $('read').textContent = 'Tap the land for its height and rock.';
  // Paris, its church and what stands inside it, each set up while the cover lies over the page; then one picture of each place, moving and at rest, for a card makes much of its work at the first picture. A tablet sets the inside up when one goes in: its memory is small
  const O = OPENING, tell_ = (t, n) => { if (!O.skipped) O.say(t, n); }; try {
    await CITY.load(); O.still(); tell_('Building Paris', .74); await made.raise(); tell_('Building the cathedral', .82); if (HEAVY) await made.enter(); tell_('First pictures', .9);
    if (!O.skipped && !site && !glide) { const keep = { ...V }, seen_ = [made.above(), made.stand(fit), ...(HEAVY ? [made.inside(fit)] : [])]; CITY.on(made); for (const [i, v] of seen_.entries()) { Object.assign(V, v); await firstly(); tell_('', .92 + i * .025); } CITY.off(); Object.assign(V, keep); }
  } catch (e) { console.error('Paris', e); }
  if (!O.skipped) { await firstly(); O.say('Ready', 1); O.lift(); } ask(); if (location.hash === '#paris') CITY.go(); setTimeout(() => EARLY(LATER), 1500);
}

// ---------- sun, eye, places
const dateNow = () => S.date || [2026, S.month, 15];
function clock() {
  // over Paris: the hours are the city's own clocks', and the sun rises and sets when it does (sky.js)
  if (site) { const { rise, set } = SKY.day(dateNow()).sun, mid = (rise + set) / 2, half = (set - rise) / 2; if (S.hour !== null && (S.hour < rise || S.hour > set)) return { hr: S.hour, night: true }; if (S.hour !== null) S.day = Math.min(1, Math.max(0, ((S.hour - mid) / (half * .9) + 1) / 2)); return { hr: mid + (S.day * 2 - 1) * half * .9 }; }                       // the month's middle day at 46.5 degrees north: the sun's height over the equator, and half the day in hours
  const la = (site ? 48.85 : 46.5) * Math.PI / 180, de = 23.44 * Math.PI / 180 * Math.sin(2 * Math.PI * (30.4 * (S.month - .5) - 80) / 365), half = Math.acos(-Math.tan(la) * Math.tan(de)) * 12 / Math.PI; if (site && S.hour !== null && Math.abs(S.hour - 12) > half) return { la, de: -de, hr: (S.hour + 12) % 24, night: true };         /* the full moon, opposite the sun */ if (S.hour !== null) S.day = Math.min(1, Math.max(0, ((S.hour - 12) / (half * .9) + 1) / 2)); return { la, de, hr: 12 + (S.day * 2 - 1) * half * .9 };
}
function sunDir() {
  if (air.noel && air.moon) return air.moon;
  // by night the moon lights the city if it is up, as bright as its phase; the town's own glow does the rest (GUESSED: .12 of a full moon's share), and all of it when the moon is down
  if (site) { const { hr, night } = clock(), q = SKY.at(SKY.when(dateNow(), hr)), m = q.moon, low = v => { const y = Math.max(v[1], .05), k = Math.hypot(v[0], y, v[2]); return [v[0] / k, y / k, v[2] / k]; }; air.hangs = q; if (!night) { air.shine = 1; return low(q.sun); } const f = q.glow * Math.min(1, Math.max(0, (m[1] - .05) / .12)); air.shine = f / (f + .12); if (m[1] > .05 && f > .004) return low(m); const k = Math.hypot(q.sun[0], q.sun[2]) || 1; return [q.sun[0] / k * .954, .3, q.sun[2] / k * .954]; }
  air.hangs = null; air.shine = 1; const { la, de, hr } = clock(), t = (hr - 12) / 12 * Math.PI, x = -Math.sin(t) * Math.cos(de), y = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(t), z = Math.sin(la) * Math.cos(de) * Math.cos(t) - Math.cos(la) * Math.sin(de), l = Math.hypot(x, y, z); return [x / l, Math.max(y / l, .05), z / l];
}
const hAt = (x, z) => { const { w, h, Z, roots } = here(); if (roots) return 0; const u = Math.round(x * 100 + w / 2 - .5), v = Math.round(z * 100 + h / 2 - .5); return u < 0 || v < 0 || u >= w || v >= h ? 0 : Z[v * w + u]; };
let M, eye, fit = 1;
function camera() {
  const H = cv.clientHeight, top = 76, foot = $('panel').getBoundingClientRect().top, open = Math.max(.3, (foot - top) / H), shift = 1 - (top + foot) / H;
  const a = cv.width / cv.height, f = 1 / Math.tan(V.lens), far = V.far * (fit = Math.max(.78 / open, 1.5 / a)), ct = Math.cos(V.tilt), st = Math.sin(V.tilt), cy = Math.cos(V.yaw), sy = Math.sin(V.yaw);
  eye = [V.x + sy * ct * far, V.y + st * far, V.z + cy * ct * far]; if (site && !(FOOT.on && FOOT.ready)) eye[1] = Math.max(eye[1], hAt(eye[0], eye[2]) / 100 + .016); const F = [-sy * ct, -st, -cy * ct], R = [cy, 0, -sy], U = [-sy * st, ct, -cy * st], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const view = new Float32Array([R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -dot(R, eye), -dot(U, eye), dot(F, eye), 1]), n = site ? FOOT.on && FOOT.near_ || Math.max(.004, far * .02) : Math.max(.05, far * .1), g = site ? far * 2 + 25 : far * 4;
  M = mul(new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, -shift, (g + n) / (n - g), -1, 0, 0, 2 * g * n / (n - g), 0]), view); M.f = f; M.a = a; M.shift = shift; M.R = R; M.U = U; M.F = F;
}
const lambert = (() => {                // longitude, latitude to the grid of the French survey (Lambert-93)
  const e = .0818191910428158, r = Math.PI / 180, m = p => Math.cos(p) / Math.sqrt(1 - (e * Math.sin(p)) ** 2), t = p => Math.tan(Math.PI / 4 - p / 2) / ((1 - e * Math.sin(p)) / (1 + e * Math.sin(p))) ** (e / 2), a = 44 * r, b = 49 * r, n = Math.log(m(a) / m(b)) / Math.log(t(a) / t(b)), F = m(a) / (n * t(a) ** n), R = 6378137, r0 = R * F * t(46.5 * r) ** n;
  return (lo, la) => { const q = R * F * t(la * r) ** n, h = n * (lo - 3) * r; return [700000 + q * Math.sin(h), 6600000 + r0 - q * Math.cos(h)]; };
})();
const place = (lo, la) => { const [x, y] = lambert(lo, la); return [(x - D.ox) / 1e5 - W1 / 200, (D.oy - y) / 1e5 - H1 / 200]; };
const TAGS = [['Paris', 2.35, 48.857], ['Mont Blanc', 6.865, 45.833], ['Massif Central', 2.81, 45.53], ['Pyrenees', .14, 42.94], ['Vosges', 7.1, 47.9], ['Brittany', -3.2, 48.25], ['Corsica', 9.1, 42.2], ['Loire', .2, 47.33], ['Seine', 1.1, 49.32], ['Garonne', .55, 44.2], ['Rhône', 4.75, 44.5], ['Rhine', 7.77, 48.55], ['Jura', 6.0, 46.6]];
let tags = [];
function names() { tags = TAGS.map(([t, lo, la]) => { const s = document.createElement('span'); s.textContent = t; $('names').append(s); return { s, p: place(lo, la), in_: false }; }); }
function lay() {
  const on = $('tags').checked, w = cv.clientWidth, h = cv.clientHeight, top = $('panel').getBoundingClientRect().top, used = [];
  for (const { s, p, in_ } of tags) {
    const y = hAt(...p) * here().ex * 1e-5 + (s.textContent === 'Paris' && CITY.ready && S.look === 0 ? .11 : 0), c = [0, 1, 3].map(k => M[k] * p[0] + M[4 + k] * y + M[8 + k] * p[1] + M[12 + k]), x = (c[0] / c[2] + 1) / 2 * w, v = (1 - c[1] / c[2]) / 2 * h;
    const ok = on && in_ === !!site && c[2] > 0 && x > 4 && x < w - 60 && v > 70 && v < top - 10 && !used.some(u => Math.abs(u[1] - v) < 18 && Math.abs(u[0] - x) < 92); s.style.visibility = ok ? '' : 'hidden'; if (ok) { used.push([x, v]); s.style.transform = `translate(${x + 8}px,${v - 10}px)`; }
  }
}

// ---------- drawing, only when something has changed
function common(p, sun) { gl.useProgram(p.p); const f = here(); gl.uniform2f(p.u.uN, f.w, f.h); gl.uniform1f(p.u.uEx, f.ex); gl.uniform1i(p.u.uZ, 0); put(0, f.z); if (p.u.uSun) gl.uniform3fv(p.u.uSun, sun); if (p.u.uM) gl.uniformMatrix4fv(p.u.uM, false, M); if (p.u.uOpen) gl.uniform1f(p.u.uOpen, 1.25 * (f.open || 1)); if (p.u.uS) { gl.uniform1i(p.u.uS, 1); put(1, f.s); } if (p.u.uR) { gl.uniform1i(p.u.uR, 2); put(2, buf.rock.t); } }
// at rest the edges are smoothed, four samples a dot, in a frame of our own; while the view moves they are not, for that cost a third of the time
let soft = null, plain = false, room = 1e6;
let same = false, turns = 0;
const priced = (area, most, t) => { const c = t / Math.min(room, area * most * most); cost = cost ? Math.min(c, cost * 1.5) : c; };
const grow = (area, most, t0) => { const full = room >= area * most * most; if (full) { if (same && ++turns % 5) return; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); const t = performance.now() - t0; priced(area, most, t); same = t < (same ? 45 : 30); if (t > 400 && room > 1e6) room = Math.max(1e6, area * most * most / 4); return; } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); const t = performance.now() - t0; priced(area, most, t); same = false; if (t * 3 < 200) { room *= 4; clearTimeout(rest); rest = setTimeout(ask, 30); } };
// every picture is drawn beside the canvas and then laid over it: one place for the moving picture, one for that at rest. `t`: what it came to
const frames = {}; let glow = null, water = null, shown = null, laid = 0, paper = null;
const drop = s => { gl.deleteFramebuffer(s.f); gl.deleteFramebuffer(s.g); s.r.forEach(b => gl.deleteRenderbuffer(b)); if (shown && shown.t === s.t) s.r = [], frames.left = s.t; else gl.deleteTexture(s.t); };
function smooth(w, h, quick) {
  if (plain) return; const kind_ = quick ? 'moving' : 'resting'; soft = frames[kind_];
  if (!soft || soft.w !== w || soft.h !== h) {
    if (soft) drop(soft); if (frames.left && !(shown && shown.t === frames.left)) { gl.deleteTexture(frames.left); frames.left = null; }
    soft = frames[kind_] = { w, h, f: gl.createFramebuffer(), g: gl.createFramebuffer(), t: gl.createTexture(), r: [gl.createRenderbuffer(), gl.createRenderbuffer()] };
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, soft.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, soft.g); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, soft.t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, soft.f);
    [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH24_STENCIL8, gl.DEPTH_STENCIL_ATTACHMENT]].forEach(([kind, at], i) => { gl.bindRenderbuffer(gl.RENDERBUFFER, soft.r[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, kind, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, soft.r[i]); });
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { plain = true; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return; }
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, soft.f);
}
// a: how much of the new picture is there, over the one before
function lay_over(t, before, a) {
  paper = paper || prog('in vec2 aP;out vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}', 'in vec2 vU;uniform sampler2D uT,uOld;uniform float uA;out vec4 o;void main(){vec4 c=texture(uT,vU);o=vec4((uA<1.?mix(texture(uOld,vU),c,uA):c).rgb,1.);}');
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); for (const k of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE, gl.STENCIL_TEST]) gl.disable(k); gl.useProgram(paper.p); gl.uniform1i(paper.u.uT, 0); gl.uniform1i(paper.u.uOld, 1); gl.uniform1f(paper.u.uA, a); put(0, t); put(1, before || t); lain = performance.now(); if (before || !air.drift(t)) { gl.bindVertexArray(buf.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); } if (site && site.noel) site.noel.flakes();
}
const wetted = t => { if (shown && shown.t === t) lay_over(t, null, 1); };
// the clouds go on over the finished picture, some 25 times a second, or as often as leaves a slow card two thirds of its time
let lain = 0, blows = 0, toll = 0, puffs = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)');
function drifts() {
  if (blows || !air.seen || calm.matches || toll > 300) return;
  blows = setTimeout(() => requestAnimationFrame(() => { blows = 0; if (!air.seen || !site || busy || OPENING.on) { if (air.seen) drifts(); return; } const t = performance.now(); air.step(S.hour ?? clock().hr, S.doy ?? 0);
    if (shown && !shown.from && t - lain > 30) { wetted(shown.t); if (puffs++ % 20 === 0) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); toll = performance.now() - t; } } drifts(); }), Math.max(24, toll * 2));
}

// A carving, a twig or a far lamp smaller than a dot is met by one picture and missed by the next, so it blinks. The scene itself stands still: where a spot was in the picture before is known exactly, from its depth and the two places of the eye.
// So each dot is the running mean of the last fifth of a second or so of the same spot (HOLD, GUESSED: long enough to join some five to ten pictures, short enough not to soften them). A spot is taken over only if the picture before had the same depth there; where an edge has uncovered something new, what is kept is held within the colours round the dot now.
// It is laid over the finished picture by day, by night and inside. On the Christmas square it comes before the glare is worked out (`after` in christmas.js), for the glare round a lamp goes with the lamp and not with the wall behind it. The bulbs' and the lanterns' own light, which is laid down whole and a thousand times brighter than what is round it, and the falling snow come after it. At rest nothing is averaged; that picture is only remembered, for the first step.
const HOLD = 180, held = { ok: !!gl && !!gl.getExtension('EXT_color_buffer_float'), was: null, at: 0, f: [] };
const holds = held.ok && prog('in vec2 aP;void main(){gl_Position=vec4(aP,0.,1.);}', `uniform sampler2D uNow,uDeep,uPast;uniform mat4 uWas;uniform vec3 uEye,uRx,uRu,uRf;uniform vec2 uSize,uPs,uZw;uniform float uA;out vec4 o;
float far(ivec2 p){float d=texelFetch(uDeep,clamp(p,ivec2(0),ivec2(uSize)-1),0).r;return d>=1.?100.:uZw.y/(d*2.-1.-uZw.x);}
vec3 back(vec2 p,float z){vec2 s=p/uSize*2.-1.;vec4 c=uWas*vec4(uEye+(uRf+uRx*s.x+uRu*s.y)*z,1.);return vec3(c.xy/c.w*.5+.5,c.w);}
// the picture before, between its dots, by the sharp cubic of Catmull and Rom: plain mixing would blur a little more at every step
vec3 past(vec2 u){vec2 q=u*uPs,c=floor(q-.5)+.5,f=q-c,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f),m=b+d,l=(c-1.)/uPs,k=(c+d/m)/uPs,r=(c+2.)/uPs;
 vec4 s=vec4(textureLod(uPast,k,0.).rgb,1.)*m.x*m.y+vec4(textureLod(uPast,vec2(l.x,k.y),0.).rgb,1.)*a.x*m.y+vec4(textureLod(uPast,vec2(r.x,k.y),0.).rgb,1.)*e.x*m.y+vec4(textureLod(uPast,vec2(k.x,l.y),0.).rgb,1.)*m.x*a.y+vec4(textureLod(uPast,vec2(k.x,r.y),0.).rgb,1.)*m.x*e.y;return max(s.rgb/s.a,0.);}
void main(){ivec2 at=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(uNow,at,0).rgb;float z=far(at);o=vec4(c,z);if(uA>=1.)return;
 vec3 lo=c,hi=c;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec3 v=texelFetch(uNow,clamp(at+ivec2(i,j),ivec2(0),ivec2(uSize)-1),0).rgb;lo=min(lo,v);hi=max(hi,v);}
 vec3 b=back(gl_FragCoord.xy,z);if(b.z<=0.||any(lessThan(b.xy,vec2(0.)))||any(greaterThan(b.xy,vec2(1.))))return;
 ivec2 k=ivec2(floor(b.xy*uPs-.5));float same=0.;vec3 l4=vec3(1e9),h4=vec3(0.);for(int i=0;i<4;i++){vec4 v=texelFetch(uPast,clamp(k+ivec2(i&1,i>>1),ivec2(0),ivec2(uPs)-1),0);l4=min(l4,v.rgb);h4=max(h4,v.rgb);float w=v.a,x=z>=100.?100.:b.z;same+=step(abs(w-x),.02*x+.0004);}
 vec3 h=clamp(past(b.xy),l4,h4);          // the cubic never beyond the four dots it lies between, or a lamp would wear a black ring
 if(same<3.5)h=clamp(h,lo,hi);else h=min(h,hi*4.+.5);o=vec4(mix(h,c,uA),z);}`);
const heldAt = (i, w, h) => { let s = held.f[i]; if (s && s.w === w && s.h === h) return s; if (s) { gl.deleteFramebuffer(s.f); gl.deleteFramebuffer(s.g); gl.deleteTexture(s.z); if (shown && shown.t === s.t) { if (held.left) gl.deleteTexture(held.left); held.left = s.t; } else gl.deleteTexture(s.t); }
  s = held.f[i] = { w, h, f: gl.createFramebuffer(), g: gl.createFramebuffer() }; gl.activeTexture(gl.TEXTURE0); const T = (kind, k) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, kind, w, h); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, k], [gl.TEXTURE_MAG_FILTER, k], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); return t; };
  s.t = T(gl.RGBA16F, gl.LINEAR); s.z = T(gl.DEPTH24_STENCIL8, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.t, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) held.ok = false;
  gl.bindFramebuffer(gl.FRAMEBUFFER, s.g); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, s.z, 0); return s; };
// t: the finished picture; soft.f still has its depths. Gives back the picture to show
function steady(t, w, h, quick) {
  if (!held.ok || plain) return t; if (!site) { held.was = null; return t; }
  const now = performance.now(), i = held.was ? 1 - held.was.i : 0, s = heldAt(i, w, h), was = held.was; if (!held.ok) return t; if (held.left && !(shown && shown.t === held.left)) { gl.deleteTexture(held.left); held.left = null; }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, soft.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.g); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  for (const k of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE, gl.STENCIL_TEST]) gl.disable(k); gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.viewport(0, 0, w, h); gl.useProgram(holds.p);
  const u = holds.u, p = was && held.f[was.i], a = quick && was && p && was.site === site.inside_ && now - was.at < 2000 && Math.hypot(...eye.map((v, i) => v - was.eye[i])) < .06 && M.F.reduce((q, v, i) => q + v * was.M.F[i], 0) > .8 ? 1 - Math.exp(-Math.min(120, now - was.at) / HOLD) : 1, j = [0, 1, 2].reduce((b, i) => Math.abs(M[i * 4 + 3]) > Math.abs(M[b * 4 + 3]) ? i : b, 0), za = M[j * 4 + 2] / M[j * 4 + 3], zb = M[14] - za * M[15];
  gl.uniform1i(u.uNow, 0); gl.uniform1i(u.uDeep, 1); gl.uniform1i(u.uPast, 2); put(0, t); put(1, s.z); put(2, a < 1 ? p.t : t); gl.uniformMatrix4fv(u.uWas, false, a < 1 ? was.M : M); gl.uniform3fv(u.uEye, eye); gl.uniform3fv(u.uRx, M.R.map(v => v * M.a / M.f)); gl.uniform3fv(u.uRu, M.U.map(v => v / M.f)); gl.uniform3fv(u.uRf, M.F.map((v, i) => v - M.U[i] * M.shift / M.f));
  gl.uniform2f(u.uSize, w, h); gl.uniform2f(u.uPs, ...(a < 1 ? [p.w, p.h] : [w, h])); gl.uniform2f(u.uZw, za, zb); gl.uniform1f(u.uA, a); gl.bindVertexArray(buf.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); put(1, null); put(2, null);
  held.was = { i, M: Object.assign(M.slice(), { F: M.F }), eye: [...eye], at: now, site: site.inside_ }; held.f_ = s.f; return quick ? s.t : t;
}
steady.from = () => held.f_;          // where the picture it gave back can be copied from
function settle(w, h, quick) {
  if (plain) return; const first = !soft.good; if (first) while (gl.getError()); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, soft.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, soft.g); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  cancelAnimationFrame(laid); const before = shown, made__ = water && site ? site.pond.after(soft.f, soft.t, quick) : site && !site.inside_ && site.noel && site.noel.on ? site.noel.after(soft.f, soft.t, quick, M, eye, w, h, quick && step < FULL, steady) : soft.t, now = site && !site.inside_ && site.noel && site.noel.on && !water ? made__ : steady(made__, w, h, quick), eased = !quick && before && before.t !== now && before.soft; if (!eased) { lay_over(now, null, 1); shown = { t: now, soft: quick || w < cv.width }; }
  else { const from = before.from ||= performance.now(), more = () => { const a = Math.min(1, .04 + (performance.now() - from) / 220); lay_over(now, before.t, a * a * (3 - 2 * a)); if (a < 1) laid = requestAnimationFrame(more); else shown = { t: now, soft: w < cv.width }; }; more(); }      // a second picture at rest goes on with the same change
  if (first) { if (gl.getError()) { plain = true; ask(); } soft.good = true; }          // a machine that can't copy it over gets the unsmoothed picture
}
// the moving picture's size, in shares of the finest: chosen between two movements
const STEPS = [[.3, 0], [.38, 0], [.48, 0], [.6, 0], [.75, 0], [.45, 1], [.6, 1], [.72, 1], [.85, 1], [1, 1]], FULL = 5; let step = 3, held_ = 4, gaps = [], cost = 0;
const middle = l => [...l].sort((a, b) => a - b)[l.length >> 1];
// px: the dots of the finest picture. cost: ms for a dot with everything in it
const paced = (gone, begins, px) => {
  if (begins) { const g = gaps.length > 5 ? middle(gaps) : 0, was_ = step; gaps = []; if (step >= FULL && g > 50) cost = Math.max(cost, g / (px * STEPS[step][0] ** 2)); step = -1; for (let i = STEPS.length - 1; i >= FULL && step < 0; i--) if (cost && cost * px * STEPS[i][0] ** 2 < 45) step = i;
    if (step < 0) { step = Math.min(was_, held_); if (was_ < FULL && g > 50) { held_ = Math.max(1, step - 1); step = Math.max(0, step - 1); } else if (was_ < FULL && g && g < 26 && step < held_) step++; } }
  else if (gone < 1000) { gaps.push(gone); if (gaps.length > 30) gaps.shift(); if (gaps.length > 5 && middle(gaps.slice(-6)) > 80 && step) { if (step >= FULL) cost = Math.max(cost, middle(gaps.slice(-6)) / (px * STEPS[step][0] ** 2)); else held_ = Math.max(1, step - 1); step--; gaps = []; } }
  return STEPS[step][0]; };
function shade(sun) { const f = here(); gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, f.w, f.h); gl.disable(gl.DEPTH_TEST); common(seen, sun); if (f.shade) put(0, f.shade); gl.uniform1f(seen.u.uTop, f.top * f.ex * 1e-5); gl.bindVertexArray(buf.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); if (site) site.cast(sun); }
// a place's first pictures, under the cover: one as it moves, then those at rest, as fine as the machine goes
async function firstly() { const rest_ = () => new Promise(r => setTimeout(r, 16)); glide = null; for (const n of [0, 1, 2, 3]) { stir = n ? 0 : performance.now(); if (!n) same = false; const r = room; OPENING.paint(draw); clearTimeout(rest); await rest_(); if (n > 1 && room === r) break; } }
// into the church: its cover, what is still to be set up, the place, its first pictures
const alight = () => { OPENING.say('Lighting the candles', .2); return made.nightfall((n, of) => OPENING.say('', .2 + .6 * n / of)); };
async function candles() { if (going_) return; going_ = true; try { await OPENING.cover('church', 'The cathedral', 'Lighting the candles'); await alight(); dirtySun = true; await firstly(); } catch (e) { console.error(e); S.hour = null; S.day = 1; dirtySun = true; words(); $('read').textContent = 'The candles could not be lit. Press Night again to retry.'; } finally { going_ = false; FOOT.last = performance.now(); OPENING.lift(); ask(); } }
let going_ = false; async function indoors(to) {
  if (going_) return; going_ = true; const O = OPENING; try { await O.cover('church', 'The cathedral', made.indoors() ? 'Going in' : 'Opening the doors'); O.say('', .15); await made.enter(); if (clock().night) await alight(); O.say('Going in', .8); to(); dirtySun = true; await firstly(); O.say('', 1); $('read').textContent = 'Inside the cathedral.'; }
  catch (e) { console.error(e); $('read').textContent = 'The inside could not be loaded. Press the button again to retry.'; } finally { going_ = false; FOOT.last = performance.now(); O.lift(); ask(); } }
function draw() {
  busy = 0; if (!Z || OPENING.on && !OPENING.now) return;
  if (glide) { const t = Math.min(1, (performance.now() - glide.t) / glide.ms), e = t * t * (3 - 2 * t); for (const k in glide.b) V[k] = glide.a[k] + (glide.b[k] - glide.a[k]) * e; if (t < 1) ask(); else glide = null; }
  if (FOOT.on && FOOT.move(performance.now())) { stir = performance.now(); ask(); }
  // while it moves the picture is drawn as finely as keeps ten a second, and never finer than .6
  const moves = !!glide || performance.now() - stir < 150, quick = moves && !same, now = performance.now(), gone = now - last; last = now; if (quick) grain = Math.max(.6 / Math.min(devicePixelRatio || 1, 2), paced(gone, !was, cv.clientWidth * cv.clientHeight * Math.min(devicePixelRatio || 1, 2) ** 2)); const lean = quick && !(site && step >= FULL); was = quick;
   if (quick) { clearTimeout(rest); rest = setTimeout(ask, 180); }
  const area = cv.clientWidth * cv.clientHeight, most = Math.min(devicePixelRatio || 1, 2), dpr = quick ? most * grain : Math.min(most, Math.sqrt(room / area)), begun_ = now, w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr), W_ = plain ? w : Math.round(cv.clientWidth * most), H_ = plain ? h : Math.round(cv.clientHeight * most); if (cv.width !== W_ || cv.height !== H_) { cv.width = W_; cv.height = H_; } if (window.CATHEDRAL) CATHEDRAL.high = h;
  if (site) { site.trees.month = S.month; site.trees.day = S.doy; site.trees.take(); }
  air.step(S.hour ?? clock().hr, S.doy ?? 0); air.seen = null; if (made && made.noel && made.noel.auto) { const v = !!site && !site.inside_; if (v !== air.noel) { air.noel = v; dirtySun = true; } } const sun = sunDir(); air.night = CATHEDRAL.night = !!clock().night && !air.noel; camera(); gl.disable(gl.BLEND);
  if (dirtySun) { dirtySun = false; held.was = null; shade(sun); if (!site) { buf.cast = false; CITY.old = true; } gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  if (quick && !site && S.look === 0 && !buf.cast) { buf.cast = true; buf.swift.cast(sun, buf.plants); }
  water = !plain && site && !site.inside_ && site.pond ? site.pond.before(M, sun, eye, quick, w, h) : null;
  if (water) { const keep = M; M = water.M; water.aim(site.sky(eye, M, sun, quick)); air.set(sun, M, eye, water.h, true, false); air.fall(true, M, eye); air.dome({ prog, common, vao, LIGHT }, M); site.look = [V.x, V.z]; site.draw(M, sun, eye, true, water.h); M = keep; water.done(); }
  smooth(w, h, quick); gl.viewport(0, 0, w, h); const bg = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(v => v / 255); gl.clearColor(...(site ? site.sky(eye, M, sun, lean) : bg.slice(0, 3)), air.noel ? 0 : 1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
  if (air.night && site && site.inside_ && !site.dark() && !going_) setTimeout(candles);
  air.set(sun, M, eye, h, !!site, !!site && site.inside_); air.fall(!!site && !site.inside_, M, eye); if (site && !site.inside_) air.dome({ prog, common, vao, LIGHT }, M);
  if (site) { site.look = [V.x, V.z]; site.trees.tall = Math.round(cv.clientHeight * Math.min(most, Math.sqrt(room / area))); site.draw(M, sun, eye, lean, h); if (!quick && !plain && !site.inside_) { gl.bindFramebuffer(gl.FRAMEBUFFER, soft.f); gl.viewport(0, 0, w, h); air.mark({ common }, M, soft.t); } if (glow && !plain) { const c = site.inside_ && site.church && site.church(); if (c) glow.into(soft.f, w, h, M, c.place, eye, !quick); else glow.leave(); } settle(w, h, quick); drifts(); if (!quick) grow(area, most, begun_); return lay(); }
  common(wall, sun); gl.bindVertexArray(buf.wall); gl.uniform1f(wall.u.uFlat, 0); gl.drawArrays(gl.TRIANGLES, 0, buf.wn);
  const high = here().top * S.ex * 1e-5 + .07, px = h * M.f / 2; if (quick && S.look === 0) buf.swift.plants(sun, M, eye, high, px, buf);          // before the ground, which then need not be worked out where they stand
  common(land, sun); gl.uniform1i(land.u.uG, 3); put(3, buf.g); gl.uniform1i(land.u.uL, 4); put(4, buf.l); gl.uniform1i(land.u.uT, 5); gl.uniform1i(land.u.uCast, quick && S.look === 0 ? 1 : 0); put(5, buf.swift.shade); gl.uniform1i(land.u.uLook, S.look); gl.uniform1f(land.u.uOnly, S.only); const a = place(.3, 50.1), b = place(4.6, 47.7); gl.uniform4f(land.u.uBox, a[0], a[1], b[0], b[1]);
  gl.bindVertexArray(quick ? buf.rough : buf.land); gl.drawElements(gl.TRIANGLES, quick ? buf.rough_n : buf.n, gl.UNSIGNED_INT, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  common(wall, sun); gl.bindVertexArray(buf.wall); gl.uniform1f(wall.u.uFlat, 1); gl.depthMask(false); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.drawArrays(gl.TRIANGLES, 0, buf.wn); gl.disable(gl.STENCIL_TEST); gl.depthMask(true);
  if (S.look === 0 && !quick) {
    common(plant, sun); gl.uniform1i(plant.u.uG, 3); put(3, buf.g); gl.uniform1i(plant.u.uK, 4); put(4, buf.k);
    gl.uniform1f(plant.u.uFlat, 1); gl.depthMask(false); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); for (const p of buf.plants) if (p.s) { gl.uniform1i(plant.u.uKind, p.k); gl.uniform3fv(plant.u.uSize, SIZE[p.k]); gl.bindVertexArray(p.s); gl.drawArraysInstanced(gl.TRIANGLES, 0, p.sm, p.n); } gl.disable(gl.STENCIL_TEST); gl.depthMask(true);
    gl.disable(gl.BLEND); gl.uniform1f(plant.u.uFlat, 0); for (const p of buf.plants) { gl.uniform1i(plant.u.uKind, p.k); gl.uniform3fv(plant.u.uSize, SIZE[p.k]); gl.uniform1f(plant.u.uGain, GAIN[p.k]); gl.bindVertexArray(p.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, p.m, p.n); } gl.enable(gl.BLEND);
  }
  if (S.water) { gl.depthMask(false); common(river, sun); gl.uniform2f(river.u.uPx, M.a, h * M.f / 2); gl.uniform1f(river.u.uWide, 3.2e-4); gl.uniform1f(river.u.uFine, quick ? grain : 1);          // coarser dots while it moves: a river covers as much as it does at rest
    gl.uniform3f(river.u.uCol, ...(S.look === 0 || S.look === 3 ? [.2, .36, .5] : [.05, .15, .34])); if (quick) buf.swift.rivers(M, eye, high, px); else { gl.bindVertexArray(buf.river); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, buf.rn); } gl.depthMask(true); }
  CITY.draw(quick, h, sun);
  settle(w, h, quick); if (!quick) grow(area, most, begun_); lay();
}
const ask = () => { if (!busy) busy = requestAnimationFrame(draw); };
const go = (b, ms = 1400) => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) Object.assign(V, b); else glide = { a: { ...V }, b, t: performance.now(), ms }; ask(); };


// The island in the Seine with its houses, bridges and trees (site.js) is a model of its own, a unit of 100 m. Here it also stands on the land, where Paris lies, 100 times life size: 136 km across on the
// land's own measure, with a church twice as tall as the land's trees (a drawing choice). Nothing is drawn twice over: the one model is seen through one more matrix. Coming closer hands the eye over to the
// model's own measure (`into`), going away hands it back (`out`), at the same place and with the same look.
const CITY = {
  s: .1, near: .5, away: 6.6, ready: false, old: true, wait: null, ex: 0,
  // the middle of the model on the French survey's grid (site.json: its west edge at 651,420 m, its north edge at 6,862,330 m; 1,360 by 1,080 m)
  at() { return this.c = this.c || [(652100 - D.ox) / 1e5 - W1 / 200, (D.oy - 6861790) / 1e5 - H1 / 200]; },
  half: [.68, .54],
  under(p, wide = .02) { const c = this.at(); return Math.abs(p[0] - c[0]) < this.half[0] + wide && Math.abs(p[1] - c[1]) < this.half[1] + wide; },
  // its river lies level, just over the highest ground under it
  floor() { if (!this.hi) { this.hi = 0; const c = this.at(); for (let x = -.68; x <= .68; x += .01) for (let z = -.54; z <= .54; z += .01) this.hi = Math.max(this.hi, hAt(c[0] + x, c[1] + z)); } return this.hi * S.ex * 1e-5 + .001; },
  load() { return this.wait = this.wait || window.SITE({ gl, prog, tex, store, vao, pixels, wall, FIELD, LIGHT, common, ask, made: made_, air }).then(m => { made = m; m.pond.lay = wetted; for (const [t, x, z] of m.tags) { const s = document.createElement('span'); s.textContent = t; $('names').append(s); tags.push({ s, p: [x, z], in_: true }); } this.ready = this.old = true; ask(); setTimeout(bay, 50); return m; }, e => { this.wait = null; throw e; }); },
  // the eye, the matrix and the field of the model for as long as `f` runs
  as(f) {
    const keep = [M, eye], c = this.at(), s = this.s, y = this.floor(), T = new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, c[0], y, c[1], 1]), m = mul(M, T); for (let i = 0; i < 16; i++) m[i] /= s;          // one matrix is another times any number: this way a depth is in the model's units
    for (const k of ['f', 'a', 'shift', 'R', 'U', 'F']) m[k] = M[k]; M = m; eye = [(eye[0] - c[0]) / s, (eye[1] - y) / s, (eye[2] - c[1]) / s]; site = made; try { return f(); } finally { [M, eye] = keep; site = null; }
  },
  seen() { const c = this.at(), y = this.floor(), q = [0, 1, 3].map(k => M[k] * c[0] + M[4 + k] * y + M[8 + k] * c[1] + M[12 + k]), r = .9 * M.f; return q[2] > 0 && Math.abs(q[0]) < q[2] + r && Math.abs(q[1]) < q[2] + r; },
  draw(quick, h, sun) {
    if (!this.ready || S.look !== 0 || !this.seen()) return; const from = gl.getParameter(gl.FRAMEBUFFER_BINDING), was = gl.getParameter(gl.VIEWPORT), far = V.far > 3;
    this.as(() => { if (this.old) { this.old = false; shade(sun); gl.bindFramebuffer(gl.FRAMEBUFFER, from); gl.viewport(...was); } site.trees.month = S.month; site.trees.day = S.doy; site.trees.take(); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); site.look = [0, 0]; site.draw(M, sun, eye, quick || far, h); });
  },
  // the last picture lies over the new one and fades, so that the change of sky is no jump
  fade() { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; draw(); o.getContext('2d').drawImage(cv, 0, 0); o.className = 'fade'; cv.after(o); setTimeout(() => o.style.opacity = 0, 30); setTimeout(() => o.remove(), 700); },
  pass() {
    if (!this.ready || glide || S.look !== 0) return; const c = this.at(), s = this.s;
    if (!site && V.far < this.near && this.under([V.x, V.z], -.05)) { this.fade(); const y = this.floor(); Object.assign(V, { far: V.far / s, x: (V.x - c[0]) / s, z: (V.z - c[1]) / s, y: ((V.y || 0) - y) / s }); this.on(made); }
    else if (site && V.far > this.away) { this.fade(); this.off(); }
  },
  on(m) { site = m; LIM = { tilt: [-.6, 1.55], far: [.12, 9], x: site.w / 200, z: site.h / 200 }; dirtySun = true; document.body.classList.add('at-site'); $('read').textContent = SITED; if (!OPENING.on) arrive(); ask(); },
  off() { const c = this.at(), s = this.s; $('roots').checked = false; made.dig(false); site = null; feast();          // seen from the land the city has its ground
     LIM = LAND; Object.assign(V, { far: V.far * s, x: c[0] + V.x * s, z: c[1] + V.z * s, y: this.floor() + V.y * s, lens: HOME.lens, tilt: Math.max(.12, V.tilt) }); this.old = dirtySun = true; document.body.classList.remove('at-site'); $('read').textContent = 'Tap the land for its height and rock.'; ask(); },
  tell(d) { return this.ready && S.look === 0 ? this.as(() => reach(d)) : null; },
  // down to it from wherever the eye is
  async go() {
    if (site) return; const said = $('read'); if (!this.ready) said.textContent = 'Loading Paris…'; try { await this.load(); } catch (e) { console.error(e); said.textContent = 'Paris could not be loaded. Press the button again to retry.'; return; }
    { const t = new Date(); if (holidays(t.getMonth() + 1, t.getDate())) made.noel.fetched().catch(() => {}); } S.only = 0; S.look = 0; $('look-live').checked = true; words(); const a = made.above(), c = this.at(), s = this.s, b = { yaw: a.yaw, tilt: a.tilt, far: a.far * s, x: c[0] + a.x * s, z: c[1] + a.z * s, y: this.floor() + a.y * s }; go(b, 2200); clearInterval(this.down); this.down = setInterval(() => { if (glide) return; clearInterval(this.down); if (Math.abs(V.far - b.far) < 1e-6) { this.pass(); $('above').focus({ preventScroll: true }); } }, 60);
  }
};
const reach = d => { for (let t = .01; t < 200; t += .01 + t * .002) { const p = [0, 1, 2].map(i => eye[i] + d[i] * t); if (p[1] < 0 && d[1] < 0) break; if (Math.abs(p[0]) > site.w / 200 || Math.abs(p[2]) > site.h / 200) continue; if (p[1] <= hAt(p[0], p[2]) / 100 || site.on(p)) return site.say(p[0], p[2]); } return null; };


// One goes at a visitor's own eye height over the ground, the quays' tops and the bridges. Houses, the river, walls, trees, beds and the fountain stop one. In and round the church it is the test page's map
// (tools/solvers/masonry/walk, PR 478, read off the drawn stones: a number a tenth of a metre, 0 where something stands). Walking against one of the great doors takes one through it.
const FOOT = {
  on: false, EYE: .0165, PACE: 2.2, RUN: 7, HALF: .52, keys: new Set(), aim: [0, 0], last: 0, map: null, feet: 0, near_: 0,          // feet: how high one stands over the church's floor, m (climb.js); units of 100 m; m/s, CHOSEN: an even walk is 1.4 (MEASURED on grown people) and feels slow from a chair
  async bring() { await CLIMB.bring(); if (this.map) return; const W = await (await fetch('walk.json')).json(), map = new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(W.map), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); this.W = W; this.map = map; },
  // the church's metres: x south of the nave's middle, y east of a point 42.6 m behind the west front
  church(x, z) { const [a, b] = made.metres(x, z); return [-b, a - 42.6]; }, back(x, y) { return made.along(y + 42.6, -x); },
  // the height one stands at there, or null
  floor(x, z) {
    const [cx, cy] = this.church(x, z), upstairs = made.bay ? CLIMB.floor(cx, cy, this.feet) : undefined; if (upstairs !== undefined) return upstairs === null ? null : made.floor + upstairs / 100; const W = this.W, ix = Math.floor(x * 100 + made.w / 2), iz = Math.floor(z * 100 + made.h / 2); if (ix < 1 || iz < 1 || ix >= made.w - 1 || iz >= made.h - 1) return null; let own = null;
    if (made.bay && Math.abs(cx) < 28 && cy > -48 && cy < 92) { const i = Math.floor((cx - W.low[0]) / W.cell), j = Math.floor((cy - W.low[1]) / W.cell), k = this.map[j * W.size[0] + i]; if (!k) return null; own = made.floor + ((k - 1) * W.thick + W.low[2]) / 100; if (made.kind[(iz * made.w + ix) * 4 + 2] === 128) return own; }
    else if (made.kind[(iz * made.w + ix) * 4 + 2] === 128 && made.bay) return null;
    const y = made.ground(x, z); return y === null ? null : own === null ? y : Math.max(own, y);
  },
  step(dx, dz) {
    const l = Math.hypot(dx, dz), way = Math.atan2(dz, dx), here = this.floor(V.x, V.z); for (const t of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4]) {
      const m = l * Math.cos(t), X = V.x + Math.cos(way + t) * m, Z_ = V.z + Math.sin(way + t) * m, a = way + t, y = this.floor(X, Z_), tight = made.bay && CLIMB.tight(...this.church(X, Z_), this.feet); if (y === null || here !== null && Math.abs(y - here) > .006) continue;
      if (!tight && [-.6, 0, .6].some(u => this.floor(X + Math.cos(a + u) * .0035, Z_ + Math.sin(a + u) * .0035) === null) && here !== null) continue; V.x = X; V.z = Z_; if (y !== null) this.feet = (y - made.floor) * 100; return true; }
    return false;
  },
  // the great doors, each as its place, the way in, and half its breadth
  DOORS: [[13.4, -38.5, 0, 1, 2.6], [0, -38.5, 0, 1, 3], [-14, -38.5, 0, 1, 2.6], [22.9, 27.15, -1, 0, 2.8], [-22.9, 27.15, 1, 0, 2.8]],
  // on a stair, or in the narrow ways of the towers: says whether it has done the step
  climb(dx, dz, ahead, fast, dt) {
    const [x, y] = this.church(V.x, V.z); if (!made.bay || !CLIMB.tight(x, y, this.feet)) return false; const l = Math.hypot(dx, dz), [x1, y1] = this.church(V.x + dx / l / 100, V.z + dz / l / 100), far = Math.min(l, (fast ? 1.6 : .65) / 100 * dt), q = CLIMB.follow(x, y, this.feet, [x1 - x, y1 - y], far * 100, dt, ahead);
    if (q) V.yaw += q.turn; if (q && q.to) { [V.x, V.z] = this.back(...q.to); const f = this.floor(V.x, V.z); if (f !== null) this.feet = (f - made.floor) * 100; return true; }
    const to = CLIMB.aim(x, y, this.feet, [x1 - x, y1 - y]); if (to) { const [X, Z_] = this.back(x + to[0], y + to[1]), n = Math.hypot(X - V.x, Z_ - V.z); dx = (X - V.x) / n * l; dz = (Z_ - V.z) / n * l; }
    const w = CLIMB.well(x, y, this.feet), k = w || CLIMB.inside(x, y, this.feet + .5) ? Math.min(l, (fast ? 2.4 : 1.3) / 100 * dt) / l : 1; for (let i = 0, m = Math.max(1, Math.ceil(l * k / .0004)); i < m; i++) if (!this.step(dx * k / m, dz * k / m)) break; return true;
  },
  // what one is told, and how near the picture begins; the change between a roofed place and the open is faded, as at the great doors
  tells() {
    const [x, y] = this.church(V.x, V.z), up = this.feet > 1.2 || !!CLIMB.well(x, y, this.feet), z = (eye[1] - made.floor) * 100, roofed = up && CLIMB.inside(x, y, z); this.near_ = roofed ? .0006 : up ? .002 : 0; if (up && this.roofed !== undefined && this.roofed !== roofed) { this.roofed = roofed; CITY.fade(); } this.roofed = up ? roofed : undefined;
    const s = CLIMB.say(x, y, this.feet), n = s && /^Step (\d+)/.exec(s); if (s && s !== this.said && (!n || / door /.test(s) || n[1] % 10 === 0)) $('read').textContent = this.said = s; else if (!s && !up && this.said) { this.said = null; $('read').textContent = made.inside_ ? 'Inside the cathedral.' : SITED; }
  },
  doors(dx, dz) {
    if (!made.bay || this.feet > 1.2) return; const [x, y] = this.church(V.x, V.z), [x1, y1] = this.church(V.x + dx, V.z + dz);
    for (const [a, b, u, v, half] of this.DOORS) {
      const d = (x - a) * u + (y - b) * v, t = Math.abs((x - a) * v - (y - b) * u), to = (x1 - x) * u + (y1 - y) * v; if (t > half + 1) continue; if (d < 0 && d > -14) made.enter().catch(() => {});
      if (t > half || !(to > 0 && d > -2.2 && d < 1 || to < 0 && d < 2.6 && d > -1)) continue; const go_ = to > 0 ? 3.2 : -2.6, side = Math.max(1, t) * Math.sign((x - a) * v - (y - b) * u || 1), pass = () => { [V.x, V.z] = this.back(a + u * go_ + v * side, b + v * go_ - u * side); this.y = null; const y_ = this.floor(V.x, V.z); if (y_ !== null) V.y = y_ + this.EYE; }; if (to > 0) { indoors(pass); return; } CITY.fade(); pass(); $('read').textContent = SITED; return; }
  },
  LED: [[[11, -31], (x, y) => Math.hypot(x - 11, y + 31) < .8], [[22, -32.1], (x, y, h) => !!CLIMB.well(x, y, h)], [null, (x, y, h) => h > 30.59 && x < 17.7], [[17.5, -36.4], (x, y) => Math.hypot(x - 17.5, y + 36.4) < .3], [[20.4, -38.8], (x, y, h) => !!CLIMB.well(x, y, h)], [null, (x, y, h) => h > 66.08 && !CLIMB.well(x, y, h)],
    [[19.05, -27.2], (x, y) => Math.hypot(x - 19.05, y + 27.2) < .5], [[7.6, -27.2], (x, y) => Math.hypot(x - 7.6, y + 27.2) < .5], [[7.6, -37.4], (x, y) => Math.hypot(x - 7.6, y + 37.4) < .5], [[11, -38.6], (x, y) => Math.hypot(x - 11, y + 38.6) < .3]],
  async tower() {
    const b = $('tower'); b.disabled = true; try { await this.bring(); } catch (e) { console.error(e); $('read').textContent = 'Walking could not be loaded. Press the button again to retry.'; return; } finally { b.disabled = false; }
    if (!site || going_) return; glide = null; let in_ = false; await indoors(() => { this.stop(); const [x, z] = this.back(4, -27), [X, Z_] = this.back(11, -31); this.feet = 0; Object.assign(V, { x, z, y: this.floor(x, z) + this.EYE, far: 1e-4, tilt: 0, lens: this.HALF, yaw: Math.atan2(-(X - x), -(Z_ - z)) }); in_ = true; camera(); });
    if (!in_) return; await this.start(); if (!this.on) return; this.lead = [...this.LED]; $('read').textContent = 'Up the south tower. Push the ring or press W to walk by yourself.'; ask();
  },
  guide(dt) {
    this.led = 0; if (!this.lead) return; if (this.keys.size || Math.hypot(...this.aim) > .05) { this.lead = null; return; }
    const [x, y] = this.church(V.x, V.z); while (this.lead.length && this.lead[0][1](x, y, this.feet)) this.lead.shift(); const to = this.lead.length ? this.lead[0][0] : [11, -200]; V.tilt -= V.tilt * Math.min(1, dt * 2); if (!to) { this.led = 1; return; }
    const [X, Z_] = this.back(...to), d = Math.atan2(-(X - V.x), -(Z_ - V.z)) - V.yaw, turn = Math.atan2(Math.sin(d), Math.cos(d)); V.yaw += turn * Math.min(1, dt * 3); if (this.lead.length) this.led = Math.abs(turn) < .5 ? 1 : 0; else if (Math.abs(turn) < .02) { this.lead = null; $('read').textContent = 'The top of the south tower. Walk round, or go back down by the hatch.'; }
  },
  near(x, z) { for (let r = 0; r < .4; r += .01) for (let k = 0, n = Math.max(1, Math.round(r * 700)); k < n; k++) { const p = [x + Math.cos(k / n * 6.2832) * r, z + Math.sin(k / n * 6.2832) * r]; if (this.floor(...p) !== null && [0, 1, 2, 3].every(i => this.floor(p[0] + [.004, -.004, 0, 0][i], p[1] + [0, 0, .004, -.004][i]) !== null)) return p; } return [x, z]; },
  async start() {
    const b = $('walk'); if (this.on) return this.stop(true); b.disabled = true; try { await this.bring(); } catch (e) { console.error(e); $('read').textContent = 'Walking could not be loaded. Press the button again to retry.'; return; } finally { b.disabled = false; } if (!site) return;
    const low = (this.feet = 0, eye[1] - made.floor < .06), from = low ? this.near(eye[0], eye[2]) : this.near(...made.along(-52, 3)), e = made.along(0, 0), y = this.floor(...from) + this.EYE, yaw = low ? V.yaw : Math.atan2(from[0] - e[0], from[1] - e[1]);
    if (low) V.lens = this.HALF; const turn = ((yaw - V.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; this.walls = LIM; LIM = { tilt: [-1.2, 1.2], far: [1e-5, 9], x: LIM.x, z: LIM.z };          // down to the square, or from where one stands already
    document.body.classList.add('on-foot'); b.textContent = 'Stop walking'; b.blur(); $('pad').hidden = !(navigator.maxTouchPoints > 0); $('read').textContent = navigator.maxTouchPoints > 0 ? 'Push the ring to walk, drag to look round.' : 'W A S D or the arrows walk, dragging looks round, Shift runs.';
    this.ready = false; go({ yaw: V.yaw + turn, tilt: low ? Math.max(-.2, Math.min(.1, V.tilt)) : -.13, far: 1e-4, x: from[0], z: from[1], y, lens: this.HALF }, low ? 500 : 2600); const wait = () => { if (!this.on) return; if (glide) return setTimeout(wait, 30); this.ready = true; this.y = null; }; this.on = true; wait(); made.enter().catch(() => {});
  },
  stop(up) { if (!this.on) return; this.on = this.ready = false; this.feet = this.near_ = 0; this.roofed = undefined; this.said = null; this.lead = null; this.keys.clear(); this.aim = [0, 0]; $('knob').style.transform = ''; LIM = this.walls; document.body.classList.remove('on-foot'); $('walk').textContent = 'Walk'; $('pad').hidden = true; $('read').textContent = SITED; if (up) { V.far = .02; go(site.above(), 2000); } },
  // one moment of it, before each picture; says whether anything moved
  move(now) {
    const dt = Math.min(.1, (now - this.last) / 1000); this.last = now; if (!this.on || !this.ready || OPENING.on || going_) return false; this.guide(dt); const k = this.keys, has = (...a) => a.some(c => k.has(c)) ? 1 : 0; V.yaw += (has('ArrowLeft', 'KeyQ') - has('ArrowRight', 'KeyE')) * 1.6 * dt;
    let f = this.led + has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') - this.aim[1], s = has('KeyD') - has('KeyA') + this.aim[0]; const l = Math.hypot(f, s), pace = (has('ShiftLeft', 'ShiftRight') || Math.hypot(...this.aim) > .97 ? this.RUN : this.PACE) * Math.min(1, l) / 100 * dt;
    if (l > .05) { f *= pace / l; s *= pace / l; const c = Math.cos(V.yaw), n = Math.sin(V.yaw), dx = -n * f + c * s, dz = -c * f - n * s; this.doors(dx, dz); if (!this.climb(dx, dz, f > 0 && Math.abs(s) < f, has('ShiftLeft', 'ShiftRight') || Math.hypot(...this.aim) > .97 || !!this.led, dt)) for (let i = 0, m = Math.ceil(pace / .0025); i < m; i++) if (!this.step(dx / m, dz / m)) break; }
    const y = this.floor(V.x, V.z); let climbs = false; if (y !== null) { const [x_, y_] = this.church(V.x, V.z); this.feet = (y - made.floor) * 100; const to = Math.min(y + this.EYE, made.bay ? made.floor + CLIMB.under(x_, y_, this.feet) / 100 : 9); if (this.y === null) this.y = to; climbs = Math.abs(to - this.y) > 2e-5; this.y += (to - this.y) * Math.min(1, dt * 9); if (!climbs) this.y = to; V.y = this.y = Math.min(this.y, to + .004); this.tells(); } V.far = 1e-4; V.lens = this.HALF;
    return l > .05 || climbs || !!this.lead || !!has('ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE');
  }
};
{ const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
  addEventListener('keydown', e => { if (!FOOT.on || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') return FOOT.stop(true); if (!KEYS.includes(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!FOOT.keys.size) FOOT.last = performance.now(); FOOT.keys.add(e.code); ask(); }, true);
  addEventListener('keyup', e => { FOOT.keys.delete(e.code); }, true); addEventListener('blur', () => FOOT.keys.clear());
  const pad = $('pad'), at = e => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width * .36), y = (e.clientY - r.top - r.height / 2) / (r.height * .36), l = Math.max(1, Math.hypot(x, y)); FOOT.aim = [x / l, y / l]; $('knob').style.transform = `translate(${x / l * r.width * .3}px,${y / l * r.height * .3}px)`; if (!FOOT.busy) { FOOT.busy = true; FOOT.last = performance.now(); } ask(); };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); at(e); }); pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) at(e); }); for (const n of ['pointerup', 'pointercancel']) pad.addEventListener(n, () => { FOOT.aim = [0, 0]; FOOT.busy = false; $('knob').style.transform = ''; });
  $('walk').addEventListener('click', () => FOOT.start()); $('tower').addEventListener('click', () => FOOT.tower()); for (const n of ['above', 'stand', 'garden', 'nave', 'leave']) $(n).addEventListener('click', () => FOOT.stop(), true); }

// ---------- hands
const hands = new Map(); let moved = 0, gap = 0;
const hold = () => { stir = performance.now(); const clip = (v, a, b) => Math.min(b, Math.max(a, v)); V.tilt = clip(V.tilt, ...LIM.tilt); V.far = clip(V.far, !site && CITY.ready && CITY.under([V.x, V.z]) ? .3 : LIM.far[0], LIM.far[1]); V.x = clip(V.x, -LIM.x, LIM.x); V.z = clip(V.z, -LIM.z, LIM.z); CITY.pass(); ask(); };
const slide = (dx, dy) => { const k = V.far * .62 / cv.clientHeight, c = Math.cos(V.yaw), s = Math.sin(V.yaw); dy /= Math.max(.35, Math.sin(V.tilt)); V.x -= (dx * c + dy * s) * k; V.z -= (dy * c - dx * s) * k; };
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); hands.set(e.pointerId, [e.clientX, e.clientY]); if (hands.size === 1) moved = 0; else moved = 99; gap = 0; glide = null; });
cv.addEventListener('pointermove', e => {
  const p = hands.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (hands.size === 2 && !FOOT.on) { const [a, b] = [...hands.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) V.far *= gap / d; gap = d; slide(dx / 2, dy / 2); }
  else if (e.buttons & 2 || e.shiftKey) slide(dx, dy); else if (FOOT.on) { V.yaw += dx * .0032; V.tilt -= dy * .0032; } else { V.yaw -= dx * .005; V.tilt += dy * .005; } hold();
});
const lift = e => { if (hands.delete(e.pointerId) && !hands.size && moved < 6 && e.type === 'pointerup') tell(e.clientX, e.clientY); gap = 0; };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
cv.addEventListener('wheel', e => { e.preventDefault(); if (FOOT.on) return; V.far *= Math.exp(e.deltaY * .0012); hold(); }, { passive: false });
cv.addEventListener('keydown', e => { const k = { ArrowLeft: ['yaw', -.1], ArrowRight: ['yaw', .1], ArrowUp: ['tilt', .08], ArrowDown: ['tilt', -.08] }[e.key]; if (k) V[k[0]] += k[1]; else if (e.key === '+' || e.key === '=') V.far *= .88; else if (e.key === '-') V.far *= 1.14; else return; e.preventDefault(); hold(); });

function tell(cx, cy) {                 // follow the look down to the land
  if (!Z) return; const x = cx / cv.clientWidth * 2 - 1, y = 1 - cy / cv.clientHeight * 2, d = [0, 1, 2].map(i => M.F[i] + M.R[i] * x * M.a / M.f + M.U[i] * (y - M.shift) / M.f); 
  if (site) { $('read').textContent = reach(d) || SITED; return; } const town = CITY.tell(d); if (town) { $('read').textContent = 'Paris. ' + town; return; }
  for (let t = 0; t < 80; t += .01) {
    const p = [0, 1, 2].map(i => eye[i] + d[i] * t); if (p[1] < -BASE) break; if (p[1] > .05 * S.ex) { continue; }
    const u = Math.floor((p[0] * 100 + W1 / 2) * 2), v = Math.floor((p[2] * 100 + H1 / 2) * 2); if (u < 0 || v < 0 || u >= W1 * 2 || v >= H1 * 2) continue; const i = (v * W1 * 2 + u) * 4, r = buf.rock.a; if (r[i + 1] < 128) continue;
    const h = hAt(p[0], p[2]); if (p[1] <= h * S.ex * 1e-5) { const k = D.rocks[r[i] + 256 * r[i + 2]]; $('read').textContent = `${Math.round(h).toLocaleString('en')} m. ${say(k)}`; return; }
  }
  $('read').textContent = 'Tap the land for its height and rock.';
}
const say = k => { if (!k[3]) return 'No rock on the map.'; const n = { 'impure Carbonate': 'Marl', 'impact generated debris, breccia': 'Meteorite impact breccia', 'mica Schist': 'Mica schist', 'rhyolite, rhyolitic rock': 'Rhyolite' }[k[1]] || k[1][0].toUpperCase() + k[1].slice(1), y = v => v < 1 ? `${Math.round(v * 1000).toLocaleString('en')} thousand` : `${v >= 10 ? Math.round(v) : v.toFixed(1)} million`; return k[2] ? `${n}, ${y(k[3])} to ${y(k[2])} years old.` : `${n}, formed in the last ${y(k[3])} years.`; };

// ---------- the panel
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// the calendar (sky.js): S.date is the day chosen, or none where a month was asked for (its middle day); S.doy its place in the year; S.real: the weather is that day's own
const DAYS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]; let dating = false, telling = false, cal = null;
const dayOf = v => { const [y, m, d] = v.split('-').map(Number); S.date = [y, m, d]; S.doy = DAYS[m - 1] + d; dating = true; try { if (S.month !== m) FRANCE.pick(m); } finally { dating = false; } dirtySun = true; words(); return [m, d]; };
const moment_ = () => SKY.when(dateNow(), S.hour ?? clock().hr), long_ = ([y, m, d]) => `${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MONTHS[m - 1]} ${y}`;
// the hour's own weather, from the record
const recorded = () => {
  const w = S.real && site ? SKY.weather(moment_()) : null; air.real = w && SKY.air(w, air.KINDS); if (!w) return; if (air.kind !== w.kind || +$('wx').value !== w.kind) { telling = true; try { $('wx').value = w.kind; $('wx').dispatchEvent(new Event('input')); } finally { telling = false; } }
  if (!(FOOT.on && site.inside_)) $('read').textContent = `${long_(S.date)}, ${SKY.clockOf(S.hour ?? clock().hr)}. ${SKY.say(w)}`;
};
async function dated(date) {
  if (going_ || OPENING.on) return; const O = OPENING, [y, m, d] = date, name = `${d} ${MONTHS[m - 1]} ${y}`, rest = () => new Promise(r => setTimeout(r, 30)); going_ = true; let known_ = true;
  try {
    await O.cover(site && site.inside_ ? 'church' : 'land', name, 'Fetching the weather of that day'); await Promise.all([SKY.fetched(y), m === 1 && d === 1 ? SKY.fetched(y - 1) : 0]).catch(e => { console.error(e); known_ = false; }); if (made && made.noel && made.noel.on) made.noel.end();
    O.say('Fetching the season', .15); S.real = !!SKY.sum(date); if (!S.real) air.real = null; dayOf(date.map(SKY.pad).join('-')); await month(m); O.say('Placing the sun and the moon', .4); await rest(); if (site) { O.say('Growing the leaves', .55); await rest(); } await feast(); O.say('Working out the light', .7); await firstly(); O.say('', 1);
    if (!S.real && !(made && made.noel && made.noel.auto)) { const a = SKY.day(date); $('read').textContent = `${long_(date)}. ${known_ ? 'No weather is recorded for this day' : 'The weather could not be loaded'}, so the sky stays as it was. The sun is up from ${SKY.clockOf(a.sun.rise)} to ${SKY.clockOf(a.sun.set)}.`; }
  } catch (e) { console.error(e); $('read').textContent = 'That day could not be loaded. Choose it again to retry.'; } finally { going_ = false; FOOT.last = performance.now(); O.lift(); if (cal) cal.month(); ask(); }
}
const words = () => { recorded(); const { hr: hr_, night } = clock(), at_ = night ? S.hour : hr_, m_ = Math.round(at_ * 60); $('hr').value = S.day; if (document.activeElement !== $('hour')) $('hour').value = `${String(Math.floor(m_ / 60)).padStart(2, '0')}:${String(m_ % 60).padStart(2, '0')}`; document.querySelectorAll('#times button').forEach(b => b.setAttribute('aria-pressed', { dawn: !night && S.day < .01, dusk: !night && S.day > .99, night: !!night }[b.dataset.hour] ?? Math.abs(at_ - b.dataset.hour) < .02)); $('ex-o').textContent = S.ex === 1 ? 'true' : `× ${S.ex}`; const m = m_; $('hr-o').textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; $('mo-o').textContent = MONTHS[S.month - 1]; { const [y, mm, d] = dateNow(); $('date').textContent = `${d} ${MONTHS[mm - 1].slice(0, 3)} ${y}`; $('date').setAttribute('aria-label', `Calendar: ${d} ${MONTHS[mm - 1]} ${y}`); } $('clock').textContent = $('clock').title = SKY.clockOf(at_); $('clock').setAttribute('aria-label', `Time: ${SKY.clockOf(at_)}`); if (cal) cal.track(); $('wx-o').textContent = air.KINDS[air.kind].name; $('paris').setAttribute('aria-pressed', S.only > 0); };
document.querySelectorAll('[name=look]').forEach(r => r.addEventListener('change', () => { S.look = +r.value; S.only = 0; words(); ask(); }));
$('ex').addEventListener('input', e => { S.ex = +e.target.value; dirtySun = true; words(); ask(); });
const timed = (hour, day) => { S.hour = hour; if (day !== undefined) S.day = day; dirtySun = true; words(); feast(); ask(); };
$('hr').addEventListener('input', e => { S.day = +e.target.value; S.hour = null; timed(clock().hr); }); $('hour').addEventListener('input', e => { const [h, m] = e.target.value.split(':').map(Number); if (e.target.value) timed(h + m / 60); }); $('hour').addEventListener('blur', words);
document.querySelectorAll('#times button').forEach(b => b.addEventListener('click', () => { const h = b.dataset.hour; if (h === 'dawn' || h === 'dusk') timed(null, h === 'dawn' ? 0 : 1); else timed(h === 'night' ? 2 : +h); b.blur(); }));
// it snows on Paris from November to March: snow asked for in summer brings January, and a warm month turns snow to rain
$('wx').addEventListener('input', e => { air.kind = +e.target.value; if (telling) return; if (S.real) $('read').textContent = `${long_(S.date)}. The weather is your own choice now. Pick an hour in the calendar for that day’s own.`; S.real = false; air.real = null; if (air.kind === 4 && S.month > 3 && S.month < 11) FRANCE.pick(1); dirtySun = true; words(); ask(); });
$('mo').addEventListener('input', e => { S.month = +e.target.value; if (!dating) { S.doy = S.date = null; S.real = false; air.real = null; } if (!S.real && air.kind === 4 && S.month > 3 && S.month < 11) { air.kind = 3; $('wx').value = 3; } dirtySun = true; words(); if (!dating) feast(); ask(); month(S.month).catch(() => { $('read').textContent = 'That month could not be loaded. Move the slider again to retry.'; }); });
$('water').addEventListener('change', e => { S.water = e.target.checked; ask(); }); $('tags').addEventListener('change', ask);
$('paris').addEventListener('click', () => { S.only = S.only ? 0 : 1; if (S.only) { S.look = 1; $('look-rock').checked = true; const p = place(2.7, 49.0); go({ yaw: -.2, tilt: .95, far: 5.2, x: p[0], z: p[1] }); $('read').textContent = 'Gold: limestone 56 to 34 million years old. Lutetian stone, 48 to 41 million, is part of it; this map does not split them.'; } words(); ask(); });
$('home').addEventListener('click', () => { S.only = 0; words(); $('read').textContent = 'Tap the land for its height and rock.'; go({ ...HOME }); });
// ---------- down to the cathedral's ground, and back
const SITED = 'Paris round the cathedral: the island in the Seine and its two banks.'; let made = null;
const enter = () => CITY.go();
const holidays = (m, d) => m === 12 || m === 1 && d < 7, season = () => { const [, m, d] = dateNow(); return !!site && holidays(m, d); }, feast = () => made && made.noel ? made.noel.feast(season(), !!site && !!clock().night) : Promise.resolve(); let come = false;
const arrive = () => { if (!come) { come = true; const t = new Date(), v = [t.getFullYear(), t.getMonth() + 1, t.getDate()]; if (holidays(v[1], v[2]) && !S.date && S.month === 7 && S.hour === null) { dayOf(v.map(SKY.pad).join('-')); S.hour = 18; words(); } } feast(); };
const bay = () => { if (!$('bay').checked) { made.bay = false; ask(); return; } made.raise().then(ask, e => { console.error(e); $('bay').checked = false; $('read').textContent = 'The finished bay could not be loaded.'; }); };
$('trees').addEventListener('change', () => { made.trees.on = $('trees').checked; dirtySun = true; ask(); });
$('roots').addEventListener('change', () => { made.dig($('roots').checked).then(() => { $('read').textContent = made.roots ? 'The ground is lifted off. Lines mark where the houses stand; the trees are drawn bare.' : site ? SITED : 'Tap the land for its height and rock.'; dirtySun = true; ask(); }, e => { console.error(e); $('roots').checked = false; made.trees.bare = false; $('read').textContent = 'The roots could not be loaded.'; ask(); }); });
$('city').addEventListener('change', () => { made.city($('city').checked); dirtySun = true; ask(); });
$('site').addEventListener('click', enter); $('bay').addEventListener('change', bay); $('above').addEventListener('click', () => go(site.above())); $('garden').addEventListener('click', () => go(site.garden(fit))); $('stand').addEventListener('click', () => go(site.stand(fit)));
$('nave').addEventListener('click', () => { glide = null; indoors(() => { if (site) Object.assign(V, site.inside(fit)); }); });
$('leave').addEventListener('click', () => { glide = null; CITY.fade(); CITY.off(); $('site').focus({ preventScroll: true }); go({ ...HOME }, 2200); });
addEventListener('resize', ask); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ask); const themeWatch = new MutationObserver(ask); themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
cal = CALENDAR({ button: $('date'), clock: $('clock'), exact: $('hour'), quick: document.querySelectorAll('#times button'), real: () => S.real && !!site, picked: dated, hour: h => { if (SKY.sum(dateNow()) && !(made && made.noel && made.noel.on)) { S.date = dateNow(); S.doy ??= DAYS[S.date[1] - 1] + S.date[2]; S.real = true; } $('hour').value = SKY.clockOf(h); $('hour').dispatchEvent(new Event('input')); }, now: () => ({ date: dateNow(), h: S.hour ?? clock().hr }) });
const heard = HEARD({ site: () => site, eye: () => eye, V, FOOT, air, date: dateNow, weather: () => S.real && site ? SKY.weather(moment_()) : null, bay: () => !!(site && site.church && site.church()) }); glow = GLOW(gl, { song: heard.song, over: t => { if (!site || !site.inside_ || busy || OPENING.on || !shown || shown.from) return false; lay_over(t, null, 1); } }); words(); window.FRANCE = { season, feast, words, heard, get glow() { return glow; }, dayOf, dated, again: () => { if (shown && !shown.from) wetted(shown.t); }, enter, at: () => site, pick: m => { $('mo').value = m; $('mo').dispatchEvent(new Event('input')); }, V, S, ask, draw, stir: () => { stir = performance.now(); }, sun: () => { dirtySun = true; } };
if (!gl) $('read').textContent = 'This browser cannot draw the model: it needs WebGL 2.'; else start().catch(e => { $('read').textContent = 'The land could not be loaded. Reload the page to try again.'; console.error(e); });
}
