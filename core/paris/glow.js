'use strict';

// At rest the finished picture is kept once with its depths, and a frame lays one see-through strip a sounding pipe over it, so what stands before a pipe hides its light and the church is not drawn again. While one moves, the strips go into the picture itself.
//   const g = GLOW(gl, { song, over }): song() -> { row: [[start, stop, pipe]], t } or null; over(texture) lays a picture on the page, or returns false while it cannot
//   g.into(frame, w, h, M, place, eye, rest) after the church is drawn and before its frame is settled; g.leave() outside. M, place: 4 by 4, by columns; place takes the church's metres to the model
window.GLOW = (gl, { song, over }) => {
  const FADE = .32, W = .45; let P = null, A, B, p, U, bare, still = null, live = false, lit = false, seat = null, beats = 0, wait = 24;      // s, how a pipe's light goes out; m, how far its veil reaches: CHOSEN
  const ready = fetch('pipes.json').then(r => { if (!r.ok) throw Error('pipes.json'); return r.json(); }).then(j => { P = j; }).catch(e => console.error(e));
  const build = () => {
    const n = P.pipes.length; A = new Float32Array(n * 4); B = new Float32Array(n * 4); P.pipes.forEach(([x, y, r, foot, mouth, top], i) => { A.set([x, y, r, 0], i * 4); B.set([foot, mouth, top, 0], i * 4); }); const shader = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, '#version 300 es\nprecision highp float;' + s); gl.compileShader(q); return q; }; p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, `uniform vec4 uA[${n}],uB[${n}];uniform mat4 uV;uniform vec3 uE;out vec2 q;flat out vec4 a,b;const float W=${W};
void main(){a=uA[gl_InstanceID];b=uB[gl_InstanceID];if(a.w<.004){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 t=normalize(uE.xy-a.xy),c=vec2(gl_VertexID&1,gl_VertexID>>1);q=vec2((c.x*2.-1.)*(a.z+W),mix(b.x-W,b.z+W,c.y));
vec3 P=vec3(a.xy+t*a.z+vec2(-t.y,t.x)*q.x,q.y);gl_Position=uV*vec4(P+normalize(uE-P)*.05,1.);}`));                    // a strip that turns to the eye, on the pipe's front
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, `in vec2 q;flat in vec4 a,b;out vec4 o;void main(){float x=q.x/a.z,over=max(b.x-q.y,q.y-b.z),d=length(vec2(max(abs(q.x)-a.z,0.),max(over,0.)));
float foot=smoothstep(b.x,b.y,q.y),wide=mix(.3,1.,foot),in_=over<0.&&abs(x)<wide?sqrt(1.-x*x/(wide*wide)):0.,near=exp(-abs(q.y-b.y)*1.6);
float body=in_*(.5+.5*near),veil=.20*exp(-d*9.)*smoothstep(.45,.25,d);o=vec4((body*vec3(1.,.70,.34)+veil*vec3(1.,.62,.28))*a.w,1.);}`));               // brightest at the mouth, where the sound is made; the veil is a bright thing's glare in the eye
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('glow: ' + gl.getProgramInfoLog(p)); U = Object.fromEntries(['uA', 'uB', 'uV', 'uE'].map(k => [k, gl.getUniformLocation(p, k)])); bare = gl.createVertexArray();
  };
  // how brightly each pipe shines now; whether any does
  const levels = () => { const s = P && song(); if (P && !p) build(); if (!p) return false; for (let i = 3; i < A.length; i += 4) A[i] = 0; if (!s || !s.row) return false; const t = s.t; let any = false; for (const [a, z, i] of s.row) { if (a > t) break; if (t > z + 6 * FADE) continue; const v = Math.min(1, (t - a) / P.pipes[i][6]) * (t > z ? Math.exp((z - t) / FADE) : 1); if (v > .004) any = true; A[i * 4 + 3] = Math.max(A[i * 4 + 3], v); } return any; };
  const lay = () => { gl.useProgram(p); gl.uniform4fv(U.uA, A); gl.uniform4fv(U.uB, B); gl.uniformMatrix4fv(U.uV, false, seat.V); gl.uniform3fv(U.uE, seat.E); gl.bindVertexArray(bare); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); for (const k of [gl.CULL_FACE, gl.STENCIL_TEST]) gl.disable(k); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, P.pipes.length); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(null); };
  const drop = () => { if (!still) return; for (const f of still.f) gl.deleteFramebuffer(f); for (const t of still.t) gl.deleteTexture(t); gl.deleteRenderbuffer(still.d); still = null; };
  const room = (w, h) => { if (still && still.w === w && still.h === h) return; drop(); const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, w, h);
    const t = [0, 1].map(() => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; });
    const f = t.map(t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, d); return f; }); still = { w, h, d, t, f }; };
  const copy = (from, to, w, h, what) => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, what, gl.NEAREST); };
  // over the picture at rest, some 30 times a second, or as often as leaves a slow card two thirds of its time
  const frame = () => { const go = ms => setTimeout(() => requestAnimationFrame(frame), ms); if (!live || !still) return go(150); const t0 = performance.now(), any = levels(); if (!any && !lit) return go(60); const { f, t, w, h } = still;
    if (any) { copy(f[0], f[1], w, h, gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, f[1]); gl.viewport(0, 0, w, h); lay(); } if (over(t[any ? 1 : 0]) !== false) { lit = any; me.frames++; if (beats++ % 20 === 0) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); wait = Math.max(24, 2 * (performance.now() - t0)); } } go(wait); };
  const me = { ready, frames: 0, levels: () => levels() ? A.filter((v, i) => i % 4 === 3 && v > .004).length : 0,
    leave() { live = false; if (still) drop(); },
    into(from, w, h, M, place, eye, rest) { live = false; if (!P) return; const k2 = place[0] ** 2 + place[1] ** 2 + place[2] ** 2, d = [0, 1, 2].map(i => eye[i] - place[12 + i]), V = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) V[j * 4 + i] += M[k * 4 + i] * place[j * 4 + k]; seat = { V, E: [0, 4, 8].map(i => (place[i] * d[0] + place[i + 1] * d[1] + place[i + 2] * d[2]) / k2) };
      if (rest) { room(w, h); copy(from, still.f[0], w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); live = true; } const any = levels(); if (any) { gl.bindFramebuffer(gl.FRAMEBUFFER, from); gl.viewport(0, 0, w, h); lay(); } lit = lit || any; gl.bindFramebuffer(gl.FRAMEBUFFER, from); } };
  frame(); return me;
};
