'use strict';
// The cathedral of the city at Paris (site.js), for the miniature France of the three-lands page. EXPERIMENTAL. Written by generator/church/france.py
// CATHEDRAL.outside  the finished church as it stands today (tools/solvers/masonry, PR 478, packed by pack.py). What stands inside it comes with `enter`, when the eye goes in
// CONTEXT its code shares the canvas's one WebGL with the model: see build/effects/cathedral.js, whose two-state wrapper stands below as it is
{
const cv = document.getElementById('c'), ask = () => self.FRANCE && self.FRANCE.ask();
self.FRAME = 1; let gl;          // land.js opens the canvas's context, with its own wishes, before anything here runs
const C = self.CATHEDRAL = {
// ---- two users of one context
ON:['BLEND','CULL_FACE','DEPTH_TEST','SCISSOR_TEST','STENCIL_TEST','POLYGON_OFFSET_FILL','SAMPLE_ALPHA_TO_COVERAGE','DITHER','RASTERIZER_DISCARD','SAMPLE_COVERAGE'],
T:[['TEXTURE_2D','TEXTURE_BINDING_2D'],['TEXTURE_3D','TEXTURE_BINDING_3D'],['TEXTURE_2D_ARRAY','TEXTURE_BINDING_2D_ARRAY'],['TEXTURE_CUBE_MAP','TEXTURE_BINDING_CUBE_MAP']],
units(){const g=gl,a=g.getParameter(g.ACTIVE_TEXTURE),o=[];for(let i=0;i<16;i++){g.activeTexture(g.TEXTURE0+i);o.push(this.T.map(([,b])=>g.getParameter(g[b])))}g.activeTexture(a);return[o,a]},
bind([o,a]){const g=gl;o.forEach((l,i)=>{g.activeTexture(g.TEXTURE0+i);l.forEach((t,k)=>g.bindTexture(g[this.T[k][0]],t))});g.activeTexture(a)},
take(slow){const g=gl,q=n=>g.getParameter(g[n]);return{on:this.ON.map(n=>g.isEnabled(g[n])),u:this.units(),p:q('CURRENT_PROGRAM'),v:q('VERTEX_ARRAY_BINDING'),a:q('ARRAY_BUFFER_BINDING'),r:q('READ_FRAMEBUFFER_BINDING'),d:q('DRAW_FRAMEBUFFER_BINDING'),b:q('RENDERBUFFER_BINDING'),...slow}},
// what a browser asks the chip for, and waits: the garden's is asked once a picture, the church's is written down as it is set (`notes`)
slow(){if(this.asks===self.FRAME)return this.was;const g=gl,q=n=>g.getParameter(g[n]);this.asks=self.FRAME;return this.was={vp:q('VIEWPORT'),sc:q('SCISSOR_BOX'),df:q('DEPTH_FUNC'),dm:q('DEPTH_WRITEMASK'),cm:q('COLOR_WRITEMASK'),bf:['BLEND_SRC_RGB','BLEND_DST_RGB','BLEND_SRC_ALPHA','BLEND_DST_ALPHA'].map(q),be:['BLEND_EQUATION_RGB','BLEND_EQUATION_ALPHA'].map(q),cc:q('COLOR_CLEAR_VALUE'),cd:q('DEPTH_CLEAR_VALUE'),cf:q('CULL_FACE_MODE'),ff:q('FRONT_FACE'),po:['POLYGON_OFFSET_FACTOR','POLYGON_OFFSET_UNITS'].map(q),ua:q('UNPACK_ALIGNMENT'),fy:q('UNPACK_FLIP_Y_WEBGL'),pm:q('UNPACK_PREMULTIPLY_ALPHA_WEBGL'),pa:q('PACK_ALIGNMENT')}},
notes:{viewport:(n,...a)=>n.vp=a,scissor:(n,...a)=>n.sc=a,depthFunc:(n,a)=>n.df=a,depthMask:(n,a)=>n.dm=a,colorMask:(n,...a)=>n.cm=a,blendFunc:(n,a,b)=>n.bf=[a,b,a,b],blendFuncSeparate:(n,...a)=>n.bf=a,blendEquation:(n,a)=>n.be=[a,a],blendEquationSeparate:(n,...a)=>n.be=a,clearColor:(n,...a)=>n.cc=a,clearDepth:(n,a)=>n.cd=a,cullFace:(n,a)=>n.cf=a,frontFace:(n,a)=>n.ff=a,polygonOffset:(n,...a)=>n.po=a,pixelStorei(n,k,v){const f=k===gl.UNPACK_ALIGNMENT?'ua':k===gl.UNPACK_FLIP_Y_WEBGL?'fy':k===gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL?'pm':k===gl.PACK_ALIGNMENT?'pa':'';if(f)n[f]=v}},
// as a context is when it is new
fresh(){const g=gl;return{on:this.ON.map(n=>n==='DITHER'),u:[Array.from({length:16},()=>[null,null,null,null]),g.TEXTURE0],p:null,v:null,a:null,r:null,d:null,b:null,vp:[0,0,g.drawingBufferWidth,g.drawingBufferHeight],sc:[0,0,1,1],df:g.LESS,dm:true,cm:[true,true,true,true],bf:[g.ONE,g.ZERO,g.ONE,g.ZERO],be:[g.FUNC_ADD,g.FUNC_ADD],cc:[0,0,0,0],cd:1,cf:g.BACK,ff:g.CCW,po:[0,0],ua:4,fy:false,pm:false,pa:4}},
give(s){const g=gl;this.ON.forEach((n,i)=>s.on[i]?g.enable(g[n]):g.disable(g[n]));this.bind(s.u);g.useProgram(s.p);g.bindVertexArray(s.v);g.bindBuffer(g.ARRAY_BUFFER,s.a);g.bindFramebuffer(g.READ_FRAMEBUFFER,s.r);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,s.d);g.bindRenderbuffer(g.RENDERBUFFER,s.b);g.viewport(...s.vp);g.scissor(...s.sc);g.depthFunc(s.df);g.depthMask(s.dm);g.colorMask(...s.cm);g.blendFuncSeparate(...s.bf);g.blendEquationSeparate(...s.be);g.clearColor(...s.cc);g.clearDepth(s.cd);g.cullFace(s.cf);g.frontFace(s.ff);g.polygonOffset(...s.po);g.pixelStorei(g.UNPACK_ALIGNMENT,s.ua);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,s.fy);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,s.pm);g.pixelStorei(g.PACK_ALIGNMENT,s.pa)},
// the church's code runs in pieces between its waits. Its first call of a piece brings its state, and the garden's comes back as soon as the piece ends, before anything else can run
into(){if(this.in)return;this.in=true;this.turns=(this.turns||0)+1;this.mine=this.take(this.slow());if(!this.its){this.its=this.fresh();const{vp,sc,df,dm,cm,bf,be,cc,cd,cf,ff,po,ua,fy,pm,pa}=this.its;this.note={vp,sc,df,dm,cm,bf,be,cc,cd,cf,ff,po,ua,fy,pm,pa}}this.give(this.its);queueMicrotask(()=>this.out())},
out(){if(!this.in)return;this.its=this.take(this.note);this.give(this.mine);this.mine=null;this.in=false},
glass_(){const T=this,g=gl,o={canvas:cv,get drawingBufferWidth(){return g.drawingBufferWidth},get drawingBufferHeight(){return T.high||g.drawingBufferHeight}};for(const k in g)if(!(k in o)){const v=g[k],w=this.notes[k];o[k]=typeof v!=='function'?v:w?(...a)=>{if(!T.in&&!T.lent)T.into();if(T.in)w(T.note,...a);return v.apply(g,a)}:(...a)=>{if(!T.in&&!T.lent)T.into();return v.apply(g,a)}}return o},
  script(f) { return new Promise((r, x) => { const s = document.createElement('script'); s.src = f; s.onload = r; s.onerror = () => x(Error('missing: ' + f)); document.head.append(s); }); },
  async outside(show) {
    gl = cv.getContext('webgl2'); const [pack] = await Promise.all([bytes('church/church.bin'), this.script('church/files.js'), this.script('church/bay.js')]); let inner = null; churchFiles('church/', pack, () => inner = inner || bytes('church/inside.bin').catch(e => { inner = null; throw e; }));
    const g = this.glass_(), church = await loadBay(g, 'church/', async () => { self.FRAME++; }, show), ONE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    for (const quick of [true, false]) await church.tools(quick);            // its programs are made before it is first drawn: made in the first picture they held the page four seconds
    for (const t of [500, 2500, 8000]) setTimeout(ask, t);
    const within = f => { self.FRAME++; this.into(); try { return f(); } finally { this.out(); self.FRAME++; } };
    // the gate in the choir's screen stands open, both leaves turned inwards on their outer edges (the test page's `turn_`), so that a walker does not go through shut oak
    const gate = () => { const OUT = .84, AT = 34.9, WIDE = 88 * Math.PI / 180; for (const g of church.parts()) if (/^choir oak (79|8[0-8]|gate .*)$/.test(g.name)) g.where.forEach((w, i) => { const [x, y, up] = w.length === 5 ? w.slice(2) : w.slice(3); if (Math.abs(x) >= OUT || Math.abs(y - AT) > .01) return; const s = Math.sign(x), b = -s * WIDE, d = x - s * OUT; g.move(i, [w[0], w[1], w.length === 5 ? 1 : w[2], s * OUT + d * Math.cos(b), AT + d * Math.sin(b), up, b * 180 / Math.PI]); }); };
    let going = null, whole = false; const seat = (view, place, eye) => { const k2 = place[0] ** 2 + place[1] ** 2 + place[2] ** 2, d = [0, 1, 2].map(i => eye[i] - place[12 + i]), E = [0, 4, 8].map(i => (place[i] * d[0] + place[i + 1] * d[1] + place[i + 2] * d[2]) / k2), W = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) W[j * 4 + i] += view[k * 4 + i] * place[j * 4 + k]; return [k2, E, W]; };
    return this.model = {
      get whole() { return whole; }, indoors: E => church.indoors(E),
      // 155 MB of glass on the card, 39 on a tablet or a telephone
      enter() { return going = going || (async () => { await church.enter(); gate(); await church.glaze(matchMedia('(pointer: coarse)').matches ? 1 : 0); whole = true; })().catch(e => { going = null; throw e; }); },
      settles(view, place, eye, light, quick) { const at = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), was = gl.getParameter(gl.VIEWPORT), [, E, W] = seat(view, place, eye); return within(() => { g.bindFramebuffer(g.FRAMEBUFFER, at); g.viewport(...was); return church.settles(E, { ...light, at: church.sun, facing: [[1, 1, 1], [1, 1, 1], [1, 1, 1]] }, W, quick); }); },
      church, json: {}, SHADE: church.SHADE, get depth() { return church.depth; }, get toSun() { return church.toSun; }, shade: (sun, quick) => within(() => church.shade(sun, quick)),
      // `place`: the church's metres to the model's units, one scale k and a turn
      draw(view, place, eye, light, quick) {
        const at = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), was = gl.getParameter(gl.VIEWPORT), [k2, E, W] = seat(view, place, eye);
        const q = [0, 1, 3].map(i => W[4 + i] * 26 + W[8 + i] * 45 + W[12 + i]), r = 95 * Math.sqrt(k2) * view.f; if (q[2] < -95 * Math.sqrt(k2) || Math.abs(q[0]) > q[2] + r || Math.abs(q[1]) > q[2] + r) return;
        within(() => { g.bindFramebuffer(g.FRAMEBUFFER, at); g.viewport(...was); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); g.colorMask(true, true, true, true); for (const n of ['SCISSOR_TEST', 'STENCIL_TEST', 'CULL_FACE']) g.disable(g[n]);
          const few = quick || r / q[2] * was[3] * .5 < 150; church.held = !few; church.steady = true; church.keen = was[3] > 1.24 * Math.min(devicePixelRatio || 1, 2) / 2 * cv.clientHeight; church.distant = few && !quick || r / q[2] * was[3] * .5 < 150; church.draw(W, ONE, E, light, few); });          // moving or at rest it is the same stones; from so far that it is under 150 points tall, its few large ones say as much
      } };
  }
};
}
