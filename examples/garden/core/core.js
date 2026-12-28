// WebGPU as the garden's core. The page (view.js) asks for the land, plants and water as light and distance for every dot, lays them into its own picture, and draws its sky, effects, eye and glass over them.
// Whatever the core does not cover yet, the page draws as before: takes() is false then.
import{loadScene}from'./scene.js';import{Eye}from'./eye.js';
const here=new URL('.',import.meta.url).href;
export const CORE=self.CORE={on:false,eye:null,why:'still arriving',got:null,busy:false,perDot:null,w:0,h:0,still:0,dots:0/* a fixed number of dots, for checks */,
 async open(name){try{const scene=await loadScene(here+name+'/',undefined,true);this.name=name;this.eye=await Eye.make(null,scene,here,name);this.why=''}catch(e){this.why=e.none?'this browser has no WebGPU':e.message;console.log('core: '+this.why)}},
 // may the core draw this state? s: what the page knows about now
 takes(s){if(!this.on)return this.no('switched off');if(!this.eye)return this.no(this.why);if(this.eye.errors.length){this.on=false;return this.no('the chip stopped: '+this.eye.errors[0])}for(const[k,v]of Object.entries(s.not))if(v)return this.no(k);this.why='';return true},
 no(w){if(!this.why){this.seen=0;this.kept=null}this.why=w;return false},
 // hands back the newest picture there is (fresh: not laid yet), or null, and asks for the next one from the eye as it is now. The page moves it to where the eye has got to since, so it can draw every turn and never waits
 turn(v,q){const g=this.got;this.got=null;if(!this.busy)this.ask(v,q);if(g){g.fresh=true;this.kept=g}return this.kept||null},
 // a sun half a degree on, or light a twelfth brighter or dimmer, is another light: what was remembered of the old one goes
 key(q){return[q.gain,Math.round(Math.min(q.rain*2,1)*4),...q.L.map(x=>x.toFixed(2)),...[...q.sun,...q.zen,...q.hor].map(x=>Math.round(Math.log(x+1e-3)*12)),...(q.year?[Math.min(q.year.bud,50),Math.max(q.year.turn,-1)].map(x=>Math.round(x/2)):[]),q.year?.green?Math.round(q.year.green.mean*16):0,q.year?.spring||0,q.year?.moss?Math.round(q.year.moss.day/20):0,...(q.snow||[]).slice(0,3).map(x=>Math.round(Math.tanh(x/.108)*12))].join()},
 // the same picture of the sky under another gain is another one for the chip
 told(d,gain){if(!d)return null;if(d!==this.d0||gain!==this.g0){this.d0=d;this.g0=gain;this.d1=d.slice()}return this.d1},
 // by night the chip counts in finer light: all of it is told brighter by a power of two, and the page takes that off again when it lays the picture
 lift(q){const level=q.sun[1]*q.L[2]+.16*q.hor[1]+.84*q.zen[1],gain=2**Math.max(0,Math.min(14,Math.ceil(Math.log2(.25/Math.max(level,1e-9))))),m=v=>v.map(x=>x*gain);return{...q,gain,sun:m(q.sun),zen:m(q.zen),hor:m(q.hor),glow:m(q.glow),ring:m(q.ring||[0,0,0]),dome:this.told(q.dome,gain)}},
 ask(v,q){const E=this.eye;q=this.lift(q);const k=[...v.eye,...v.f,v.t].map(x=>x.toFixed(4)).join(),lit=this.key(q);this.still=k===this.was&&lit===this.lit?this.still+1:0;this.was=k;
  E.sky(q);if(q.year)E.year(q.year);if(q.water)E.water(q.water);if(lit!==this.lit){if(this.lit)E.forget();this.lit=lit}
  const rest=this.still>4;/* a margin of a twelfth on every side while the eye moves, for the edge a turn brings in */if(!rest)v.t*=1.08;const W=v.w,H=v.h,most=W*H;let n=this.dots?Math.min(most,this.dots):this.perDot===null?14000:Math.min(most,Math.max(14000,(rest?90:30)*(q.heavy?.5:1)/this.perDot));const now=this.w*this.h;
  if(!now||Math.abs(this.w/this.h-W/H)>.05||n/now>1.35||n/now<.72){const r=Math.sqrt(n/most);this.w=Math.max(64,Math.round(W*r/8)*8);this.h=Math.max(40,Math.round(H*r/8)*8);E.size(this.w,this.h)}
  this.busy=true;const t0=performance.now(),/* moving water keeps .2 s, the time the eye itself gathers fine detail over (Legge 1978), and never fewer than 3 looks */live=Math.min(1,Math.max(.02,(t0-(this.asked||0))/200)),w=this.w,h=this.h;this.asked=t0;
  E.draw({eye:v.eye,yaw:Math.atan2(v.f[1],v.f[0]),pitch:Math.asin(Math.max(-1,Math.min(1,v.f[2]))),tan:v.t,rest,now:v.now,live,hand:true}).then(c=>{const ms=performance.now()-t0,p=ms/(w*h);this.perDot=this.perDot===null?p:p>this.perDot?this.perDot*.4+p*.6:this.perDot*.92+p*.08;/* a slow picture foretells the next: fewer dots at once, more again little by little */this.ms=ms;this.rays=(c[0]+c[1])/(w*h);this.looked=c[5]/(w*h);this.seen=(this.seen||0)+1;this.got={...v,gain:q.gain,beam:q.beam??1,cw:w,ch:h,light:c.light,ahead:c.ahead,open:c.open};this.busy=false},e=>{this.busy=false;E.errors.push(e.message)})},
 say(){return this.on?(this.why?'Before: '+this.why:`WebGPU core, ${this.w} by ${this.h} dots, ${this.ms?.toFixed(0)} ms, looked again at ${Math.round(this.looked*100)}%, ${this.rays?.toFixed(1)} rays a dot`):'Core switched off'}};
