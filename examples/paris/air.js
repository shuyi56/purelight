'use strict';

// One air makes all of it: SKYLIGHT and `facing` (day.js, cut from the cathedral's own page) solve sunlight through round air for the sun's height, and give the sun's beam, the sky's light on level ground, how that light
// changes with the way a wall faces, and the sky one sees. Every program of the page, and the church's stones, read the same numbers from one block (`Day`), so houses, trees, water and church cannot stand in different days.
// WEATHER, by numbers: how much of the sky is cloud, how far one sees, how wet, how white.
//   MEASURED: light under cloud, G = Gclear (1 - .75 N^3.4) (Kasten and Czeplak 1980); an overcast sky three times as bright overhead as at its foot (CIE); one sees as far as contrast falls to 2 in 100 (Koschmieder: 3.912 over the distance)
//   DERIVED: a wet stone's colour, from light caught under its film of water, a (1-p) / (1 - p a) (Angstrom 1925; p for diffuse light in water, Lekner and Dorf 1988)
//   GUESSED: the distances in rain, snow and fog; how thick the fog lies; how much darker rain cloud is than plain cloud; the clouds' shapes
window.DAYLIGHT = `layout(std140) uniform Day{vec4 dSun,dSky,dG,dR,dP,dQ,dTo,dAir,dRow,dVeil,dHor,dZen,dWx;};`;
window.AIRLAW = `
vec3 dayOn(vec3 n){float s=dot(n.xz,dTo.xz),h=1.-n.y*n.y;return dSky.rgb*max(1.+dR.rgb*h+dP.rgb*s+dQ.rgb*s*s,0.)*(.5+.5*n.y)+dG.rgb*(.5-.5*n.y);}
vec3 dayLook(vec3 d){return mix(dHor.rgb,dZen.rgb,1.-exp(-3.2*max(d.y,0.)));}
vec3 dayWet(vec3 a,float w){return mix(a,a*.5/(1.-.5*a),w);}
// air between the eye and what it sees: thinner upward, so a tower stands out of a fog
float dayThru(){if(dAir.w<.5)return 1.;float d=1./gl_FragCoord.w,y=d*(dRow.x+dRow.y*gl_FragCoord.y),k=y*dAir.y,m=abs(k)<1e-3?1.-.5*k:(1.-exp(-k))/k;return exp(-dAir.x*d*exp(-max(dAir.z,0.)*dAir.y)*min(m,1e3));}
vec3 dayAir(vec3 c){return dAir.w<.5?c:mix(dVeil.rgb,c,dayThru());}`;
window.AIR = gl => {
  const KINDS = [      // cloud: share of the sky; light: what is left of it under rain cloud or fog; far: metres one sees; high: metres over which the air thins to a third
    { name: 'Clear', cloud: 0, light: 1, far: 22000, high: 1200, wet: 0, white: 0 }, { name: 'Fair', cloud: .4, light: 1, far: 22000, high: 1200, wet: 0, white: 0 }, { name: 'Overcast', cloud: 1, light: 1, far: 12000, high: 1200, wet: 0, white: 0 },
    { name: 'Rain', cloud: 1, light: .8, far: 2600, high: 900, wet: 1, white: 0, falls: 'rain' }, { name: 'Snow', cloud: 1, light: .85, far: 1800, high: 500, wet: 0, white: 1, falls: 'snow' }, { name: 'Fog', cloud: 1, light: .8, far: 420, high: 42, wet: .35, white: 0 }];
  const Y = [.2126, .7152, .0722], lum = v => v[0] * Y[0] + v[1] * Y[1] + v[2] * Y[2], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), by = (v, k) => v.map(x => x * k);
  const N = 52, block = new Float32Array(N), buf = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, buf); gl.bufferData(gl.UNIFORM_BUFFER, 4 * N, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, buf);
  let key = '', sky = null, dome = null, W = KINDS[0], light = null;
  const me = { KINDS, kind: 1, get light() { return light; }, get weather() { return W; } };
  const solve = (sun, kind, real) => {
    const k = [...sun.map(v => v.toFixed(4)), kind, me.night, me.noel, (me.shine ?? 1).toFixed(2), real && me.real && me.real.key].join(); if (k === key) return; key = k; W = real && me.real || KINDS[kind]; const e = Math.max(sun[1], .02), A = SKYLIGHT.now(e), to = Math.hypot(sun[0], sun[2]) || 1;
    // facing speaks of a sun in x; only its way round matters, and `dTo` turns it
    const F = facing([Math.sqrt(1 - e * e), 0, e], A), clear = lum(A.sun) * e + lum(A.sum), N_ = W.cloud, all = clear * (1 - .75 * N_ ** 3.4) * W.light, GREY = [.97, 1, 1.05], veiled = Math.max(0, (N_ - .5) * 2), over = me.night ? Math.max(veiled, 1 - (me.shine ?? 1)) : veiled;      // over: how much of the light comes evenly from cloud
    let beam = by(A.sun, 1 - over), day = mix(A.sum, by(GREY, all), over), hor = mix(A.hor, by(GREY, all * 3 / 7), over), zen = mix(A.zen, by(GREY, all * 9 / 7), over); if (N_ > 0 && over === 0) { const add = by(GREY, .16 * N_ * clear); day = day.map((v, i) => v + add[i]); hor = hor.map((v, i) => v + add[i]); }      // white clouds send down light of their own (guessed: a tenth more)
    const even = [-.208, 0, 0], [R, P, Q] = F.map((row, j) => mix(row, [even[j], even[j], even[j]], over)), back = W.white ? .8 : W.wet > .5 ? .2 : .3, bounce = beam.map((v, i) => back * (v * e + day[i]));
    // the eye gives way to most of a change of light, not to all of it: dusk stays darker than noon. Key: the picture's middle under a July noon as it was
    // and it gives way to most of the light's colour: to the mean of a place's six sides, by the share D of CIECAM02 (17,500 cd/m2: a white sheet in the light 1), the rule the eye has inside the church (bay.js, `share`). Without it a white card before the west front, at 17:20, stood at b* 13
    const wide = Math.sqrt(1 - e * e) + e, about = day.map((v, i) => .5 * (v + bounce[i]) + beam[i] * wide / 6), D = 1 - Math.exp(-(lum(about) * 17500 * .47 + 42) / 92) / 3.6, used = about.map(v => (lum(about) / v) ** D);
    const seen = lum(beam) * (.35 * e + .35 * Math.sqrt(1 - e * e)) + lum(day) * .8, x = (1.02 / seen) ** .86 * (me.night ? .25 * (.4 + 1.1 * Math.sqrt(me.shine ?? 1)) * Math.min(1, .5 + e) : 1), veil = W.name === 'Fog' ? by(GREY, all * .95) : W.name === 'Snow' ? by(GREY, all * .85) : mix(hor, mix(hor, zen, .4), over), S = v => v.map((c, i) => c * x * used[i] * (me.night ? [.74, .92, 1.22][i] + (me.shine ?? 1) * [-.14, -.02, .33][i] : 1));
    light = { x, sun: S(beam), sky: S(day), bounce: S(bounce), facing: [R, P, Q], hor: S(W.name === 'Fog' || W.name === 'Snow' ? veil : hor), zen: S(W.name === 'Fog' || W.name === 'Snow' ? mix(veil, zen, .3) : zen), veil: S(veil), to: [sun[0] / to, 0, sun[2] / to], over, e, dir: sun };
    const night = me.noel && kind === 4; if (night) { const o = () => [0, 0, 0], one = () => [1, 1, 1]; light = { ...light, x: 1, sun: o(), sky: one(), bounce: one(), facing: [o(), o(), o()], hor: o(), zen: o(), veil: o() }; [R, P, Q].forEach(v => v.fill(0)); }
    const put = (i, v, w = 0) => { block.set(v, i * 4); block[i * 4 + 3] = w; }; put(0, light.sun); put(1, light.sky); put(2, light.bounce); put(3, R); put(4, P); put(5, Q); put(6, light.to); put(9, light.veil); put(10, light.hor); put(11, light.zen); block.set([W.wet, W.white, N_, veiled], 48);
    sky = { A, fresh: true };
  };
  // the numbers for one look: `near`: the city is what is shown, at a unit of 100 m, and the air lies in it; from over the whole land it does not
  me.set = (sun, M, eye, high, near, inside) => {
    solve(sun, near ? me.kind : 0, near && !me.noel); const on = near && !inside, clear = me.noel && me.kind === 4;
    block.set([3.912 / W.far * 100, 100 / W.high, eye[1] - .076, on && !clear ? 1 : 0], 28); block.set([M.F[1] + M.U[1] * (-1 - M.shift) / M.f, 2 * M.U[1] / M.f / high, 0, 0], 32); block[48] = on ? W.wet : 0; block[49] = on ? W.white : 0;
    gl.bindBuffer(gl.UNIFORM_BUFFER, buf); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, block); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, buf);
  };
  // the sky itself, behind everything: the solved air, the sun in it, and cloud
  let over = null, mark = null, swept = null, last = 0; const blown = [0, 0]; const calm = matchMedia('(prefers-reduced-motion: reduce)'); me.go = [0, 0]; me.seen = null;
  // where the clouds are now: `hour` on the clock, `day` of the year
  me.step = (hour, day) => { const t = performance.now() / 1000, dt = Math.min(1, t - last), to = hour * .6; last = t; if (!calm.matches) (W.blow ? W.blow.map(v => v * 1.5) : [7.5, -2.7]).forEach((v, i) => { blown[i] += dt * v / 1400 * 1.7; }); swept = swept === null || calm.matches ? to : swept + (to - swept) * (1 - Math.exp(-dt / .7)); const k = swept + day * 7.3 % 200; me.go = [blown[0] + k * .94, blown[1] + k * -.34]; };
  // uMoon.w: 0 none, 1 by day, 2 by night, when what lights the city is not drawn as a sun
  const discs = p => { const q = me.hangs; gl.uniform4f(p.u.uMoon, ...(q ? q.moon : [0, 1, 0]), q ? me.night ? 2 : 1 : 0); gl.uniform3fv(p.u.uSunny, q ? q.sun : [0, 1, 0]); };
  const look = (p, M) => { discs(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, me.T); gl.uniform1i(p.u.uD, 0); gl.uniform1f(p.u.uK, light.x); gl.uniform3fv(p.u.uX, by(M.R, M.a / M.f)); gl.uniform3fv(p.u.uU, by(M.U, 1 / M.f)); gl.uniform3fv(p.u.uF, M.F.map((v, i) => v - M.U[i] * M.shift / M.f)); };
  // after the city: what is still as far as can be is sky. Its share of each dot goes into the picture's alpha
  me.mark = (kit, M, mask) => { me.seen = null; if (!dome || !mask || me.noel || !W.cloud || W.name === 'Fog') return; gl.useProgram(mark.p); gl.bindVertexArray(me.v); gl.colorMask(false, false, false, true); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.DEPTH_TEST); for (const [f, a] of [[gl.ALWAYS, 1], [gl.EQUAL, 0]]) { gl.depthFunc(f); gl.uniform1f(mark.u.uA, a); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.depthFunc(gl.LESS); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.bindVertexArray(null); me.seen = { kit, mask, go: [...me.go], M: Object.assign([], { R: M.R, U: M.U, F: M.F, a: M.a, f: M.f, shift: M.shift }) }; };
  me.drift = pic => { const s = me.seen; if (!s || !gl.isTexture(s.mask)) return false; s.kit.common(over, light.dir); look(over, s.M); gl.uniform4f(over.u.uGo, ...me.go, ...s.go); [['uPic', 2, pic], ['uMask', 3, s.mask]].forEach(([n, i, t]) => { gl.uniform1i(over.u[n], i); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(me.v); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); return true; };
  me.dome = (kit, M) => {
    if (me.noel && me.kind === 4) return;
    const { prog, common } = kit; if (!dome) {
      const make = over_ => prog('in vec2 aQ;out vec2 vQ;void main(){vQ=aQ;gl_Position=vec4(aQ,1.,1.);}', `${kit.LIGHT}in vec2 vQ;uniform sampler2D uD;uniform vec3 uX,uU,uF,uSunny;uniform float uK;uniform vec4 uGo,uMoon;out vec4 o;
float h1(vec2 p){uvec2 v=uvec2(ivec2(p)+32768);v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;return float(v.x>>8u)/16777216.;}
float no(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
float puff(vec2 p,float w){float s=0.,a=.5,t=0.;for(int i=0;i<6;i++){float k=1.-smoothstep(.25,1.,w);if(k<=0.)break;s+=a*mix(.5,no(p),k);t+=a;a*=.52;p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;w*=2.;}return s/t;}
vec3 sky_(vec2 go){vec3 d=normalize(uF+vQ.x*uX+vQ.y*uU);float up=max(d.y,0.);vec3 c;
 float az=acos(clamp(dot(normalize(d.xz+1e-6),dTo.xz),-1.,1.))/3.14159265;vec4 t=texture(uD,(vec2(az,sqrt(up))*vec2(127.,47.)+.5)/vec2(128.,48.));vec3 clear=t.rgb*uK;float s=dot(d,uSun);
 vec4 ball=vec4(0.);if(uMoon.w>0.&&dot(d,uMoon.xyz)>.9998){vec3 v=(d-uMoon.xyz*dot(d,uMoon.xyz))/.00452;float r=length(v),a=length(fwidth(d))/.00452,h=sqrt(max(1.-r*r,0.));ball=vec4(vec3(1.,.96,.88)*smoothstep(-.06-a*.5,.12+a*.5,dot(v-uMoon.xyz*h,uSunny)),1.-smoothstep(1.-a*.5,1.+a*.5,r));}
 if(uMoon.w<1.5){vec3 disc=dSun.rgb/2.163e-5*step(.9999892,s);clear+=min(disc,vec3(60.))*(1.-ball.a)+ball.rgb*ball.a*.12*dSun.rgb;}else{float y_=dot(clear,vec3(.2126,.7152,.0722))*.4;clear=mix(clear*.4,vec3(y_),.65)*vec3(.74,.92,1.22)/(1.+2.*y_);clear+=ball.rgb*ball.a*4.;}c=mix(clear,dayLook(d),dWx.w);
 // cloud lies level, 1.4 km up, so toward the horizon it draws together. A dome a little flatter than the plane keeps its foot from running to nothing
 vec2 p=d.xz/(up+.06)*1.7;float w=max(length(dFdx(p)),length(dFdy(p)));p-=go;
 if(dWx.w<.5&&dWx.z>0.){float f=puff(p+3.1,w),m=smoothstep(.0,.11,f-(.63-.32*dWx.z)),toward=puff(p+3.1+dTo.xz*.16,w),thick=clamp((toward-f)*3.5+.55,0.,1.),silver=pow(max(s,0.),12.)*.5;
  vec3 lit_=dSun.rgb*(.34+silver)+dSky.rgb*.8,dark=dSun.rgb*.13+dSky.rgb*.9;vec3 cl=mix(dark,lit_,clamp(thick*.6+.5-m*.22,0.,1.));m*=smoothstep(0.,.05,d.y);cl=mix(dVeil.rgb,cl,smoothstep(0.,.25,d.y));c=mix(c,cl,m*.94);}
 else if(dWx.w>.5&&dWx.y<.5){float f=puff(p*vec2(.55,.8)+1.7,w);c*=mix(1.,.72+.56*f,smoothstep(.02,.3,d.y));}
 if(dAir.w>.5)c=mix(dVeil.rgb,c,exp(-dAir.x/dAir.y*exp(-max(dAir.z,0.)*dAir.y)/max(d.y,.004)*(dWx.w>.5?1.:.35)));
 c*=uOpen;c=c*(1.+c*.12)/(1.+c*.72);return pow(clamp(c,0.,1.),vec3(1./2.2));}
${over_ ? 'uniform sampler2D uPic,uMask;void main(){vec2 u=vQ*.5+.5;vec3 c=texture(uPic,u).rgb,d=sky_(uGo.xy)-sky_(uGo.zw);o=vec4(c+(1.-texture(uMask,u).a)*d,1.);}' : 'void main(){o=vec4(sky_(uGo.xy),1.);}'}`);
      dome = make(false); over = make(true); mark = prog('in vec2 aQ;void main(){gl_Position=vec4(aQ,1.,1.);}', 'uniform float uA;out vec4 o;void main(){o=vec4(uA);}');
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); me.v = kit.vao(dome, [['aQ', b, 2, gl.FLOAT, 0, 0]]); me.T = gl.createTexture();
    }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, me.T);
    if (sky.fresh) { sky.fresh = false; const w = 128, h = 48, t = new Float32Array(w * h * 4), e = light.e, se = Math.sqrt(1 - e * e); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const z = (j / (h - 1)) ** 2, az = Math.PI * i / (w - 1); t.set([...SKYLIGHT.at(sky.A, z, az)(z * e + Math.sqrt(1 - z * z) * se * Math.cos(az)), 1], (j * w + i) * 4); }
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    common(dome, light.dir); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, me.T); gl.uniform1i(dome.u.uD, 0); gl.uniform1f(dome.u.uK, light.x); gl.uniform3fv(dome.u.uX, by(M.R, M.a / M.f)); gl.uniform3fv(dome.u.uU, by(M.U, 1 / M.f)); gl.uniform3fv(dome.u.uF, M.F.map((v, i) => v - M.U[i] * M.shift / M.f));
    discs(dome); gl.uniform4f(dome.u.uGo, ...me.go, 0, 0); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindVertexArray(me.v); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
  };
  // What falls: laid over the picture on a sheet of its own, thirty times a second, so the city itself is not drawn again for a drop. The drops hang in a box round the eye, in metres; one that leaves on one side comes in on the other.
  // Rain: drops of 1 to 3 mm fall 4 to 8 m/s (Gunn and Kinzer 1949); one sees each as a streak as long as it falls in a fiftieth of a second. Flakes: 1 m/s, swaying. The number of each and the wind are guessed
  const sheet = document.createElement('canvas'); sheet.setAttribute('aria-hidden', 'true'); sheet.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none'; sheet.hidden = true; gl.canvas.after(sheet); const g = sheet.getContext('2d'), DROPS = 900, box = [9, 7, 9], seed = Array.from({ length: DROPS }, (_, i) => [.5, .6180340, .7548777, .8191725, .3247180].map((k, j) => (i * k + j * .137) % 1)); seed.forEach((s, i) => { s[0] = i * .7548777 % 1; s[1] = i * .5698403 % 1; });
  let view = null, timer = 0; const still = matchMedia('(prefers-reduced-motion: reduce)');
  const drops = () => {
    timer = 0; if (!view || sheet.hidden) return; const { M, eye } = view, w = innerWidth, h = innerHeight, t = still.matches ? 0 : performance.now() / 1000, rain = W.falls === 'rain', n = Math.round((rain ? DROPS : 700) * (W.amount ? Math.min(1, .7 * W.amount ** .21) : 1)), push = W.blow ? W.blow.map(v => Math.max(-4, Math.min(4, v * .33))) : null; if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; } g.clearRect(0, 0, w, h);
    const E = eye.map(v => v * 100), wrap = (v, b) => ((v % b) + b) % b - b / 2, tone = Math.min(235, 150 + 90 * lum(light.sky)), to = p => { const d = p[0] * M.F[0] + p[1] * M.F[1] + p[2] * M.F[2]; if (d < .5) return null; const x = (p[0] * M.R[0] + p[2] * M.R[2]) * M.f / M.a / d, y = (p[0] * M.U[0] + p[1] * M.U[1] + p[2] * M.U[2]) * M.f / d + M.shift; return [(x + 1) / 2 * w, (1 - y) / 2 * h, d]; };
    g.lineCap = 'round'; for (let i = 0; i < n; i++) { const s = seed[i], v = rain ? 4 + 4 * s[3] : .7 + .6 * s[3], sway = rain ? 0 : .25 * Math.sin(t * (1 + s[4]) + 20 * s[2]), gone = push ? [push[0], -v, push[1]] : [rain ? 1.1 : .7, -v, rain ? .5 : .35], p = [0, 1, 2].map(k => wrap(s[k] * box[k] + gone[k] * t + (k === 0 ? sway : 0) - E[k], box[k])), a = to(p); if (!a) continue; const near = Math.min(1, (a[2] - .5) * 1.2) * Math.min(1, Math.max(0, (4.4 - a[2]) * .8));
      if (rain) { const b = to(p.map((x, k) => x - gone[k] * .02)); if (!b) continue; g.globalAlpha = .34 * near; g.strokeStyle = `rgb(${tone},${tone + 4},${tone + 10})`; g.lineWidth = Math.max(.6, .0016 * h * M.f / 2 / a[2]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      else { g.globalAlpha = .85 * near; g.fillStyle = me.noel ? '#9aa6bd' : '#fbfcff'; g.beginPath(); g.arc(a[0], a[1], Math.max(.7, (.0022 + .002 * s[2]) * h * M.f / 2 / a[2]), 0, 6.2832); g.fill(); } }
    if (!still.matches) timer = setTimeout(() => requestAnimationFrame(drops), 26);
  };
  me.fall = (on, M, eye) => { const want = !!(on && W.falls && !me.noel); if (want) view = { M, eye }; if (sheet.hidden === !want && (timer || still.matches && want || !want)) { if (still.matches && want) drops(); return; } sheet.hidden = !want; if (want && !timer) drops(); };
  return me;
};
