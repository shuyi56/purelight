// The fourteen gilt chandeliers of the nave (EXPERIMENTAL). Written by tools/solvers/metal/lustre/page.py; the shapes are lustre.py's.
// hangLustres(g, church, show, folder, within) -> draw(W, E, light, quick, tall): after the church, into the same picture and depth. It draws no mirror picture and asks for none: its brass shows the church's own mirror of the nave's middle (church.mirrors), looked up from where the chandelier hangs.
// One eighth of a chandelier is stored, at three finenesses, and set down eight times round each stem: three calls a picture at most.
const hangLustres = async (g, church, show, folder, within) => {
  const LEVELS = [[42483, 182898], [13503, 56496], [2540, 10626]], UNIT = 0.0002, LAMPS = [[0.8855, -0.2373, 0.4335], [0.9167, 0.0, 0.4335], [0.8855, 0.2373, 0.4335], [0.5994, -0.1192, 0.9215], [0.5994, 0.1192, 0.9215]];
  const RIM = 4.65, X = 7.05, AT = []; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) AT.push([s * X, -22.4 + 5.6 * i, RIM]);      // the first seven openings of each arcade from the west; the hook meets the crown of the arch, 10.43 m up
  const b = new Uint8Array(await bytes(folder + 'lustres.bin')), pause = () => new Promise(r => setTimeout(r)); let i = 0;
  const words = (n, w) => { const o = new Int16Array(n * w), N = n * w; let v = 0; for (let c = 0, k = 0; c < w; c++) for (let q = 0; q < n; q++, k++) { const d = b[i + k] | b[i + N + k] << 8; v += d & 1 ? -(d + 1 >> 1) : d >> 1; o[q * w + c] = v; } i += 2 * N; return o; };
  const small = n => { const o = new Uint8Array(n * 4); let v = 0; for (let c = 0; c < 4; c++) for (let q = 0; q < n; q++) o[q * 4 + c] = v = v + b[i++] & 255; return o; };
  const told = []; for (const [n, t] of LEVELS) { told.push([words(n, 4), small(n), new Uint16Array(words(t, 1).buffer)]); await pause(); }
  const VS = `#version 300 es
in vec4 aP,aN;uniform mat4 uV;uniform vec3 uAt[14];out vec3 vQ,vB;centroid out vec3 vN;centroid out float vO;flat out int vM;flat out vec2 vT;
void main(){float a=float(gl_InstanceID&7)*.7853981634;vT=vec2(cos(a),sin(a));vQ=aP.xyz*${UNIT.toFixed(6)};vN=aN.xyz;vO=aN.w;vM=int(aP.w);vB=vec3(vQ.x*vT.x-vQ.y*vT.y,vQ.x*vT.y+vQ.y*vT.x,vQ.z)+uAt[gl_InstanceID>>3];gl_Position=uV*vec4(vB,1.);}`;
  // brass: polished under its tinted varnish: the church's brass seen twice through a film that passes .97, .90 and .50 of red, green and blue (INFERRED from shellac with chrome yellow), as smooth as the church's burnished gilding. It mirrors the church round it as bay.js's `metal` does; where other metal shuts it in, light goes on from brass to brass. Then the lamps' own glints: five in an eighth, and the two eighths beside it
  const FS = `#version 300 es
precision highp float;precision highp int;in vec3 vQ,vB;centroid in vec3 vN;centroid in float vO;flat in int vM;flat in vec2 vT;uniform vec3 uE,uI,uS;uniform samplerCube uB;uniform bool uNear;out vec4 o;
const vec3 BRASS=vec3(.847,.582,.104);const float ROUGH=.12,FILM=.0707;const vec3 LAMP[5]=vec3[5](${LAMPS.map(l => `vec3(${l.map(v => v.toFixed(4))})`)});
const vec3 GLOW=vec3(1.,.83,.6)/.85;const float WHITE=13500.,CD=20.;/* a lamp: 250 lumens every way, INFERRED from 2.5 W flame-shaped LEDs, over a skin that shows 10 cm2 */ // cd/m2 that the page calls 1: its sun, 1.77 on white stone, is 75 000 lux
${show}
vec3 out_(vec3 v){return vec3(v.x*vT.x-v.y*vT.y,v.x*vT.y+v.y*vT.x,v.z);}vec3 in_(vec3 v){return vec3(v.x*vT.x+v.y*vT.y,-v.x*vT.y+v.y*vT.x,v.z);}
vec3 round_(vec3 d,float wide){vec3 a=max(abs(d),1e-4),t=(vec3(17.,60.,16.)-sign(d)*vec3(vB.x,0.,vB.z-16.))/a;return textureLod(uB,vB+d*min(min(t.x,t.y),t.z)-uS,log2(max(1.,wide*40.74*2.6))).rgb;}
vec3 lamp_(int k){vec3 l=LAMP[k%5];float t=float(k/5-1)*.7071068,c=k/5==1?1.:.7071068;return vec3(l.x*c-l.y*t,l.x*t+l.y*c,l.z)-vQ;}
vec3 near_(vec3 n){float s=0.;for(int k=0;k<15;k++){vec3 l=lamp_(k);float d=max(dot(l,l),4e-4);s+=max(dot(n,l),0.)/(d*sqrt(d));}return s*GLOW*CD/(3.1416*WHITE);}// the lamps' light on a matt face
void main(){vec3 e=normalize(uE-vB),n=normalize(out_(vN));float free=clamp(vO,.02,1.);if(vM==2){vec3 f=GLOW*uI*CD*1000./WHITE;float m=max(f.r,max(f.g,f.b));o=vec4(show(m>1.?mix(vec3(1.),f/m,1./m):f),1.);return;}
 n=dot(n,e)<.02?normalize(n+e*(.02-dot(n,e))):n;if(vM!=0){vec3 c=vM==1?vec3(.80,.74,.58):vM==3?vec3(.33,.012,.016):vec3(.05);o=vec4(show(c*uI*(round_(n,.6)*free+(vM==1?near_(in_(n)):vec3(0.)))),1.);return;}
 vec3 nx=dFdx(n),ny=dFdy(n);float dot_=length(fwidth(vB))/.02,wide=min(sqrt(ROUGH*ROUGH+min(dot(nx,nx)+dot(ny,ny),4.)/6.+.25*min(dot_*dot_,1.)),1.),v=dot(n,e),f=.0397+.9603*pow(1.-v,5.);vec3 m=reflect(-e,n),q=BRASS*(1.-f),a=uI*(q*round_(m,wide)*free/(1.-BRASS*(1.-free))+f*free*round_(m,max(FILM,wide-ROUGH)));
 if(uNear){vec3 el=in_(e),nl=in_(n),s=vec3(0.);float r=wide*wide,r2=r*r;for(int k=0;k<15;k++){vec3 l=lamp_(k);float d=dot(l,l);l/=sqrt(d);float c1=dot(nl,l);if(c1<=0.)continue;vec3 h=normalize(l+el);float z=dot(nl,h),y=max(dot(el,h),.1),b=z*z*(r2-1.)+1.;s+=r2/(12.566*b*b*y*y)*c1/max(d,.004)*GLOW;}a+=q*uI*s*free*CD/WHITE;}
 o=vec4(show(a),1.);}`;
  const lent = church.lend(), D = lent.dusk, f3 = a => a.map(v => (+v).toFixed(5)).join(), cut = (s, a, b) => { if (!(a instanceof RegExp ? a.test(s) : s.includes(a))) throw Error('lustres night: ' + a); return s.replace(a, () => b); };
  // by night: the same brass among its own forty lamps, mirroring stone as bright as the solved light on it
  let FN = cut(FS, show, lent.TONE + 'vec3 printed(vec3 a){return tone(a);}' + lent.SEEN); for (const [a, b] of [['WHITE=13500.', 'WHITE=.31831'], ['GLOW=vec3(1.,.83,.6)/.85', 'GLOW=vec3(' + f3(D.candle) + ')'], ['uniform samplerCube uB;', 'uniform highp sampler3D uB;'], [/float m=max\(f\.r[^;]*;o=vec4\(show\([^;]*;return;/, 'o=vec4(1.,.985,.94,1.);return;'],
    [/vec3 round_\(vec3 d,float wide\)\{.*\n/, `vec3 around(vec3 b,vec3 n){vec3 m=vec3(b.x<0.?-1.:1.,1.,1.),z=vec3(${f3(D.size)}),q=(b*m+n*m*.84-vec3(${f3(D.low)}))/vec3(${f3(D.step)})+.5,p=clamp(q,vec3(.5),z-.5),w=n*n,t=vec3(0.);n*=m;for(int i=0;i<3;i++){if(w[i]<.004)continue;float k=n[i]<0.?float(i+3):float(i);vec3 c=textureLod(uB,vec3((p.x+k*z.x)/(6.*z.x),p.y/z.y,p.z/z.z),0.).rgb;t+=w[i]*c*c*c;}return t*${D.most.toFixed(4)};}
vec3 round_(vec3 d,float wide){vec3 a=max(abs(d),1e-3);float s=vB.x<0.?-1.:1.,x=vB.x*s,dx=d.x*s,t=min(min(dx>0.?(18.-x)/a.x:(x+6.2)/a.x,d.z<0.?vB.z/a.z:max(12.-vB.z,.5)/a.z),20.);return vec3(${lent.stone})*around(vB+d*t,-d);}\n`]]) FN = cut(FN, a, b);
  const day_ = await made_(FS), dark_ = await made_(FN);
  async function made_(FS) { let p, u; const make = (k, s) => { const q = g.createShader(k); g.shaderSource(q, s); g.compileShader(q); g.attachShader(p, q); };
  within(() => { p = g.createProgram(); make(g.VERTEX_SHADER, VS); make(g.FRAGMENT_SHADER, FS); g.bindAttribLocation(p, 0, 'aP'); g.bindAttribLocation(p, 1, 'aN'); g.linkProgram(p); });
  const side = g.getExtension('KHR_parallel_shader_compile'); if (side) for (let k = 0; k < 400 && !within(() => g.getProgramParameter(p, side.COMPLETION_STATUS_KHR)); k++) await new Promise(r => setTimeout(r, 25));
  within(() => { if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error('lustres: ' + g.getProgramInfoLog(p) + g.getAttachedShaders(p).map(s => g.getShaderInfoLog(s))); u = {}; for (const n of ['uV', 'uAt', 'uE', 'uI', 'uS', 'uB', 'uNear', 'uSettled']) u[n] = g.getUniformLocation(p, n); }); return { p, u }; }
  let vaos; within(() => { vaos = told.map(([P, D, I]) => { const v = g.createVertexArray(); g.bindVertexArray(v); for (const [l, d, k, n] of [[0, P, g.SHORT, false], [1, D, g.BYTE, true]]) { g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 4, k, n, 0, 0); } g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, I, g.STATIC_DRAW); g.bindVertexArray(null); return [v, I.length]; }); });
  return (W, E, light, quick, tall) => {
    const s = (church.mirrors || []).filter(s => s.t && Math.abs(s.e[0]) < 1 && Math.abs(s.e[1]) < 1)[0]; if (!s && !church.night) return;             // the mirror of the nave's middle, made with the church
    const row = k => [W[k], W[4 + k], W[8 + k], W[12 + k]], R = [0, 1, 3].map(row), long = R.map(r => Math.hypot(r[0], r[1], r[2])), sets = [[], [], []];
    for (const a of AT) { const c = [a[0], a[1], a[2] + 2.58], r = 3.4, [x, y, w] = R.map(q => q[0] * c[0] + q[1] * c[1] + q[2] * c[2] + q[3]); if (w < -r * long[2] || Math.abs(x) > w + r * Math.hypot(long[0], long[2]) || Math.abs(y) > w + r * Math.hypot(long[1], long[2])) continue;
      const away = Math.max(.3, Math.hypot(a[0] - E[0], a[1] - E[1], a[2] - E[2]) - 1), px = tall * long[1] / long[2] / away; sets[px > 330 && !quick ? 0 : px > 75 ? 1 : 2].push(a); }      // px: points the chandelier's height covers
    const dark = church.night, { p, u } = dark ? dark_ : day_; g.useProgram(p); if (dark) g.uniform1f(u.uSettled, church.dim(E, W)); g.uniformMatrix4fv(u.uV, false, W); g.uniform3fv(u.uE, E); g.uniform3fv(u.uI, !dark && light.eye || [1, 1, 1]); g.uniform3fv(u.uS, s ? s.e : E); g.uniform1i(u.uB, 0); g.activeTexture(g.TEXTURE0); g.bindTexture(dark ? g.TEXTURE_3D : g.TEXTURE_CUBE_MAP, dark ? church.lend().evening : s.t); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthMask(true);
    sets.forEach((q, k) => { if (!q.length) return; g.uniform3fv(u.uAt, q.flat()); g.uniform1i(u.uNear, 1) /* moving or far, the lamps light the brass: left out, the gilding went dull as the view began to turn */; g.bindVertexArray(vaos[k][0]); g.drawElementsInstanced(g.TRIANGLES, vaos[k][1], g.UNSIGNED_SHORT, 0, 8 * q.length); });
    g.bindVertexArray(null); g.bindTexture(dark ? g.TEXTURE_3D : g.TEXTURE_CUBE_MAP, null); return sets.map(q => q.length);
  };
};
