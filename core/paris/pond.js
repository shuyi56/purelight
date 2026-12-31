'use strict';
// The water at Notre-Dame: the 5 mm film on the square, and the fountain in the garden. EXPERIMENTAL. pond.py says how the film comes and goes; the README has the numbers and their sources.
// The city is drawn dry and kept. The water is laid over that picture: what is under it gets darker as wet stone does, and it mirrors the same city, drawn once more from under the water's plane. So only the water is worked out again as it moves.
// Its waves are harmonics, each going at the speed a wave of its length has on water that deep, and dying as fast as the drag on the bottom takes it. Nothing here is noise.
window.POND = async (kit, me) => {
  const { gl, prog, LIGHT } = kit, J = await (await fetch('pond.json')).json(), map = Uint8Array.from(atob(J.map), c => c.charCodeAt(0)), [A0, A1, B0, B1] = J.box, [NX, NY] = J.size, box = document.getElementById('film'), $ = i => document.getElementById(i);
  const FAST = 30;                                       // a minute of water takes two seconds here
  const tex = (inner, format, type, w, h, data, f = gl.NEAREST, m = f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data || null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, m], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const comes = tex(gl.R8, gl.RED, gl.UNSIGNED_BYTE, NX, NY, map, gl.LINEAR), frames = {};
  const old = [], frame = (name, w, h, mips) => { let f = frames[name]; if (f && f.w === w && f.h === h) return f; if (f) old.push(f); while (old.length > 2) { const d = old.shift(); gl.deleteFramebuffer(d.f); gl.deleteTexture(d.c); gl.deleteTexture(d.z); }          // the last two outlive their use: the page may still be fading from one of them
    f = frames[name] = { w, h, f: gl.createFramebuffer(), c: tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, w, h, null, gl.LINEAR, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR), z: tex(gl.DEPTH24_STENCIL8, gl.DEPTH_STENCIL, gl.UNSIGNED_INT_24_8, w, h) };
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.c, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, f.z, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return f; };

  // ---- the two waters: a place on the plane, its slope along the nave, and how deep
  const sq = me.square, q = sq.fountain, high = (a, b) => { const [x, z] = me.along(a, b); return me.plain(x, z) / 100; };
  const mean = a => { let s = 0; for (let b = -14; b <= 14; b += 2) for (let d = -4; d <= 4; d += 2) s += high(a + d, b); return s / 75; }, W = mean(-96), E = mean(-27);
  const DROP = .001, B = 16.6, FILM = { film: true, at: [-61.5, 0], y: (W + E) / 2 - DROP + .00005, fall: (E - W) / .69, box: [A0, A1, -B, B] }, WELL = { film: false, at: q.at, y: high(...q.at) + .0036, fall: 0, box: [q.at[0] - q.r, q.at[0] + q.r, q.at[1] - q.r, q.at[1] + q.r] };
  const o = me.along(0, 0), ax = me.along(100, 0).map((v, i) => v - o[i]), by = me.along(0, 100).map((v, i) => v - o[i]);
  for (const w of [FILM, WELL]) { const l = Math.hypot(w.fall, 1); w.n = [-ax[0] * w.fall / l, 1 / l, -ax[1] * w.fall / l]; const [x, z] = me.along(...w.at); w.d = w.n[0] * x + w.n[1] * w.y + w.n[2] * z; }
  window.POND.pit = () => me.noel && me.noel.on ? [0, 0, 0, 0] : [...FILM.n, FILM.d - .00005];          // the floor, for ground.js. At Christmas the pond is dry and covered flush, for the tree stands on it

  // ---- when. The slot opens and shuts; both are remembered as minutes of water
  const S_ = { on: box.checked, t: box.checked ? 1e3 : 1e4, last: 0 };          // t: minutes since it was opened, or since it was shut
  const clock = () => performance.now() / 1000; me.film = { S: S_, set: (on, t) => { S_.on = on; S_.t = t; } };
  const filmed = () => S_.on || S_.t < 190;
  let warm = true; box.addEventListener('change', () => { if (box.checked === S_.on) return; const left = S_.t; S_.on = box.checked; S_.t = S_.on ? 0 : left > J.full ? 0 : Math.max(0, 40 - 4 * left); if (S_.on && left < 25) S_.t = Math.max(0, J.full * (1 - left / 25)); kit.ask(); });
  const season = () => { const m = +$('mo').value, ok = m > 4 && m < 10 && +$('wx').value !== 4; if (ok !== warm) { warm = ok; box.checked = ok; S_.on = ok; S_.t = ok ? 1e3 : 1e4; } };
  $('mo').addEventListener('input', season); $('wx').addEventListener('input', season); season();

  // ---- rings: where a foot or a finger touched, and when
  const rings = new Float32Array(32); let turn = 0, foot = null, side = 1; for (let i = 0; i < 8; i++) rings[i * 4 + 2] = -99;
  const touch = (a, b, hard = 1) => { rings.set([a, b, clock(), hard], turn * 4); turn = (turn + 1) % 8; };
  const under = (a, b) => { if (!filmed() || a < A0 + .5 || a > A1 || Math.abs(b) > 16.5) return false; const m = map[Math.floor((b - B0) / (B1 - B0) * NY) * NX + Math.floor((a - A0) / (A1 - A0) * NX)] / 16; return S_.on ? S_.t > m : S_.t < 6; };
  me.jets = q.at;          // heard.js listens there
  me.touch = (x, z) => { const [a, b] = me.metres(x, z), d = Math.hypot(a - q.at[0], b - q.at[1]); if (d < q.r - .4 && d > 1.5) { touch(a, b, 2); kit.ask(); return 'The Fountain of the Virgin, 1845.'; } if (!under(a, b)) return ''; touch(a, b, 1.6); kit.ask(); return 'A film of water, 5 mm deep, runs over the limestone to cool the square on hot days.'; };

  const WATER = `uniform vec3 uEye;uniform vec4 uAx,uPl,uBox;uniform vec2 uAt,uSize,uZw;uniform mat4 uMir;uniform sampler2D uSeen,uDeep,uGlass,uFar,uComes;uniform float uT,uTall,uRun,uOn;uniform bool uFilm_;uniform int uOnce;uniform vec4 uRing[8];uniform vec3 uRx,uRu,uRf;
const float PI=3.14159265;
float lot(vec2 i){uvec2 q=uvec2(ivec2(i)+8192)*uvec2(1597334677u,3812015801u);uint n=(q.x^q.y)*1597334677u;n^=n>>15;return float(n*2246822519u>>8)/16777216.;}
vec3 bare(vec3 s){vec3 y=pow(s,vec3(2.2)),b=1.-.72*y;return (-b+sqrt(b*b+.48*y))/.24/max(uOpen,1e-4);}          // show() backwards: light again out of a picture's number
float lay(vec2 id){return ${J.lay}*clamp((lot(id+401.)+lot(id+502.)+lot(id+603.))*2.-3.,-2.,2.);}
float omega(float k,float h){return sqrt((9.81*k+7.3e-5*k*k*k)*tanh(min(k*h,9.)));}
// what the bottom's drag takes from a wave each second (a boundary layer under it), and the water's own thickness
float dies(float k,float w,float h){return sqrt(5e-7*w)*k/sinh(min(2.*k*h,20.))+2e-6*k*k;}
`;
  const paint = prog('in vec2 aP;void main(){gl_Position=vec4(aP,0.,1.);}', `${LIGHT}${WATER}out vec4 o;
void main(){ivec2 at=ivec2(gl_FragCoord.xy);vec3 dry=texelFetch(uSeen,at,0).rgb;o=vec4(dry,1.);vec2 s=gl_FragCoord.xy/uSize*2.-1.;vec3 ray=uRf+uRx*s.x+uRu*s.y;                                   // one step of it is one unit of depth
 float down=dot(uPl.xyz,ray),high=dot(uPl.xyz,uEye)-uPl.w;if(down>-1e-6||high<0.)return;float w=-high/down;vec3 P=uEye+ray*w;
 vec2 g=(P.xz-uAx.xy)*100.,m=vec2(dot(g,uAx.zw),dot(g,vec2(uAx.w,-uAx.z)));
 vec2 fx=vec2(uRx.x,uRx.z)*w*200./uSize.x;float cosv=high/(w*length(ray)),along=w*length(uRu)*200./uSize.y,px=along/max(cosv,.02);vec2 look=normalize(ray.xz),fall=vec2(dot(look,uAx.zw),dot(look,vec2(uAx.w,-uAx.z)));            // along: metres a dot covers, across the look; px: along it
 float seen=uZw.y/(texelFetch(uDeep,at,0).r*2.-1.-uZw.x),over=(1.-seen/w)*high,cover=1.;
 if(!uFilm_){if(m.x<uBox.x-px||m.x>uBox.y+px||m.y<uBox.z-px||m.y>uBox.w+px||over>.0004)return;}
 // the pond lies ${(DROP * 100).toFixed(2)} m under the square: what is drawn before it is the square's own face, and only what stands 3 cm clear of that is before the water. The look must go in through the rim, and reach the water before it meets the inner face; both edges are the stone's, and smooth to a dot
 else{float slip=.0055*along;if(over>${DROP}+.0003+3e-5*w+slip)return;if(slip>5e-5)seen=w*(1.-${DROP}/high);                // slip: a dot's depth is taken at one of its four samples, up to half a dot off its middle
  vec2 g0=(uEye.xz+ray.xz*min(seen,w)-uAx.xy)*100.,mid=vec2(uBox.x+uBox.y,uBox.z+uBox.w)*.5,hw=vec2(uBox.y-uBox.x,uBox.w-uBox.z)*.5;g0=vec2(dot(g0,uAx.zw),dot(g0,vec2(uAx.w,-uAx.z)));
  vec2 wide=max(vec2(length(vec2(uRx.x,uRx.z)*w*200./uSize.x)*abs(vec2(fall.y,fall.x))+px*abs(fall)),vec2(1e-4)),a=(hw-abs(g0-mid))/wide+.5,b=(hw-abs(m-mid))/wide+.5;cover=clamp(min(a.x,a.y),0.,1.)*clamp(min(b.x,b.y),0.,1.);if(cover<=0.)return;m=clamp(m,mid-hw+.001,mid+hw-.001);}
 float wet=1.,glass=1.,H=.36,shore=0.;vec2 slope=vec2(0.);float lost=0.;
 if(uFilm_){vec2 d=vec2(m.x+20.+m.y,m.y-m.x-20.)*.70710678/.65,id=floor(d),f=d-id;
  float l=lay(id);H=${J.h0}-l;
  float t=textureLod(uComes,vec2((m.x-uBox.x)/(uBox.y-uBox.x),(m.y-(${B0.toFixed(1)}))/${(B1 - B0).toFixed(1)}),0.).r*15.9375;
  if(uOn>.5){float q=(uRun-t)*60.;if(q<0.)return;H*=min(1.,sqrt(q/9.)+.12);if(t>${(J.full + .9).toFixed(1)})return;}
  else{float x=max(m.x-uBox.x,.05),z=pow(x/(1.6667*${J.K.toFixed(3)}*max(uRun,.001)*60.),1.5);H=min(H,z-l*.6);                        // emptied: the wave of running dry goes down the slope
   // the last skin sits in the chisel marks and the joints, and the sun takes .6 mm an hour (inferred, a dry summer's noon)
   float e=min(min(f.x,f.y),min(1.-f.x,1.-f.y))*.65,skin=mix(.0004,.0011,exp(-e/.03))-l*.5,left=skin-.0006*max(0.,uRun-pow(x/(1.6667*${J.K.toFixed(3)}*pow(.0004,.6667)),1.)/60.)/60.;wet=smoothstep(0.,.0002,left);if(H<=.0001)glass=0.;if(wet<=0.&&H<=.0001)return;if(H>.0001)wet=1.;}
  if(H<=0.){if(uOn>.5)return;H=1e-4;glass=0.;}
  glass*=smoothstep(.0002,.0013,H);                                                                                // under 1.2 mm the ridges of the chisel come through
  // where one slab stands prouder than the next the sheet dips over it: a slow stream gives way by v2/(1-v2), v its speed over a long wave's
  float close=1.-smoothstep(.006,.03,along);if(close>0.){const float R=.70710678;for(int k=0;k<2*uOnce;k++){float c=k==0?f.x:f.y,side=c<.5?-1.:1.,s=(c<.5?c:1.-c)*.65,step_=lay(id+(k==0?vec2(side,0.):vec2(0.,side)))-l,u=step_*.55*exp(-s/.018)/.036;slope+=(k==0?vec2(R,R):vec2(-R,R))*u*side*close;}}
 }else{vec2 z=m-uAt;float a=atan(z.y,z.x)-PI/6.,k=cos(mod(a,PI/3.)-PI/6.)*length(z);if(k>(uBox.y-uBox.x-.8)*.4330127+.02)return;}
 float U=uFilm_?${J.K.toFixed(3)}*pow(max(H,1e-4),.6667):0.,T=uT;
 // the wind's own ripples: eleven harmonics, 2.5 to 28 cm, no length favoured. A summer breeze comes in gusts some metres wide that go with the wind. How steep (1 in 60 in a gust on the film, 1 in 30 in the basin) is a guess
 {vec2 wd=normalize(vec2(.94,.34));float a=dot(m,wd),b=dot(m,vec2(-wd.y,wd.x)),v=1.4,gust=.5+.25*sin((a-v*T)*.43+1.7*sin(b*.21+T*.05))+.25*sin((a-v*T)*.171+b*.13+2.);gust=(.12+.88*gust*gust)*(uFilm_?.0072:.016)*min(1.,H/.003);
  for(int i=0;i<11*uOnce;i++){float f=float(i),L=.025*pow(1.274,f),k=2.*PI/L,th=(fract(f*.618034+.3)-.5)*2.2;vec2 d=vec2(wd.x*cos(th)-wd.y*sin(th),wd.y*cos(th)+wd.x*sin(th));float w_=omega(k,H)+k*U*d.x,off=k*length(vec2(along*1.2,px*dot(d,fall)))*.5,keep=exp(-off*off);slope+=d*(gust*keep*cos(dot(d,m)*k-w_*T+f*2.4));lost+=gust*gust*.5*(1.-keep*keep);}}
 // a foot or a finger: one push holds all lengths alike, each runs out as a ring at its own speed
 for(int i=0;i<8*uOnce;i++){vec4 g=uRing[i];float t=uT-g.z;if(t>7.||t<0.)continue;vec2 d=m-g.xy-vec2(U*t,0.);float r=length(d);if(r>.6+.6*t)continue;d/=max(r,.01);float sum=0.;
  for(int j=0;j<9*uOnce;j++){float L=.022*pow(1.3,float(j)),k=2.*PI/L,w_=omega(k,H),keep=exp(-pow(k*max(along,px*abs(dot(d,fall)))*.5,2.));sum+=keep*exp(-dies(k,w_,H)*t)*sin(k*r-w_*t);}
  sum*=g.w*.17/sqrt(1.+r*26.)*smoothstep(0.,.05,r)*smoothstep(0.,.12,t);slope+=d*sum;}
 if(!uFilm_){// what falls from the bowl's lip lands along a six-sided line and sends its waves in and out; thread by thread they are not in step
  vec2 z=m-uAt;float r=length(z),R=2.32*.93,q=abs(r-R);vec2 d=z/max(r,.01)*sign(r-R);for(int j=0;j<7*uOnce;j++){float L=.045*pow(1.42,float(j)),k=2.*PI/L,w_=omega(k,.36),turn_=floor(4.+float(j)*3.),keep=exp(-pow(k*max(along,px*abs(dot(d,fall)))*.5,2.)),a=.034*exp(-q*(.5+k*.006))/sqrt(1.+q*3.);slope+=d*a*keep*cos(k*q-w_*T+2.2*sin(turn_*atan(z.y,z.x)+float(j)*1.9+T*.7));lost+=a*a*.5*(1.-keep*keep);}}
 float sh=length(slope);slope*=.35/max(.35,sh);
 vec3 sl=vec3(uAx.z*slope.x+uAx.w*slope.y,0.,uAx.w*slope.x-uAx.z*slope.y),n=normalize(uPl.xyz-sl*vec3(1.,0.,1.)),v=normalize(ray),r=reflect(v,n);r.y=max(r.y,.004);
 // where that look lands in the mirrored picture. What it meets is taken to stand as far off as the west front, or the end of the choir
 float far=clamp(uFilm_?max(-m.x,8.):m.x-128.,6.,120.)/100.;vec4 c=uMir*vec4(P+r*far,1.);vec2 uv=c.xy/c.w*.5+.5;float cs=max(dot(-v,n),.02);
 // waves too small to be seen one by one smear what is mirrored: up and down by twice their slope, sideways only by that times the sine of how low one looks. So lamps and towers draw out into pillars, and their sides stay sharp
 float rough=2.*sqrt(lost)*far/(far+w)*uTall,lod=clamp(log2(max(rough*max(cs,.12),1.)),0.,4.5);vec3 mir=vec3(0.);
 for(int i=-3;i<4*uOnce;i++){float e=float(i)*.75;mir+=bare(textureLod(uGlass,clamp(uv+vec2(0.,e*rough*.5/float(textureSize(uGlass,0).y)),.001,.999),max(lod,log2(max(rough*.25,1.)))).rgb)*exp(-e*e*.5);} mir/=3.305;
 // near a side the water shows not the city but the inner face of the rim: the look, turned up, meets it within the drop. Its colour is what the picture has at that very place
 if(uFilm_){vec2 r2=vec2(dot(r.xz,uAx.zw),dot(r.xz,vec2(uAx.w,-uAx.z))),t2=(vec2(r2.x>0.?uBox.y:uBox.x,r2.y>0.?uBox.w:uBox.z)-m)/(sign(r2)*max(abs(r2),vec2(1e-4)));float t=max(min(t2.x,t2.y),0.),rise=t*max(dot(r,uPl.xyz),.0005),soft_=max(.004,t*sqrt(lost)*2.+px*.02);
  float in_=clamp((${(DROP * 100).toFixed(2)}-rise)/soft_+.5,0.,1.);if(in_>0.){vec3 q=inverse(mat3(uRx,uRu,uRf))*(P+r*t/100.-uEye);if(q.z>0.){vec2 s_=q.xy/q.z*.5+.5;if(all(greaterThan(s_,vec2(0.)))&&all(lessThan(s_,vec2(1.))))mir=mix(mir,bare(textureLod(uSeen,s_,0.).rgb),in_);}}}
cs=max(cs,sqrt(lost)*.7);float F=.02+.98*pow(1.-cs,5.);
 // the sun in the ripples: how many of them lean the right way. Only where the look meets open sky
 float open=step(.99999,textureLod(uFar,clamp(uv,.001,.999),0.).r);vec3 hv=normalize(uSun-v),hn=vec3(hv.x/hv.y,0.,hv.z/hv.y)-vec3(n.x/n.y,0.,n.z/n.y);float var=lost+.00012;vec3 sun=dSun.rgb*open*F*exp(-dot(hn,hn)/(2.*var))/(2.*PI*var*4.*max(cs,.05)*pow(hv.y,4.));
 vec3 L=bare(dry);vec3 damp=L*(uFilm_?mix(vec3(1.),vec3(.74,.69,.63),wet):vec3(1.));
 vec3 c_=mix(damp,mir,F*glass)+min(sun,vec3(30.))*glass;
 c_*=uOpen;c_=c_*(1.+c_*.12)/(1.+c_*.72);o=vec4(mix(dry,pow(clamp(c_,0.,1.),vec3(1./2.2)),cover),1.);}`);
  const quad = kit.vao(paint, [['aP', kit.store(new Float32Array([-1, -1, 3, -1, -1, 3])), 2, gl.FLOAT, 0, 0]]);

  // ---- falling water: three jets, and the threads that leave the upper bowl's lip. A sheet let go from an edge gathers into threads 2 pi sqrt2 capillary lengths apart, 2.4 cm (Fermigier and others, 1992); a jet swells every 4.5 breadths (Rayleigh) and breaks. The eye holds a fiftieth of a second, so a drop is a streak
  const F_ = [], [fa, fb] = q.at, tilt = Math.PI / 6, put = (p, s, k) => { const [x, z] = me.along(p[0], p[1]); F_.push(x, high(...q.at) + p[2] / 100, z, ...s, k); }, strip = (P, k, wide) => { for (let i = 0; i + 1 < P.length; i++) for (const [j, c] of [[i, -1], [i + 1, -1], [i, 1], [i, 1], [i + 1, -1], [i + 1, 1]]) put(P[j], [c, P[j][3], wide], k); };
  for (let i = 0; i < 3; i++) { const f = tilt + i * 2 * Math.PI / 3, P = []; for (let k = 0; k <= 16; k++) { const t = k / 16 * .43; P.push([fa + (1.12 + 1.55 * t) * Math.cos(f), fb + (1.12 + 1.55 * t) * Math.sin(f), 2.35 - 4.905 * t * t, t]); } strip(P, 0, .02); }
  { const c = (i, r) => [fa + r * Math.cos(tilt + i * Math.PI / 3), fb + r * Math.sin(tilt + i * Math.PI / 3)], top = 1.6, T1 = Math.sqrt((top - .36) / 4.905); for (let i = 0; i < 6; i++) for (let k = 0; k < 8; k++) { const t = [k / 8 * T1, (k + 1) / 8 * T1], at = (e, s) => { const p = c(i + e, 2.215 + .2 * s / T1); return [p[0], p[1], top - 4.905 * s * s]; }; for (const [e, s] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) put(at(e, t[s]), [(i + e) * 2.2 / .024, t[s], 0], 1); } }
  const falls = prog(`in vec3 aP,aS;in float aK;uniform mat4 uM;uniform vec2 uPx;out vec3 vS;out float vK;out float vW;void main(){vS=aS;vK=aK;vec4 c=uM*vec4(aP,1.);vW=1.;if(aK<.5){float wide=aS.z*.5*(1.+aS.y*.8)*.01*uPx.y/c.w,full=max(wide,.7);vW=wide/full;c.x+=aS.x*full/uPx.x*c.w;}gl_Position=c;vS.z=c.w;}`,
    `${LIGHT}in vec3 vS;in float vK,vW;uniform float uT;out vec4 o;void main(){float a,t=vS.y;if(vK<.5){float s=1.-vS.x*vS.x,k=(t-uT)/.043,broke=smoothstep(.12,.4,t),b=.5+.5*cos(6.28318*k+1.3*sin(k*.37));a=sqrt(max(s,0.))*mix(.8,mix(.35,.9,b),broke)*vW;}
 else{float w=max(fwidth(vS.x),1e-3),i=floor(vS.x),f=vS.x-i-.5,l=fract(sin(mod(i,550.)*12.9898)*4375.85),wide=.055/sqrt(1.+t*9.),thread=w>.7?2.*wide:smoothstep(wide+w*.5,max(wide-w*.5,0.),abs(f+(l-.5)*.3));float beat=.5+.5*sin((t-uT)*(34.+9.*l)+l*40.);a=thread*mix(.75,.25+.75*beat,smoothstep(.08,.25,t)*(1.-smoothstep(.7,1.4,w)));}
 vec3 c=dHor.rgb*.55+dSky.rgb*.16+dSun.rgb*.05;o=vec4(show(c),clamp(a,0.,1.)*.75);}`);
  const drops = kit.store(new Float32Array(F_)), fallen = kit.vao(falls, [['aP', drops, 3, gl.FLOAT, 28, 0], ['aS', drops, 3, gl.FLOAT, 28, 12], ['aK', drops, 1, gl.FLOAT, 28, 24]]);

  // ---- which water is looked at, and the city seen in it
  let now = null, job = 0, cost = 0, n_ = 0, dead = false; const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
  const seen = (M, w) => { const out = [0, 0, 0, 0, 0]; for (let i = 0; i < 4; i++) { const [x, z] = me.along(w.box[i & 1], w.box[2 + (i >> 1)]), c = [0, 1, 3].map(k => M[k] * x + M[4 + k] * w.y + M[8 + k] * z + M[12 + k]); if (c[0] < -c[2]) out[0]++; if (c[0] > c[2]) out[1]++; if (c[1] < -c[2]) out[2]++; if (c[1] > c[2]) out[3]++; if (c[2] < 0) out[4]++; } return !out.includes(4); };
  const inv = m => { const a = Array.from({ length: 4 }, (_, i) => [...[0, 1, 2, 3].map(j => m[j * 4 + i]), ...[0, 1, 2, 3].map(j => +(i === j))]); for (let c = 0; c < 4; c++) { let p = c; for (let r = c; r < 4; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c]; a[c] = a[c].map(v => v / d); for (let r = 0; r < 4; r++) if (r !== c) { const f = a[r][c]; a[r] = a[r].map((v, i) => v - f * a[c][i]); } } return a.map(r => r.slice(4)); };
  const choose = (M, eye) => { if (dead || !ready() || me.roots || +$('wx').value === 4) return null; const near = (x, y) => Math.hypot(eye[0] - x[0], eye[2] - x[1]) < y, g = me.along(...q.at); if (near(g, .45) && eye[1] > WELL.y && seen(M, WELL)) return WELL; const f = me.along(...FILM.at); if (filmed() && near(f, 4) && eye[1] * FILM.n[1] + eye[0] * FILM.n[0] + eye[2] * FILM.n[2] > FILM.d + .001 && seen(M, FILM)) return FILM; return null; };
  // the water's programs are looked at only once they are made, so a slow machine shows the square dry for a moment and does not stand still. One that fails, or a card that gives up, leaves the square dry
  const spare = gl.getExtension('KHR_parallel_shader_compile'); let good = false;
  const ready = () => { if (good) return true; if (gl.isContextLost()) { dead = true; return false; } if (spare && ![paint, falls].every(p => gl.getProgramParameter(p.p, spare.COMPLETION_STATUS_KHR))) { setTimeout(kit.ask, 200); return false; } try { paint.u; falls.u; good = true; } catch (e) { console.error(e); dead = true; } return good; };
  // a card that has given up once on this machine gets the dry square from then on; the page says so
  const note = v => { try { if (v) localStorage.setItem('pond-dry', v); return localStorage.getItem('pond-dry'); } catch (e) { return null; } }; if (note()) { dead = true; box.checked = false; S_.on = false; S_.t = 1e4; }
  gl.canvas.addEventListener('webglcontextlost', () => { dead = true; if (now) note('1'); $('read').textContent = 'The graphics card stopped drawing. Reload the page' + (now ? '; the square will then stay dry.' : '.'); });
  box.addEventListener('change', () => { if (box.checked && dead && !gl.isContextLost()) { try { localStorage.removeItem('pond-dry'); } catch (e) { /* nothing kept, nothing to forget */ } dead = false; kit.ask(); } });
  me.pond = {
    get now() { return now; }, rings, touch, stats: { get cost() { return cost; } },
    before(M, sun, eye, quick, w, h) {
      if (job) { cancelAnimationFrame(job); job = 0; } const t = clock(); if (S_.last) S_.t += Math.min(.25, t - S_.last) * FAST / 60; S_.last = t; window.POND.deep = S_.on && S_.t >= J.full;
      const water = choose(M, eye); if (!water) { now = null; S_.last = 0; return null; }
      if (document.body.classList.contains('on-foot')) { const at = me.metres(eye[0], eye[2]); if (!foot || Math.hypot(at[0] - foot[0], at[1] - foot[1]) > .7) { if (foot && under(...at)) { const d = [at[0] - foot[0], at[1] - foot[1]], l = Math.hypot(...d) || 1; if (l < 3) touch(at[0] + d[0] / l * .5 - d[1] / l * .1 * side, at[1] + d[1] / l * .5 + d[0] / l * .1 * side); side = -side; } foot = at; } } else foot = null;
      const { n, d } = water, R = new Float32Array(16); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) R[j * 4 + i] = +(i === j) - 2 * n[i] * n[j]; R[12 + i] = 2 * d * n[i]; } R[15] = 1;
      const N = mul(M, R), I = inv(N), lift = water.film ? DROP + .0003 : -.0001, C = [...n, -(d + lift)], v = [0, 1, 2, 3].map(j => [0, 1, 2, 3].reduce((s, i) => s + C[i] * I[i][j], 0)), Q = [Math.sign(v[0]), Math.sign(v[1]), 1, 1], k = 2 / v.reduce((s, c, i) => s + c * Q[i], 0);          // nothing under the water is seen in it (Lengyel, 2005)
      for (let j = 0; j < 4; j++) N[j * 4 + 2] = k * C[j] - N[j * 4 + 3]; const turned = a => { const s = a.reduce((t, c, i) => t + c * n[i], 0); return a.map((c, i) => c - 2 * s * n[i]); }; Object.assign(N, { f: M.f, a: M.a, shift: M.shift, R: turned(M.R), U: turned(M.U), F: turned(M.F) });
      const s = quick ? .5 : 1, f = frame('glass', Math.max(8, Math.round(w * s)), Math.max(8, Math.round(h * s)), true); now = { water, M, N, eye: [...eye], sun: [...sun], w, h, glass: f };
      return { M: N, h: f.h, aim(sky) { gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, f.w, f.h); gl.clearColor(...sky, 1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); }, done() { gl.bindTexture(gl.TEXTURE_2D, f.c); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, null); } };
    },
    // from: the smoothed frame the city was drawn in, dry: the same, one sample a dot. The wet picture goes into a place of ours, which the page then lays on the canvas; `lay` lays it there again as the water moves
    after(from, dry, quick) { const { w, h } = now, z = frame('deep', w, h); now.dry = dry; now.wet = frame(quick ? 'moving' : 'resting', w, h); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, z.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); this.paint(); this.again(); return now.wet.c; },
    lay: () => {},
    paint() {
      const { water, M, N, eye, sun, w, h, glass, dry, wet } = now, f = frames.deep, u = paint.u; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, wet.f); gl.viewport(0, 0, w, h); for (const c of [gl.DEPTH_TEST, gl.BLEND, gl.STENCIL_TEST, gl.CULL_FACE, gl.SCISSOR_TEST]) gl.disable(c); gl.colorMask(true, true, true, true); gl.useProgram(paint.p);
      [['uSeen', dry], ['uDeep', f.z], ['uGlass', glass.c], ['uFar', glass.z], ['uComes', comes]].forEach(([k, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); if (u[k]) gl.uniform1i(u[k], i); }); gl.activeTexture(gl.TEXTURE0);
      const j = [0, 1, 2].reduce((b, i) => Math.abs(M[i * 4 + 3]) > Math.abs(M[b * 4 + 3]) ? i : b, 0), za = M[j * 4 + 2] / M[j * 4 + 3], zb = M[14] - za * M[15], big = Math.hypot(...ax);
      gl.uniform3fv(u.uEye, eye); gl.uniform3fv(u.uSun, sun); gl.uniform1f(u.uOpen, 1.25 * (me.open || 1)); gl.uniform4f(u.uAx, o[0], o[1], ax[0] / big, ax[1] / big); gl.uniform4f(u.uPl, ...water.n, water.d); gl.uniform4f(u.uBox, ...water.box); gl.uniform2f(u.uAt, ...water.at); gl.uniform2f(u.uSize, w, h); gl.uniform2f(u.uZw, za, zb); gl.uniformMatrix4fv(u.uMir, false, N); gl.uniform1f(u.uT, clock() % 4096); gl.uniform1f(u.uTall, glass.h * M.f / 2);
      gl.uniform1i(u.uOnce, 1); gl.uniform1f(u.uRun, S_.t); gl.uniform1f(u.uOn, S_.on ? 1 : 0); gl.uniform1i(u.uFilm_, water.film ? 1 : 0); gl.uniform4fv(u['uRing[0]'] || u.uRing, rings); gl.uniform3fv(u.uRx, M.R.map(v => v * M.a / M.f)); gl.uniform3fv(u.uRu, M.U.map(v => v / M.f)); gl.uniform3fv(u.uRf, M.F.map((v, i) => v - M.U[i] * M.shift / M.f));
      gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!water.film) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(falls.p); gl.uniformMatrix4fv(falls.u.uM, false, M); gl.uniform2f(falls.u.uPx, w / 2, h * M.f / 2); gl.uniform1f(falls.u.uT, clock() % 4096); if (falls.u.uOpen) gl.uniform1f(falls.u.uOpen, 1.25 * (me.open || 1)); gl.bindVertexArray(fallen); gl.drawArrays(gl.TRIANGLES, 0, F_.length / 7); gl.disable(gl.BLEND); }
      gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.DEPTH_TEST);
    },
    // it goes on by itself while it is looked at, and leaves a slow machine at least half its time
    again() {
      if (!now || job || document.hidden) return; const rest = still(), far = Math.hypot(now.eye[0] - me.along(...now.water.at)[0], now.eye[2] - me.along(...now.water.at)[1]) > 2.2, change = now.water.film && (S_.on ? S_.t < J.full + 1 : S_.t < 190); if ((rest || far) && !change) return;
      const step = () => { job = requestAnimationFrame(() => { job = 0; if (!now) return; const t = clock(); S_.t += Math.min(.25, t - S_.last) * FAST / 60; S_.last = t; if (now.water.film && (!filmed() || S_.on && S_.t >= J.full && !window.POND.deep)) { kit.ask(); return; } this.paint(); this.lay(now.wet.c); if (n_++ % 15 === 0) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); cost = (clock() - t) * 1000; } if (cost > 400 && !change) return; this.again(); }); };
      setTimeout(() => { if (!job && now) step(); }, Math.max(22, cost));
    },
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { S_.last = clock(); kit.ask(); } });
};
