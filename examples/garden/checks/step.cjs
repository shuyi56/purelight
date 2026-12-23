// The page with a hand-cranked clock, for pictures and timings that repeat. const{p,close}=await require('./step.cjs').open({land:'forest',det:2}). It needs Playwright and its Chromium.
// In the page, step(ms) draws one frame, waits for the graphics chip and returns the milliseconds it took; grab() returns the picture.
// {det:1} cranks the page's own clock too. The air is worked out beside the page and lands whenever it is done, so {det:2} leaves it out, and two runs give the same bits (the workers the page waits for as it starts still run).
const{chromium}=require('playwright');const http=require('http'),fs=require('fs');
exports.open=async(o={})=>{const G=o.page||require('path').join(__dirname,'..'),vj=o.view;
const s=http.createServer((q,r)=>{const u=q.url.split('?')[0];const f=(u==='/view.js'&&vj)?vj:G+'/'+(u==='/'?'index.html':u.slice(1));if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{html:'text/html',js:'text/javascript',json:'application/json',jpg:'image/jpeg',png:'image/png',webp:'image/webp'}[f.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:o.vp||{width:720,height:500}});p.on('pageerror',e=>console.log('ERR',e.message.slice(0,600)));p.on('console',m=>/rror|INVALID/.test(m.text())&&console.log('LOG',m.text().slice(0,600)));
await p.addInitScript(d=>{if(d===2){const real=self.Worker;self.Worker=class{constructor(u,...o){if(String(u).startsWith('blob:')){const q=new XMLHttpRequest();q.open('GET',u,false);q.send();if(/^const (make|f)=/.test(q.responseText))return new real(u,...o)}}postMessage(){}terminate(){}addEventListener(){}}}self.DET=d;self.FIXED=1;self.T=1000;const RN=performance.now.bind(performance);let sd=1;Math.random=()=>{sd=sd*16807%2147483647;return sd/2147483647};if(self.DET)performance.now=()=>self.T;let q=[];self.requestAnimationFrame=f=>{q.push(f);return q.length};
 const px=new Uint8Array(4);self.RT=RN;self.step=(ms=0)=>{self.T+=ms;const l=q;q=[];const a=RN();for(const f of l)f(self.T);const g=document.querySelector('canvas').getContext('webgl2');g.readPixels(0,0,1,1,6408,5121,px);return RN()-a};
 self.grab=()=>document.querySelector('canvas').toDataURL('image/png')},o.det);
await p.goto('http://localhost:'+s.address().port+'/#'+(o.land||'isle'));
for(let i=0;i<200;i++){if(await p.evaluate(()=>{try{step(16)}catch(e){self.E=(e.stack||e)+""}return (self.FRAME||0)>1}))break;await p.waitForTimeout(200)}
{const E=await p.evaluate(()=>(self.FRAME||0)>1?"":(self.E||document.getElementById("msg").textContent));if(E){console.log("NOT STARTED",E.slice(0,500));process.exit(1)}}
await p.evaluate(()=>{LIVE.quality.px=1;LIVE.quality.lod=1});
return{p,close:async()=>{await b.close();s.close()}}};
