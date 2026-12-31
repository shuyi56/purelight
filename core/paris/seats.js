'use strict';
// The square's stone benches: two long ones under the trees and the round one at the lawn's edge (plan.py says where). EXPERIMENTAL
// The same Comblanchien as the paving, its seams and burrows cut by each face (ground.js), in blocks of about 1.5 m with an arris a mason has eased by 12 mm, on a foot set back 7 cm. The top falls 1 cm to each side, so rain runs off.
// MEASURED: the stone's colours (README). INFERRED: height .45 m, the block's length (what two men and a hoist set). GUESSED: the arris, the foot, the fall, the joints' 5 mm, how much dirt lies where.
window.SEATS = ({ gl, prog, store, vao, FIELD, LIGHT, SUNLINE, common }, { along, long, round }) => {
  const HIGH = .45, FOOT = .075, BACK = .07, R = .012, GAP = .0025, V = [], I = [], o = along(0, 0), x1 = along(1, 0), ax = x1.map((q, i) => (q - o[i]) * 100);
  const spread = (L, n, r) => { const c = [0, .3 * r, r]; for (let i = 1; i < n; i++) c.push(r + (L - 2 * r) * i / n); return [...c, L - r, L - .3 * r, L]; };
  // a box with rounded edges, its corner at (s0, t0, z0), bent by `map` (metres along and across the bench to the church's frame, and the way across)
  const block = (map, s0, t0, z0, S, T, Z, r, n, id, kind) => { const L = [S, T, Z], cuts = [spread(S, n, r), spread(T, 2, r), spread(Z, 1, r)];
    for (let k = 0; k < 3; k++) for (const end of [0, 1]) { if (k === 2 && !end) continue; const i = (k + 1) % 3, j = (k + 2) % 3, A = cuts[i], B = cuts[j], from = V.length / 11;
      for (const u of A) for (const v of B) { const p = [0, 0, 0]; p[k] = end * L[k]; p[i] = u; p[j] = v; const c = p.map((q, m) => Math.max(r, Math.min(L[m] - r, q))), d = p.map((q, m) => q - c[m]), l = Math.hypot(...d) || 1, w = d.map(q => q / l), q = c.map((q, m) => q + w[m] * r), fall = kind ? 0 : .010 * Math.abs(q[1] / T * 2 - 1) * q[2] / Z, [a, b, ca, cb] = map(s0 + q[0], t0 + q[1]);
        V.push(a, b, z0 + q[2] - fall, w[0] * cb + w[1] * ca, -w[0] * ca + w[1] * cb, w[2], s0 + q[0], t0 + q[1], q[0], id, kind); }
      for (let a = 0; a + 1 < A.length; a++) for (let b = 0; b + 1 < B.length; b++) { const f = from + a * B.length + b, g = f + B.length; I.push(f, g, f + 1, f + 1, g, g + 1); } } };
  let id = 0; const pads = [];
  const bench = (map, S, T, n, bent, whole) => { const l = S / n; for (let i = 0; i < n; i++) block(map, i * l + GAP, 0, FOOT, l - 2 * GAP, T, HIGH - FOOT, R, bent, id++ + l / 100, 0); const e = whole ? 0 : BACK; block(map, e, BACK, 0, S - 2 * e, T - 2 * BACK, FOOT + .01, .002, whole ? 128 : 1, id, 1); block(map, whole ? 0 : .02, .02, FOOT + .004, S - (whole ? 0 : .04), T - .04, HIGH - FOOT - .03, .002, whole ? 128 : 1, id++, 2); };
  // way across: (ca, cb) is the direction of t; that of s is (cb, -ca)
  for (const [a0, b0, a1, b1] of long) { const S = a1 - a0, T = b1 - b0; bench((s, t) => [a0 + s, b0 + t, 0, 1], S, T, Math.round(S / 1.5), 1, false); pads.push([(a0 + a1) / 2, (b0 + b1) / 2, S / 2, T / 2, 0]); }
  if (round) { const [a, b, r, w] = round, m = r + w / 2, S = 2 * Math.PI * m; bench((s, t) => { const f = -s / m, c = Math.cos(f), d = Math.sin(f); return [a + (r + t) * c, b + (r + t) * d, c, d]; }, S, w, Math.round(S / 1.5), 6, true); pads.push([a, b, m, w / 2, 1]); }
  const STONE = GROUND.text.slice(GROUND.text.indexOf('const vec3 LIME'), GROUND.text.indexOf('float mortar(')) + GROUND.text.slice(GROUND.text.indexOf('vec2 stroke('), GROUND.text.indexOf('// a slab sawn')) + GROUND.text.slice(GROUND.text.indexOf('const vec3 DOLO'), GROUND.text.indexOf('// The lawn as it stands')), PLACE = 'uniform vec4 uO;vec2 world(vec2 m){return uO.xy+.01*vec2(uO.z*m.x+uO.w*m.y,uO.w*m.x-uO.z*m.y);}';
  const p = prog(`${FIELD}${SUNLINE}${PLACE}in vec3 aP,aN,aL;in vec2 aI;uniform mat4 uM;out vec3 vN,vL,vM,vF;flat out vec2 vI;out float vO,vD;out vec2 vS;uniform sampler2D uS;void main(){vec2 w=world(aP.xy);float g=hAt(w);vN=vec3(uO.z*aN.x+uO.w*aN.y,aN.z,uO.w*aN.x-uO.z*aN.y);vF=aN;vL=aL;vM=aP;vI=aI;vec3 q=vec3(w.x,g+aP.z*.01,w.y);vO=sunny(q+vec3(0.,.012,0.));vS=textureLod(uS,uvOf(w+vN.xz*.004),0.).rg;gl_Position=uM*vec4(q,1.);}`,
    `${LIGHT}uniform sampler2D uSeam;${STONE}in vec3 vN,vL,vM,vF;flat in vec2 vI;in float vO,vD;in vec2 vS;out vec4 o;
void main(){vec3 n=normalize(vN),f=abs(normalize(vF));float h=vM.z,top=smoothstep(.5,.9,vF.z),long_=fract(vI.x)*100.,e=min(vL.z,long_-.005-vL.z);vec2 id=vec2(floor(vI.x)+401.,17.);
 // which way the saw went through the block: the seat shows the bed, the sides cut across it, so the seams run level there
 vec2 at=top>.5?vL.xy:vec2(vL.x+vL.y*1.7,h*2.2+3.);vec3 c=comblanchien(at,id,0.);
 if(vI.y>1.5){o=vec4(show(lit(vec3(.13,.12,.105),n,.0,.12)),1.);return;}
 float px=length(fwidth(vM)),sky=mix(mix(.42,.80,smoothstep(0.,.45,h)),1.,top);
 if(vI.y>.5){c*=.62;sky=.16;}
 // the sides keep the mason's strokes, the seat is honed; sitting and sleeves have rubbed its front edges smoother and paler
 else{float near=(1.-top)*(1.-smoothstep(.0014,.0030,px));if(near>0.){vec2 q=stroke(vec2(vL.x+vL.y,h),id,.0);c*=mix(1.,mix(.84,1.08,q.y),near);vec3 s=normalize(vec3(n.z,0.,-n.x)+1e-5);n=normalize(n+s*q.x*near*.8);}
  c*=mix(1.,1.06,top*smoothstep(.62,.2,abs(vL.y-.3)));}
 // rain washes the seat, splashes earth up the foot of the sides, and leaves by the joints, drawing its dirt down beside them; where the sides look north and stay damp there is a green film
 float run=(1.-top)*exp(-e*e/.0009)*smoothstep(.02,.40,h),splash=exp(-h/.055)*(1.-top);c=mix(c,vec3(.20,.165,.12),.42*splash);c=mix(c,vec3(.15,.14,.125),clamp(.38*run+.30*top*exp(-max(e,0.)/.012),0.,.6));c=mix(c,vec3(.13,.15,.075),.24*(1.-top)*smoothstep(0.,1.,vF.y)*smoothstep(.40,.05,h));
 o=vec4(show(lit(c,n,vI.y>.5?0.:min(vO,1.)*mix(vS.r,1.,.35),sky*mix(vS.g,1.,.4))),1.);}`);
  // the shade they lay on the ground: from each spot the look to the sun, and whether it meets the bench on its way up to .45 m, softer the farther off; and the sky they hide close by
  const q = prog(`${FIELD}${PLACE}in vec2 aC;uniform vec4 uAt;uniform vec2 uReach;uniform mat4 uM;out vec2 vM;void main(){vM=uAt.xy+aC*uReach;vec2 w=world(vM);gl_Position=uM*vec4(w.x,hAt(w)+.00010,w.y,1.);gl_Position.z-=2e-5*gl_Position.w;}`,
    `${LIGHT}${PLACE}${FIELD}uniform vec4 uAt;uniform float uRing;uniform sampler2D uS;in vec2 vM;out vec4 o;float off(vec2 m){m-=uAt.xy;if(uRing>.5)return abs(length(m)-uAt.z)-uAt.w;vec2 d=abs(m)-uAt.zw;return length(max(d,0.))+min(max(d.x,d.y),0.);}
void main(){float d=off(vM),v=1.;if(d>2.2||d<-.09)discard;vec3 s=uSun;vec2 g=vec2(dot(s.xz,uO.zw),dot(s.xz,vec2(uO.w,-uO.z)))/max(s.y,.12);if(dWx.y<.3&&s.y>.02)for(int i=0;i<14+uNil;i++){float z=.075+.375*float(i)/13.,k=.004+.0047*z*length(vec2(g))+.012*z;v=min(v,smoothstep(-k,k,off(vM+g*z)));}
 float sky=1.-.62*exp(-max(d,0.)/.22);if(d<0.)sky*=.4;vec2 l=textureLod(uS,uvOf(world(vM)),0.).rg;vec3 S=dSun.rgb*max(s.y,0.)*l.r+1e-5,K=dSky.rgb*l.g+1e-5;o=vec4(pow((S*v+K*sky)/(S+K),vec3(1./2.2)),1.);}`);
  const vb = store(new Float32Array(V)), n = I.length, va = vao(p, [['aP', vb, 3, gl.FLOAT, 44, 0], ['aN', vb, 3, gl.FLOAT, 44, 12], ['aL', vb, 3, gl.FLOAT, 44, 24], ['aI', vb, 2, gl.FLOAT, 44, 36]], new Uint32Array(I)), G = [], M = 24; for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) G.push((i + a) / M * 2 - 1, (j + b) / M * 2 - 1); const vq = vao(q, [['aC', store(new Float32Array(G)), 2, gl.FLOAT, 0, 0]]);
  const bare = f => { const cull = gl.isEnabled(gl.CULL_FACE); gl.disable(gl.CULL_FACE); f(); gl.bindVertexArray(null); if (cull) gl.enable(gl.CULL_FACE); };
  return { shade: (sun, eye) => eye[1] > 2 || bare(() => { common(q, sun); gl.uniform4f(q.u.uO, ...o, ...ax); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false); gl.bindVertexArray(vq); for (const [a, b, c, d, r] of pads) { gl.uniform4f(q.u.uAt, a, b, c, d); gl.uniform1f(q.u.uRing, r); gl.uniform2f(q.u.uReach, (r ? c + d : c) + 2.2, (r ? c + d : d) + 2.2); gl.drawArrays(gl.TRIANGLES, 0, G.length / 2); } gl.disable(gl.BLEND); gl.depthMask(true); }),       // after the ground is drawn; the picture is already in screen values there, hence the 2.2
    draw: (sun, eye) => eye[1] > 4 || bare(() => { common(p, sun); gl.uniform4f(p.u.uO, ...o, ...ax); gl.uniform1i(p.u.uSeam, 12); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, GROUND.seam); gl.bindVertexArray(va); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0); }) };
};
