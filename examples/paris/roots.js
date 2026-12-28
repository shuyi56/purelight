'use strict';
// The roots under the 2,369 trees, solved by the root thread (/mnt/project-files/root-network/paris). 18 bytes a piece: two ends in 2.5 cm from the grid's middle and the river's level, two radii in .1 mm, the tree. Thick pieces first.
window.ROOTS = async ({ gl, prog, FIELD, LIGHT, common }, { ask }) => {
  const BARK = [.195, .156, .101];             // oak bark, measured (Juola and others 2022, from the garden's table); that roots wear it is inferred
  const get = (f, as) => fetch('roots/' + f).then(r => { if (!r.ok) throw Error(f); return r[as](); }), [main, index] = await Promise.all([get('main.bin', 'arrayBuffer'), get('index.json', 'json')]);
  const pr = prog(`in vec3 aA,aB;in vec2 aR;uniform mat4 uM;uniform vec3 uEye;uniform float uPx;out vec3 vU,vV;out float vS;
void main(){vec3 a=aA/4000.,b=aB/4000.;float e=float(gl_VertexID&1)*2.-1.,t=float(gl_VertexID>>1);vec3 q=mix(a,b,t),d=normalize(b-a+1e-9),v=normalize(uEye-q),u=normalize(cross(d,v)+1e-9);float w=(uM*vec4(q,1.)).w,r=max(mix(aR.x,aR.y,t)*1e-6,.45*w*uPx);
 q+=d*(t*2.-1.)*r*.5;vU=u;vV=normalize(cross(u,d));if(dot(vV,v)<0.)vV=-vV;vS=e;gl_Position=uM*vec4(q+u*r*e,1.);}`,          // never thinner than nine tenths of a dot
    `${FIELD}${LIGHT}in vec3 vU,vV;in float vS;uniform vec3 uC;out vec4 o;void main(){vec3 n=normalize(vU*vS+vV*sqrt(max(0.,1.-vS*vS)));o=vec4(show(lit(uC,n,1.,1.)),1.);}`);
  const make = data => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); for (const [n, s, t, o] of [['aA', 3, gl.SHORT, 0], ['aB', 3, gl.SHORT, 6], ['aR', 2, gl.UNSIGNED_SHORT, 12]]) { const l = gl.getAttribLocation(pr.p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, t, false, 18, o); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null); return { v, n: data.byteLength / 18 }; };
  const all = make(main), packs = [];
  return {
    draw: (sun, eye, quick, hpx, M, at) => {   // the thick net everywhere, and at rest the fine one of the sixteen blocks nearest to what is looked at
      common(pr, sun); gl.uniform3fv(pr.u.uEye, eye); gl.uniform3fv(pr.u.uC, BARK); gl.uniform1f(pr.u.uPx, 2 / (hpx * M.f)); const put = (m, n) => { gl.bindVertexArray(m.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }; put(all, quick ? Math.min(15000, all.n) : all.n); if (quick) return;
const far = b => Math.hypot(b[3] - at[0], b[4] - at[1]); for (const b of index.slice().sort((a, b) => far(a) - far(b)).slice(0, 16)) {        // a block: its file, where it starts there, its pieces, its middle
        const [file, from, n] = b; if (b.made) { put(b.made, n); continue; } const pack = packs[file]; if (pack && pack.byteLength) { b.made = make(new Uint8Array(pack, from, n * 18)); put(b.made, n); } else if (!pack) { packs[file] = {}; get(`near-${file}.bin`, 'arrayBuffer').then(d => { packs[file] = d; ask(); }, () => { packs[file] = null; }); }
      }
    },
  };
};
