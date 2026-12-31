'use strict';
// The houses' faces, one flat sheet a wall. Windows, doors and shopfronts are true recesses: each dot of the picture follows its own line of sight into the wall, to the glass, the jamb or the sill, and from there to the sun. Nothing is painted on.
// upright bars of 16 mm every .11 m between two rails of .05 m (guessed; .11 is today's rule for a child's head), as the share of a dot they cover: far off, an even veil
const BARS = `float bars(vec2 q,vec2 f){float w=max(f.x,1e-3),g=.11,a=q.x-.5*w,b=q.x+.5*w,c=.016,u=(floor(b/g)*c+min(mod(b,g),c)-floor(a/g)*c-min(mod(a,g),c))/w;float t=max(f.y,1e-3);vec2 r=clamp((min(vec2(q.y+.5*t),vec2(1.,.13))-max(vec2(q.y-.5*t),vec2(.95,.08)))/t,0.,1.);float in_=clamp((min(q.y+.5*t,1.)-max(q.y-.5*t,.08))/t,0.,1.);return clamp(r.x+r.y+u*max(in_-r.x-r.y,0.),0.,1.);}`;
window.FACADES = ({ gl, prog, store, vao, FIELD, LIGHT, common }, { w, h, Z }, { STONES, RAY, stone, inSight }) => {
  const OAK = [.3518, .2585, .1475], V = [], I = [], tiles = [], EDGE = .35, IRON = [.1, .1, .1], OUT = .8, SLAB = .21, IN = .35, APART = 1.62, R = [], rails = [];          // oak: solved by the oak thread, the cathedral's own; a cornice of .35 m: guessed
  let was = -1;
  const foot = (x, y) => Z[Math.min(h - 1, Math.max(0, Math.floor(y))) * w + Math.min(w - 1, Math.max(0, Math.floor(x)))], bays = l => Math.floor((l - .8) / 3) || (l > 2.6 ? 1 : 0);        // a bay every 3 m (guessed)
  const wall = (tile, a, b, code, eaves, joinA, joinB, off) => {
    if (tile !== was) { tiles.push({ face: [], ledge: [], x0: 9, x1: -9, z0: 9, z1: -9 }); was = tile; } const t = tiles[tiles.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]], base = foot((a[0] + b[0]) / 2 + n[0] * 1.5, (a[1] + b[1]) / 2 + n[1] * 1.5), m = bays(l);
    const put = (s, y, out, nn, kind) => { const x = (a[0] + d[0] * s + n[0] * out - w / 2) / 100, z = (a[1] + d[1] * s + n[1] * out - h / 2) / 100; V.push(x, y / 100, z, ...nn, s, l, base, eaves, code, m, kind); t.x0 = Math.min(t.x0, x); t.x1 = Math.max(t.x1, x); t.z0 = Math.min(t.z0, z); t.z1 = Math.max(t.z1, z); return V.length / 13 - 1; };
    const quad = (p, nn, kind) => { const [i, j, k, q] = p.map(([s, y, o]) => put(s, y, o, nn, kind)); (kind ? t.ledge : t.face).push(i, j, k, k, j, q); }, N = [n[0], 0, n[1]];
    quad([[0, Math.min(base, foot(...a), foot(...b)) - 1, off], [l, Math.min(base, foot(...a), foot(...b)) - 1, off], [0, eaves, off], [l, eaves, off]], N, 0);
    if (eaves - base > 6) { const turn = q => q ? EDGE * Math.max(-1.5, Math.min(1.5, (q[0] * d[1] - q[1] * d[0]) / (1 + Math.max(-.9, q[0] * d[0] + q[1] * d[1])))) : 0, s0 = -turn(joinA), s1 = l + turn(joinB), lo = eaves - .4, hi = eaves + .02; quad([[s0, lo, EDGE], [s1, lo, EDGE], [s0, hi, EDGE], [s1, hi, EDGE]], N, 1); quad([[0, lo, 0], [l, lo, 0], [s0, lo, EDGE], [s1, lo, EDGE]], [0, -1, 0], 1); quad([[s0, hi, EDGE], [s1, hi, EDGE], [0, hi, 0], [l, hi, 0]], [0, 1, 0], 1); if (!joinA) quad([[0, lo, 0], [0, lo, EDGE], [0, hi, 0], [0, hi, EDGE]], [-d[0], 0, -d[1]], 1); if (!joinB) quad([[l, lo, EDGE], [l, lo, 0], [l, hi, EDGE], [l, hi, 0]], [d[0], 0, d[1]], 1); }       // the cornice, and with it the gutter's place
    const H = eaves - base, k = code & 15; if (code & 384 && l > 3 && m) for (const [bit, f] of [[128, 2], [256, 5]]) { if (!(code & bit) || k <= f || floor(f, k, H) - SLAB < 6) continue; const y = base + floor(f, k, H);
      const on = q => { if (!q || !(q[2] & bit) || (q[2] & 15) !== k || q[3] <= 3) return null; const g = foot(q[4] - q[1] * 1.5, q[5] + q[0] * 1.5); return Math.abs(g + floor(f, k, eaves - g) - y) < .15 ? Math.max(-1.5, Math.min(1.5, (q[0] * d[1] - q[1] * d[0]) / (1 + Math.max(-.9, q[0] * d[0] + q[1] * d[1])))) : null; }, ja = on(joinA), jb = on(joinB), ea = ja === null ? IN : 0, eb = jb === null ? l - IN : l;
      balcony(l, m, y, put, quad, N, d, ea, eb, ea - (ja || 0) * OUT, eb + (jb || 0) * OUT);
      const o = OUT - .05, at = (s, y, q) => [(a[0] + d[0] * s + n[0] * q - w / 2) / 100, y / 100, (a[1] + d[1] * s + n[1] * q - h / 2) / 100]; if (rails[rails.length - 1]?.t !== t) rails.push({ t, f: R.length / 8, n: 0 });
      for (const [p, q, nn, len] of [[[ea - (ja || 0) * o, o], [eb + (jb || 0) * o, o], N, eb - ea + ((ja || 0) + (jb || 0)) * o], ...(ja === null ? [[[IN + .05, 0], [IN + .05, o], [-d[0], 0, -d[1]], o]] : []), ...(jb === null ? [[[l - IN - .05, o], [l - IN - .05, 0], [d[0], 0, d[1]], o]] : [])]) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) R.push(...at(...(u ? [q[0], y + v, q[1]] : [p[0], y + v, p[1]])), ...nn, u * len, v);
      rails[rails.length - 1].n = R.length / 8 - rails[rails.length - 1].f; }
    return { d, n, l, m, base };
  };
  // how high floor f lies over the street, as the shader has it
  const floor = (f, k, H) => { const g = k > 1 ? Math.min(4, H * .35) : H, mean = (H - g) / (k - 1); let y = g; for (let i = 0; i < f - 1; i++) y += mean * (k === 2 ? 1 : 1.1 - .2 * i / (k - 2)); return y; };
  // a running balcony: a stone slab on brackets beside each window, never further apart than balcony.py allows, and an iron railing
  const balcony = (l, m, y, put, quad, N, d, a, b, A, B) => {             // from a to b on the wall, A to B along its front: round the house's own corner it runs on
    const lo = y - SLAB; quad([[A, lo, OUT], [B, lo, OUT], [A, y, OUT], [B, y, OUT]], N, 1); if (a > 0) quad([[a, lo, 0], [a, lo, OUT], [a, y, 0], [a, y, OUT]], [-d[0], 0, -d[1]], 1); if (b < l) quad([[b, lo, OUT], [b, lo, 0], [b, y, OUT], [b, y, 0]], [d[0], 0, d[1]], 1);
    quad([[a, lo, 0], [b, lo, 0], [A, lo, OUT], [B, lo, OUT]], [0, -1, 0], 1); quad([[A, y, OUT], [B, y, OUT], [a, y, 0], [b, y, 0]], [0, 1, 0], 1);
    const at = [a - APART / 2]; for (let c = 0; c < m; c++) for (const e of [-1, 1]) at.push((c + .5) * l / m + e * .75); at.push(b + APART / 2);
    const all = at.slice(1, -1); for (let i = 0; i + 1 < at.length; i++) { const n = Math.ceil((at[i + 1] - at[i]) / APART - 1e-6); if (i % 2 === 0) for (let j = 1; j < n; j++) all.push(at[i] + (at[i + 1] - at[i]) * j / n); }
    for (const c of all) { const s0 = c - .09, s1 = c + .09, y0 = lo - .5, o0 = .12, o1 = OUT - .08, q = Math.hypot(.5, o1 - o0); if (s0 < a || s1 > b) continue;
      quad([[s0, y0, o0], [s1, y0, o0], [s0, lo, o1], [s1, lo, o1]], [N[0] * .5 / q, -(o1 - o0) / q, N[2] * .5 / q], 1); quad([[s0, y0, 0], [s0, y0, o0], [s0, lo, 0], [s0, lo, o1]], [-d[0], 0, -d[1]], 1); quad([[s1, y0, o0], [s1, y0, 0], [s1, lo, o1], [s1, lo, 0]], [d[0], 0, d[1]], 1); }
  };
  const make = () => {
    for (const t of tiles) { t.f = I.length * 4; t.n = t.face.length; for (const i of t.face) I.push(i); for (const i of t.ledge) I.push(i); t.all = I.length - t.f / 4; delete t.face; delete t.ledge; }
    const pr = prog(`in vec3 aP,aN;in float aS;in vec4 aF;in vec2 aG;uniform mat4 uM;out vec3 vW;out float vS;flat out vec3 vN;flat out vec4 vF;flat out vec2 vG;void main(){vW=aP;vN=aN;vS=aS;vF=aF;vG=aG;gl_Position=uM*vec4(aP,1.);}`,
      `${FIELD}${LIGHT}${STONES}in vec3 vW;in float vS;flat in vec3 vN;flat in vec4 vF;flat in vec2 vG;uniform sampler2D uS,uAll;uniform vec3 uC,uOak,uIron,uEye;uniform bool uQuick;out vec4 o;
${RAY}${BARS}float in1(float v,float a,float b,float f){return clamp((min(v+.5*f,b)-max(v-.5*f,a))/f,0.,1.);}
bool eve(){return dAir.w<.5&&dWx.y>.5;}
vec3 pane(vec3 n,vec3 to,float sun){return mix(plainly(vec3(.03),n,sun,.6),mix(dG.rgb,dayLook(vec3(0.,.3,0.)),.6),.04+.96*pow(1.-max(dot(to,n),0.),5.));}
float up2=1e3,up5=1e3;
// sun a balcony takes from a spot on the wall, or q metres behind it
float free(float s,float y,float q,vec3 sun,float f){float o=1.;for(int i=0;i<2;i++){float Y=(i==0?up2:up5)-.21;if(Y>900.||y>Y||sun.z<.02)continue;float t=(Y-y)/max(sun.y,.02),x=s+sun.x*t;o*=1.-in1(t*sun.z-q,-1.,.8,max(f,.02)*sun.z/max(sun.y,.02))*in1(x,.35,vF.x-.35,.05);}return o;}
void main(){vec3 n=vN;float y=vW.y*100.-vF.y,H=vF.z-vF.y;vec2 s=texture(uS,uvOf(vW.xz+n.xz*.015)).rg;s.r=dot(n,uSun)<=0.?0.:sunny(vW+n*.012);float g0=textureLod(uZ,uvOf(vW.xz+n.xz*.02),0.).r*.01,sky=mix(s.g,1.,clamp((vW.y-g0)/max(vF.z*.01-g0,.01),0.,1.))*.75;
 if(vG.y>.5){o=vec4(show(lit(uC,n,s.r,n.y<-.5?.5:1.)),1.);return;}
 int code=int(vF.w+.5),k=code&15;bool shops=(code&16)>0,door=(code&32)>0;float fx=max(fwidth(vS),1e-3),fy=max(fwidth(y),1e-3),g=k>1?min(4.,H*.35):H,mean=k>1?(H-g)/float(k-1):0.;
 // the storeys grow lower as they rise, by a fifth from the first to the last (ceilings of 3.2 m down to 2.6, cap-btp.com)
 int at=0;float lo=0.,hi=g;if(k>1){bool done=y<g;float b=g;for(int i=0;i<k-1;i++){float t=mean*(k==2?1.:1.1-.2*float(i)/float(k-2));if(!done){lo=b;hi=b+t;at=i+1;done=y<hi;}b+=t;if(vF.x>3.&&b<900.){if(i==0&&(code&128)>0&&k>2&&b>6.21)up2=b;if(i==3&&(code&256)>0&&k>5&&b>6.21)up5=b;}}}
 // a band at each floor, .2 m high, .06 m proud, with the shade it throws (guessed)
 float sn=dot(uSun,n),drop=sn>.02?min(.06*uSun.y/sn,.35):0.,under=in1(y,hi-.2-drop,hi-.2,fy),band=k>1&&at<k-1?1.:0.;vec3 T=vec3(n.z,0.,-n.x),sun=vec3(dot(uSun,T),uSun.y,sn);float sunny=s.r*(1.-band*under)*free(vS,y,0.,sun,fy);
 vec3 stone_=uQuick?uC:uC*stones(vec2(vS,y),vec2(.8,.4),.006),wall=lit(stone_,n,sunny,sky);
 if(vG.x<.5){o=vec4(show(wall),1.);return;}
 float bw=vF.x/vG.x,cell=min(floor(vS/bw),vG.x-1.),x=vS-(cell+.5)*bw,hw=.65,y0=lo+.9,y1=hi-.35;bool shut=false;          // a window 1.3 m wide, its sill .9 m up, its head .35 m under the floor (Le Muet 1623: 4 to 4.5 feet, 2 feet 8 to 3 feet, 6 to 12 inches)
 if(at==0){y1=min(hi-.8,3.1);if(shops){hw=min(bw*.5-.3,1.3);y0=.45;}if(door&&int(cell)==int(vG.x)/2){hw=min(bw*.5-.3,.65);y0=0.;y1=min(hi-.8,2.7);shut=true;}}
 bool out_=at==2&&up2<900.||at==5&&up5<900.,rail=at>0&&!out_&&(code&64)>0;if(out_)y0=lo+.05;if(rail)y0=lo+.45;          // onto a balcony the window is a door; behind a railing its sill lies .45 m up (guessed)
 float cover=y1-y0<.6?0.:in1(x,-hw,hw,fx)*in1(y,y0,y1,fy);if(eve()&&!uQuick){float ax=abs(x),fr=in1(ax,hw,hw+.16,fx)*in1(y,y0,y1+.16,fy),rim=in1(ax,hw+.16,hw+.185,fx)*in1(y,y0,y1+.185,fy)+in1(ax,-1.,hw+.185,fx)*in1(y,y1+.16,y1+.185,fy);
  float wide_=in1(ax,-1.,hw+.24,fx),hood=wide_*in1(y,y1+.21,y1+.30,fy),sill=at==0&&(shops||shut)?0.:in1(ax,-1.,hw+.20,fx)*in1(y,y0-.13,y0,fy),under_=wide_*in1(y,y1+.05,y1+.21,fy)*.45*smoothstep(y1+.05,y1+.21,y)+in1(ax,-1.,hw+.2,fx)*in1(y,y0-.36,y0-.13,fy)*.5*smoothstep(y0-.36,y0-.13,y)+band*in1(y,hi-.55,hi-.2,fy)*.45*smoothstep(hi-.55,hi-.2,y);
  float cut=at==0?max(in1(mod(y,.5),0.,.035,fy),in1(mod(vS+.5*mod(floor(y/.5),2.),1.),0.,.03,fx))*(1.-fr)*.5:0.,top=wide_*in1(y,y1+.30,y1+.345,fy)+(at==0&&(shops||shut)?0.:in1(ax,-1.,hw+.20,fx)*in1(y,y0,y0+.055,fy))+(at>0&&k>1?in1(y,lo,lo+.05,fy):0.);
  wall*=(1.+.16*max(fr,max(hood,sill)))*(1.-.42*min(rim,1.))*(1.-min(under_,.6))*(1.-cut);top=min(top,1.);wall=mix(wall,plainly(vec3(.86,.88,.9),vec3(0.,1.,0.),0.,1.),top);cover*=1.-top;}
 if(cover<=0.){o=vec4(show(wall),1.);return;}
 float D=.25;vec3 v=normalize(vW-uEye);float vn=max(-dot(v,n),1e-3),vx=dot(v,T),vy=v.y;x=clamp(x,-hw,hw);y=clamp(y,y0,y1);        // the glass .25 m deep (guessed)
 float t=D/vn;vec2 p=vec2(x+vx*t,y+vy*t);float d=D;vec3 m=n,a=uOak;bool glass=false;
 if(abs(p.x)<hw&&p.y>y0&&p.y<y1){float bar=at==0&&shops?0.:.03,rim=.07;glass=!shut&&hw-abs(p.x)>rim&&p.y-y0>rim&&y1-p.y>rim&&(bar==0.||abs(p.x)>bar);}
 else{float tx=(sign(vx)*hw-x)/(abs(vx)<1e-5?1e-5*sign(vx+1e-9):vx),ty=((vy>0.?y1:y0)-y)/(abs(vy)<1e-5?1e-5*sign(vy+1e-9):vy);t=min(tx,ty);p=vec2(x+vx*t,y+vy*t);d=vn*t;m=tx<ty?-sign(vx)*T:vec3(0.,-sign(vy),0.);a=uC;}
 float lamp=0.,shine=.74;bool lit_=false;if(!shut&&eve()){vec3 q=fract(sin(vec3(dot(vec4(floor(vF.x*10.),H,float(at),floor(cell/2.5)),vec4(12.9898,78.233,37.719,4.581)))+vec3(0.,2.1,4.4))*vec3(4375.85,2741.3,3917.7));float few=at==0?.25:.4,far=smoothstep(.5,1.2,fx/bw),e_=at==0&&shops?0.:.03;vec2 w_=vec2(x+vx*D/vn,y+vy*D/vn);lit_=q.x<=few;shine=mix(.55+.37*q.y,.74,far);lamp=mix(lit_?1.:0.,few,far)*min(cover,in1(w_.x,.07-hw,hw-.07,fx)*in1(w_.y,y0+.07,y1-.07,fy)*(e_>0.?1.-in1(w_.x,-e_,e_,fx):1.));}float open=0.;if(sn>.01){vec2 q=p+sun.xy*(d/sn);open=in1(q.x,-hw,hw,.04)*in1(q.y,y0,y1,.04);}
 open*=free(p.x+(cell+.5)*bw,p.y,d,sun,fy);vec3 deep=glass&&lit_?vec3(0.):glass?pane(n,-v,s.r*open):lit(a,m,s.r*open,sky*.6);if(rail&&y<lo+1.05)deep=mix(deep,lit(uIron,n,sunny,sky),bars(vec2(x,y-lo-.05),vec2(fx,fy)));o=vec4(mix(show(mix(wall,deep,cover)),vec3(1.,shine,0.),lamp),1.);}`);
    const b = store(new Float32Array(V)), v = vao(pr, [['aP', b, 3, gl.FLOAT, 52, 0], ['aN', b, 3, gl.FLOAT, 52, 12], ['aS', b, 1, gl.FLOAT, 52, 24], ['aF', b, 4, gl.FLOAT, 52, 28], ['aG', b, 2, gl.FLOAT, 52, 44]], new Uint32Array(I));
    const iron = prog(`in vec3 aP,aN;in vec2 aQ;uniform mat4 uM;out vec3 vW,vN;out vec2 vQ;void main(){vW=aP;vN=aN;vQ=aQ;gl_Position=uM*vec4(aP,1.);}`,
      `${FIELD}${LIGHT}${BARS}in vec3 vW,vN;in vec2 vQ;uniform sampler2D uAll;uniform vec3 uIron,uEye;uniform bool uQuick;out vec4 o;${RAY}void main(){float c=bars(vQ,fwidth(vQ));if(c<.004)discard;vec3 n=dot(vN,uEye-vW)<0.?-vN:vN;o=vec4(show(lit(uIron,n,dot(n,uSun)<=0.?0.:sunny(vW+n*.012),.75)),c);}`), rb = store(new Float32Array(R)), rv = vao(iron, [['aP', rb, 3, gl.FLOAT, 32, 0], ['aN', rb, 3, gl.FLOAT, 32, 12], ['aQ', rb, 2, gl.FLOAT, 32, 24]]);
    const veil = (sun, eye, quick, shade, M) => { common(iron, sun); gl.uniform1i(iron.u.uAll, 7); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, shade); gl.uniform1i(iron.u.uQuick, quick); gl.uniform3fv(iron.u.uEye, eye); gl.uniform3fv(iron.u.uIron, IRON); gl.bindVertexArray(rv); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); for (const q of rails) if (inSight(M, q.t)) gl.drawArrays(gl.TRIANGLES, q.f, q.n); gl.depthMask(true); gl.disable(gl.BLEND); };
    const draw = (sun, eye, quick, shade, M) => { common(pr, sun); gl.uniform1i(pr.u.uAll, 7); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, shade); gl.uniform1i(pr.u.uQuick, quick); gl.uniform3fv(pr.u.uEye, eye); gl.uniform3fv(pr.u.uC, stone); gl.uniform3fv(pr.u.uOak, OAK); gl.uniform3fv(pr.u.uIron, IRON); gl.bindVertexArray(v); gl.enable(gl.CULL_FACE);
      // while the view moves, cornices and balconies more than 200 m away wait: a cornice is under a dot there
      const far = t => Math.hypot((t.x0 + t.x1) / 2 - eye[0], (t.z0 + t.z1) / 2 - eye[2]); for (const t of tiles.filter(t => inSight(M, t)).sort((a, b) => far(a) - far(b))) gl.drawElements(gl.TRIANGLES, quick && far(t) > 2 ? t.n : t.all, gl.UNSIGNED_INT, t.f); gl.disable(gl.CULL_FACE); };
    return { draw, veil };
  };
  return { wall, make };
};
