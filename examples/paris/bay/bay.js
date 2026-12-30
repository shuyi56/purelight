{
// Reads and draws the nave (nave_model.py) and, where bay.json names it, the west front with its towers (front_model.py) and the crossing with its two arms (cross_model.py) with WebGL 2: each part is stored once and drawn wherever it stands.
// where: [scale x, y, (z,) shift x, y, z]. turn: x and y change places first. bay: the part is bay.json's own of that number, set down again. Matrices are column-major Float32Arrays.
//   const bay = await loadBay(gl, 'folder/');
//   bay.shade(sun);                      once, and again when the sun moves: the bay's own shadow
//   bay.draw(view, place, eye, light);   after the ground: stone, oak, slate and iron, then the panes. eye: in the world
//   Both take one more argument, quick: true draws an eighth of the triangles, joints closed, for while the view or the sun moves.
// place: the bay's metres (x across the nave, y along it, z up from the floor) to the world's; a turn, a shift and one scale, no mirror: with y toward the east end, +x is the south side. view: world to screen. sun: toward the sun, in the bay's metres, length 1.
// light: { sun:[r,g,b], sky:[r,g,b], bounce:[r,g,b] } in linear light. The step from light to screen is the third argument of loadBay, a glsl vec3 show(vec3).
// bay.opens(eye in the bay's metres) says how much to brighten the whole picture when the eye stands inside.
// bay.depth and bay.toSun let the ground take the bay's shadow (the floor in index.html).
async function loadBay(gl, base = '', show = 'vec3 show(vec3 c){return pow(clamp(c,0.,1.),vec3(1./2.2));}') {
  const get = async f => { const r = await fetch(base + f); if (!r.ok) throw Error(f + ': ' + r.status); return r; };
  const J = await (await get('bay.json')).json();
  const [bin, blob] = await Promise.all([get('bay.bin').then(r => r.arrayBuffer()), get(J.panes.file).then(r => r.blob())]);
  const front = J.front && await (await get(J.front + '.json')).json(), more = front && await (await get(J.front + '.bin')).arrayBuffer();
  const cross = J.cross && await (await get(J.cross + '.json')).json(), third = cross && await (await get(J.cross + '.bin')).arrayBuffer();
  const east = J.east && await (await get(J.east + '.json')).json(), fourth = east && await (await get(J.east + '.bin')).arrayBuffer();
  const spire = J.spire && await (await get(J.spire + '.json')).json(), fifth = spire && await (await get(J.spire + '.bin')).arrayBuffer(); if (spire) J.reach[3] = Math.max(J.reach[3], spire.top);
  const picture = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const program = (v, f) => {
    const p = gl.createProgram(), u = {};
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n' + s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const SHADE = `uniform sampler2DShadow uD;uniform mat4 uS;
float lit(vec3 b,vec3 n){vec4 q=uS*vec4(b+n*.08,1.);q.xyz=q.xyz*.5+.5;if(any(lessThan(q.xyz,vec3(0.)))||any(greaterThan(q.xyz,vec3(1.))))return 1.;
 float s=0.;vec2 e=1./vec2(textureSize(uD,0));for(int i=0;i<9;i++)s+=texture(uD,vec3(q.xy+e*(vec2(i%3,i/3)-1.),q.z-.0012));return s/9.;}`;
  // daylight that reaches each place, from six sides: light solved through the stones (nave_model.py, daylight), sky and ground apart
  const FAR = (-J.reach[1] - J.long).toFixed(3), floats = a => a.map(v => v.toFixed(4)).join();
  const sky = Q => { const cell = `vec3(${floats(Q.step.map(v => v * .9))})`; return `uniform highp sampler3D uY;
vec2 day(vec3 b,vec3 n){vec3 z=vec3(${floats(Q.size)});${Q.widen
    ? `vec3 m=vec3(b.x<0.?-1.:1.,1.,1.);vec3 q=vec3(abs(b.x),b.yz);n*=m;q+=n*${cell};if(b.x<0.&&q.x>${Q.widen[1].toFixed(2)})q.x=(q.x+${(Q.widen[1] * (Q.widen[0] - 1)).toFixed(4)})/${Q.widen[0].toFixed(5)};float over=0.;`
    : Q.half ? `vec3 m=vec3(b.x<0.?-1.:1.,1.,1.);n*=m;vec3 q=vec3(abs(b.x),b.yz)+n*${cell};float over=smoothstep(33.3,34.3,b.z);`
    : Q.about ? `float a=b.y-${Q.about.toFixed(3)};vec3 m=vec3(b.x<0.?-1.:1.,a<0.?-1.:1.,1.);n*=m;vec3 q=vec3(abs(b.x),abs(a),b.z)+n*${cell};float over=0.;`
    : `float f=b.y>${(J.about || 1e6).toFixed(3)}?-1.:1.,s=(mod((f>0.?b.y:${(2 * (J.about || 0)).toFixed(3)}-b.y)+2.8,5.6)-2.8)*f;vec3 m=vec3(b.x<0.?-1.:1.,s<0.?-1.:1.,1.);n*=m;vec3 q=vec3(abs(b.x),abs(s),b.z)+n*${cell};float y=b.y+n.y*.4*m.y,over=max(smoothstep(33.,35.,b.z),smoothstep(.0,.3,max(${FAR}*-1.-y,y-${(J.reach[2] - J.long).toFixed(3)})));`}
 vec3 p=clamp((q-vec3(${floats(Q.low)}))/vec3(${floats(Q.step)})+.5,vec3(.5),z-.5);
 vec3 w=n*n;vec2 t=vec2(0.);for(int i=0;i<3;i++){if(w[i]<.004)continue;float q=(n[i]<0.?float(i+3):float(i));vec2 v=textureLod(uY,vec3((p.x+q*z.x)/(6.*z.x),p.y/z.y,p.z/z.z),0.).rg;t+=w[i]*v*v;}
 return mix(t,vec2(n.z*.5+.5,.5-n.z*.5),over);}`; };
  const lit = Q => program(`in vec3 aP;in vec4 aS;in vec4 aT;uniform mat4 uV,uM;uniform vec4 uK;uniform bool uW;invariant gl_Position;out vec3 vB;void main(){vB=aP*uK.x+uK.yzw;vB=(uW?vB.yxz:vB)*aS.xyz;vB=vec3(vB.x*aS.w-vB.y*aT.w,vB.x*aT.w+vB.y*aS.w,vB.z)+aT.xyz;gl_Position=uV*uM*vec4(vB,1.);}`,
    `in vec3 vB;uniform vec3 uC,uSun,uL,uA,uG,uEye;uniform float uRough;uniform bool uQuick;out vec4 o;${SHADE}
float one(vec3 b,vec3 n){vec4 q=uS*vec4(b+n*.08,1.);q.xyz=q.xyz*.5+.5;return any(lessThan(q.xyz,vec3(0.)))||any(greaterThan(q.xyz,vec3(1.)))?1.:texture(uD,vec3(q.xy,q.z-.0012));}${sky(Q)}${show}
void main(){vec3 e=normalize(uEye-vB),n=normalize(cross(dFdx(vB),dFdy(vB)));if(dot(n,e)<0.)n=-n;
 float c=max(dot(n,uSun),0.);if(c>0.)c*=uQuick?one(vB,n):lit(vB,n);vec2 d6=day(vB,n);vec3 a=uC*(uL*c+uA*d6.x+uG*d6.y);
 if(uRough>0.){vec3 h=normalize(e+uSun);float r=uRough*uRough,d=dot(n,h);d=d*d*(r*r-1.)+1.;a+=uL*c*.04*r*r/(4.*d*d+1e-6)+uA*.04*pow(1.-max(dot(n,e),0.),5.)*12.;}
 o=vec4(show(a),1.);}`);
  const cast = program(`in vec3 aP;in vec4 aS;in vec4 aT;uniform mat4 uV,uM;uniform vec4 uK;uniform bool uW;invariant gl_Position;void main(){vec3 vB=aP*uK.x+uK.yzw;vB=(uW?vB.yxz:vB)*aS.xyz;vB=vec3(vB.x*aS.w-vB.y*aT.w,vB.x*aT.w+vB.y*aS.w,vB.z)+aT.xyz;gl_Position=uV*uM*vec4(vB,1.);}`, 'void main(){}');
  // a pane adds nothing of its own but 4 % of the sky it mirrors at each face; what is behind it comes through times its colour
  const PANE = `in vec4 aQ;uniform mat4 uV,uM;out vec2 vT;out vec3 vB;void main(){vT=aQ.xy;`;
  const pane = program(`${PANE}vB=vec3(aQ.z,aQ.w,mix(${J.panes.top.toFixed(4)},${J.panes.foot.toFixed(4)},aQ.y));gl_Position=uV*uM*vec4(vB,1.);}`,
    `in vec2 vT;in vec3 vB;uniform sampler2D uP;uniform vec3 uEye,uA;uniform int uPart;out vec4 o;${show}
void main(){vec4 t=texture(uP,vT);if(t.a<.5)discard;vec3 e=normalize(uEye-vB);float f=.04+.96*pow(1.-abs(dot(e,normalize(cross(dFdx(vB),dFdy(vB))))),5.);
 if(uPart==0)o=vec4(t.rgb*pow(1.-f,1./2.2),1.);else o=vec4(show(uA*f),1.);}`);
  const store = (a, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, a, gl.STATIC_DRAW); return b; };
  gl.bindVertexArray(null);
  const files = new Map(), stored = b => files.get(b) || files.set(b, store(new Uint8Array(b))).get(b);
  const six = w => w.length === 5 ? [w[0], w[1], 1, w[2], w[3], w[4]] : w;      // [mirror or stretch x, y, z, move x, y, z], and last, if there, the degrees it is turned about its own upright before it is moved
  const model = (parts, quick, light, own) => {
  const body = lit(light), made = (g, bin = own) => {
    const P = stored(bin);
    let I = g.triangles ? new Uint32Array(new Uint16Array(bin, g.tri_at, g.triangles * 3)) : null;
    if (!I) { const F = J.forms[g.form], c = Math.max(...F.flat()) + 1, n = g.corners / c; I = new Uint32Array(n * F.length * 3); for (let i = 0, k = 0; i < n; i++) for (const t of F) for (const q of t) I[k++] = i * c + q; }
    const E = store(I, gl.ELEMENT_ARRAY_BUFFER), W = store(new Float32Array(g.where.flatMap(w => { const q = six(w), a = (w[6] || 0) * Math.PI / 180; return [q[0], q[1], q[2], Math.cos(a), q[3], q[4], q[5], Math.sin(a)]; })));
    const box = new Int16Array(bin, g.at, g.corners * 3), half = [0, 0, 0]; for (let i = 0; i < box.length; i++) half[i % 3] = Math.max(half[i % 3], Math.abs(box[i]) * J.metres);
    const swap = g.turn ? [1, 0, 2] : [0, 1, 2], stands = g.where.map(w => { const s = six(w), t = (w[6] || 0) * Math.PI / 180, c = Math.cos(t), i = Math.sin(t), m = swap.map((a, k) => g.middle[a] * s[k]), h = swap.map((a, k) => half[a] * Math.abs(s[k])), C = Math.abs(c), I = Math.abs(i); return [c * m[0] - i * m[1] + s[3], i * m[0] + c * m[1] + s[4], m[2] + s[5], C * h[0] + I * h[1], I * h[0] + C * h[1], h[2]]; });     // each one's box: middle, half sides
    const vao = p => {
      const v = gl.createVertexArray(); gl.bindVertexArray(v);
      for (const [name, b, n, type, stride, at, each] of [['aP', P, 3, gl.SHORT, 6, g.at, 0], ['aS', W, 4, gl.FLOAT, 32, 0, 1], ['aT', W, 4, gl.FLOAT, 32, 16, 1]]) { const l = gl.getAttribLocation(p.p, name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, type, false, stride, at); gl.vertexAttribDivisor(l, each); if (each) v[name] = l; }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, E); gl.bindVertexArray(null); return v;
    };
    return { ...g, turn: g.turn ? 1 : 0, n: I.length, times: g.where.length, W, stands, k: [J.metres, ...g.middle], colour: J.colours[g.matter], rough: J.rough[g.matter] || 0, seen: vao(body), cast: vao(cast) };
  };
  const all = parts.map(g => 'bay' in g ? made({ ...J.parts[g.bay], turn: 0, ...g }, bay0) : made(g));
  const few = quick.map(q => { const where = q.of.flatMap(i => parts[i].where), o = 'bay' in q && J.quick[q.bay]; return o ? made({ ...J.parts[o.as], ...o, turn: q.turn, where }, bay0) : made({ ...parts[q.as], ...q, where }); });
  const cube = gl.createTexture(); {                                       // the six sides side by side along x
    const [nx, ny, nz] = light.size, a = new Uint8Array(own, light.at, nx * ny * nz * 12), b = new Uint8Array(a.length);
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) for (let s = 0; s < 6; s++) for (let c = 0; c < 2; c++) b[(((z * ny + y) * 6 + s) * nx + x) * 2 + c] = a[(((z * ny + y) * nx + x) * 6 + s) * 2 + c];
    gl.bindTexture(gl.TEXTURE_3D, cube); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG8, nx * 6, ny, nz, 0, gl.RG, gl.UNSIGNED_BYTE, b); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
  }
  return { all, few, body, cube, light, bin: own };
  };
  const bay0 = bin, models = [model(J.parts, J.quick, J.light, bin)]; if (front) models.push(model(front.parts, front.quick, front.light, more)); const third_ = cross && model(cross.parts, cross.quick, cross.light, third); if (third_) models.push(third_); const fourth_ = east && model(east.parts, east.quick, east.light, fourth); if (fourth_) models.push(fourth_); if (spire) models.push(model(spire.parts, spire.quick, spire.light, fifth));
  const x = J.panes.x, h = J.panes.half, Q = [];
  for (const y of J.panes.bays) for (const k of [1, -1]) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) Q.push(u, v, k * x, y + k * h * (1 - 2 * u));
  for (const [px, py] of cross ? cross.panes : []) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) Q.push(u, v, px + h * cross.along * (1 - 2 * u), py);
  for (const [px, py, dx, dy] of east ? east.panes : []) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) Q.push(u, v, px + dx * (1 - 2 * u), py + dy * (1 - 2 * u));
  const pv = gl.createVertexArray(); gl.bindVertexArray(pv); store(new Float32Array(Q)); { const l = gl.getAttribLocation(pane.p, 'aQ'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0); } gl.bindVertexArray(null);
  const texture = (fill, least, most) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); fill(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, least); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, most); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const glass = texture(() => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture); gl.generateMipmap(gl.TEXTURE_2D); }, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
  const N = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), depth = texture(() => gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, N, N), gl.LINEAR, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const ONE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  // of each part, the runs of places whose box reaches into the view; without m, all
  // `out`: the eye is outdoors, 40 m off or more, and moving; the vaults and their arches, which the roofs, floors and walls hide from there, are left out (.2 % of the picture's points change). East of the open end they stay
  const HIDDEN = /vault|cross arches|crossing (arches|side arches|piers)|oak frame|rafters|boards/, ABOVE = /spire|slates|boards|round roof|oak frame|wall heads/, runs = (parts, m, out_, in_) => parts.map(g => {      // ABOVE: over the vaults, never seen from the floor
    if (!m) return [[0, g.times]]; const out = []; if (out_ && HIDDEN.test(g.name) || in_ && ABOVE.test(g.name)) return out;
    g.stands.forEach((b, i) => {
      const row = k => [m[k], m[k + 4], m[k + 8], m[k + 12]], w = row(3); let seen = true;
      for (let k = 0; k < 3 && seen; k++) for (const s of [1, -1]) { const p = row(k).map((v, a) => w[a] + s * v); if (p[0] * b[0] + p[1] * b[1] + p[2] * b[2] + p[3] + Math.abs(p[0]) * b[3] + Math.abs(p[1]) * b[4] + Math.abs(p[2]) * b[5] < 0) { seen = false; break; } }
      if (seen) { const l = out[out.length - 1]; if (l && l[0] + l[1] === i) l[1]++; else out.push([i, 1]); }
    }); return out;
  });
  const put = (g, v, run) => { if (!run.length) return; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, g.W); for (const [from, n] of run) { gl.vertexAttribPointer(v.aS, 4, gl.FLOAT, false, 32, from * 32); gl.vertexAttribPointer(v.aT, 4, gl.FLOAT, false, 32, from * 32 + 16); gl.drawElementsInstanced(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0, n); } };
  const depths = (quick, seen) => { for (const m of models) (quick ? m.few : m.all).forEach((g, i) => { gl.uniform4fv(cast.u.uK, g.k); gl.uniform1i(cast.u.uW, g.turn); put(g, g.cast, seen ? seen.get(m)[i] : [[0, g.times]]); }); };
  const within = p => Math.abs(p[0]) < (cross && Math.abs(p[1] - J.about) < 7.5 ? 24 : 19) && p[2] < 33 && p[1] > J.reach[1] + J.long && p[1] < J.reach[2] - J.long;
  const afar = p => p[1] < J.reach[2] - J.long && Math.hypot(Math.max(0, Math.abs(p[0]) - 19), Math.max(0, J.reach[1] + J.long - p[1]), Math.max(0, p[2] - 33)) > 40;
  const bay = {
    depth, toSun: new Float32Array(16), sun: [0, 0, 1], json: J, SHADE, program,
    shade(sun, quick) {
      const l = Math.hypot(...sun), z = sun.map(v => v / l), a = Math.hypot(z[0], z[1]) > .05 ? [-z[1], z[0], 0] : [1, 0, 0], m = Math.hypot(...a), X = a.map(v => v / m), Y = [z[1] * X[2] - z[2] * X[1], z[2] * X[0] - z[0] * X[2], z[0] * X[1] - z[1] * X[0]];
      const S = bay.toSun; bay.sun = z; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (let i = 0; i < 8; i++) { const R = J.reach, c = [i & 1 ? R[0] : -R[0], R[i & 2 ? 2 : 1], i & 4 ? R[3] : 0]; [X, Y, z].forEach((d, k) => { const t = d[0] * c[0] + d[1] * c[1] + d[2] * c[2]; lo[k] = Math.min(lo[k], t); hi[k] = Math.max(hi[k], t); }); }
      [X, Y, z].forEach((d, k) => { const s = 2.02 / (hi[k] - lo[k]) * (k === 2 ? -1 : 1), t = -(hi[k] + lo[k]) / 2 * s; for (let j = 0; j < 3; j++) S[j * 4 + k] = d[j] * s; S[12 + k] = t; }); S[15] = 1;
      const was = gl.getParameter(gl.VIEWPORT), at = gl.getParameter(gl.FRAMEBUFFER_BINDING), blend = gl.isEnabled(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, N, N); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(cast.p); gl.uniformMatrix4fv(cast.u.uV, false, S); gl.uniformMatrix4fv(cast.u.uM, false, ONE); 
      depths(quick);
      gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, at); gl.viewport(...was); if (blend) gl.enable(gl.BLEND);
    },
    // how much wider the eye opens standing at a place in the bay's metres: half the way, in stops, to what daylight there lacks (GUESSED; eyes adapt further, but slowly)
    opens(p) {
      const c = cross && Math.abs(p[1] - J.about) < 7.5 && Math.abs(p[0]) < 24, a4 = !c && east && p[1] > J.choir, f = !c && front && p[1] < J.west, m = c ? third_ : a4 ? fourth_ : models[f ? 1 : 0], Q6 = m.light, [nx, ny, nz] = Q6.size, a = new Uint8Array(m.bin, Q6.at), far = J.about && p[1] > J.about ? 2 * J.about - p[1] : p[1];
      const s = c ? Math.abs(p[1] - J.about) : f || a4 ? p[1] : Math.abs(((far + 2.8) % 5.6 + 5.6) % 5.6 - 2.8), i = [Math.abs(p[0]), s, p[2]].map((v, k) => Math.max(0, Math.min([nx, ny, nz][k] - 1, Math.round((v - Q6.low[k]) / Q6.step[k]))));
      if (Math.abs(p[0]) > (c ? 24 : 19) || p[2] > (f && Math.abs(p[0]) > 7 ? 62 : 33) || p[1] < J.reach[1] + J.long || p[1] > J.reach[2] - J.long) return 1;
      let t = 0; for (let k = 0; k < 6; k++) t += (a[(((i[2] * ny + i[1]) * nx + i[0]) * 6 + k) * 2] / 255) ** 2 / 6; return Math.min(3.5, Math.max(1, (.5 / Math.max(t, .01)) ** .5));
    },
    draw(view, place, eye, light, quick) {
      const M = place, k2 = M[0] ** 2 + M[1] ** 2 + M[2] ** 2, E = [0, 4, 8].map(c => (M[c] * (eye[0] - M[12]) + M[c + 1] * (eye[1] - M[13]) + M[c + 2] * (eye[2] - M[14])) / k2);     // the eye in the bay's metres
      const W = new Float32Array(16); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) for (let a = 0; a < 4; a++) W[i * 4 + k] += view[a * 4 + k] * M[i * 4 + a];
      const seen = new Map(models.map(m => [m, runs(quick ? m.few : m.all, W, quick && afar(E), quick && within(E))]));
      const law = gl.getParameter(gl.DEPTH_FUNC); gl.enable(gl.DEPTH_TEST);           // depths first, so that each pixel is lit once and not for every stone behind it
      gl.colorMask(false, false, false, false); gl.useProgram(cast.p); gl.uniformMatrix4fv(cast.u.uV, false, view); gl.uniformMatrix4fv(cast.u.uM, false, place); if (!quick || within(E)) depths(quick, seen); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL);
      for (const m of models) { const { all, few, body, cube } = m, u = body.u; gl.useProgram(body.p); gl.uniform1i(u.uQuick, quick ? 1 : 0); gl.enable(gl.DEPTH_TEST); gl.uniformMatrix4fv(u.uV, false, view); gl.uniformMatrix4fv(u.uM, false, place); gl.uniformMatrix4fv(u.uS, false, bay.toSun); 
      gl.uniform3fv(u.uSun, bay.sun); gl.uniform3fv(u.uL, light.sun); gl.uniform3fv(u.uA, light.sky); gl.uniform3fv(u.uG, light.bounce); gl.uniform3fv(u.uEye, E); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, depth); gl.uniform1i(u.uD, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, cube); gl.uniform1i(u.uY, 1); gl.activeTexture(gl.TEXTURE0);
      (quick ? few : all).forEach((g, i) => { gl.uniform3fv(u.uC, g.colour); gl.uniform1f(u.uRough, g.rough); gl.uniform4fv(u.uK, g.k); gl.uniform1i(u.uW, g.turn); put(g, g.seen, seen.get(m)[i]); }); }
      gl.useProgram(pane.p); gl.uniformMatrix4fv(pane.u.uV, false, view); gl.uniformMatrix4fv(pane.u.uM, false, place); gl.uniform3fv(pane.u.uEye, E); gl.uniform3fv(pane.u.uA, light.sky); gl.bindTexture(gl.TEXTURE_2D, glass); gl.uniform1i(pane.u.uP, 0);
      gl.bindVertexArray(pv); gl.enable(gl.BLEND); gl.depthMask(false);
      for (const [k, a, b] of [[0, gl.ZERO, gl.SRC_COLOR], [1, gl.ONE, gl.ONE]]) { gl.uniform1i(pane.u.uPart, k); gl.blendFunc(a, b); gl.drawArrays(gl.TRIANGLES, 0, Q.length / 4); }
      gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.depthFunc(law);
    },
  };
  return bay;
}

CATHEDRAL.earlier = loadBay;
}
