// Rebuilds a thunderstorm heard from one spot. Same recipe, same storm.
// r = {seed, secs, rain:[mm/h at even times], strikes:[[flash time s, distance km, bearing deg]], sky:[slope of the skyline in %, all the way round]}
// Measured: a flash makes about 1 MW of sound; rain among trees is 52.2 dB at 1.9 mm/h, 72% of it at 560-1080 Hz.
// Inferred: pulses of 3 to 7 ms, rain sound rising with the rain rate, sound bending upward as the air cools with height.
// A strike may bring its own way: x right, y ahead, z up of both ends of each piece, and its pressure against the main channel's.
// Guessed: the shape of the storm, the cloud channel at 4 km, a 30 dB range for the listener's room.
function stormSound(r){
  const R=44100,H=22050,C=337,P2=Math.PI*2,n=Math.round(r.secs*R),nh=Math.round(r.secs*H)+1,L=new Float32Array(n),Q=new Float32Array(n);
  let s=(r.seed*2654435761)>>>0;const rnd=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const nor=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(P2*rnd());
  const N=65536,co=new Float64Array(N/2),si=new Float64Array(N/2),rev=new Uint32Array(N);for(let i=0;i<N/2;i++){co[i]=Math.cos(P2*i/N);si[i]=-Math.sin(P2*i/N)}for(let i=1;i<N;i++)rev[i]=rev[i>>1]>>1|(i&1?N/2:0);
  const fft=(a,b)=>{for(let i=0;i<N;i++){const j=rev[i];if(j>i){let t=a[i];a[i]=a[j];a[j]=t;t=b[i];b[i]=b[j];b[j]=t}}for(let m=2;m<=N;m*=2){const h=m/2,k=N/m;for(let i=0;i<N;i+=m)for(let j=0;j<h;j++){const c=co[j*k],d=si[j*k],p=i+j,q=p+h,x=a[q]*c-b[q]*d,y=a[q]*d+b[q]*c;a[q]=a[p]-x;b[q]=b[p]-y;a[p]+=x;b[p]+=y}}};
  const NW=[.0034,.005,.0072].map(q=>{const a=new Float64Array(N),b=new Float64Array(N);for(let i=0;i<=q*H;i++)a[i]=1-2*i/(q*H);fft(a,b);return[a,b]});
  const AF=[63,125,250,500,1e3,2e3,4e3,8e3],AL=[.1,.4,1,1.9,3.7,9.7,32.8,117],air=f=>{if(f<=63)return .1;let i=0;while(i<6&&f>AF[i+1])i++;return AL[i]+(AL[i+1]-AL[i])*Math.min(1,Math.log(f/AF[i])/Math.log(AF[i+1]/AF[i]))};
  // a crooked line: halve it again and again, each middle pushed aside
  const crook=(a,b)=>{let p=[a,b];const d=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2]);while(d(p[0],p[1])>10){const q=[p[0]];for(let i=1;i<p.length;i++){const l=.073*d(p[i],p[i-1])/* the measured crook: 17 degrees a turn on a photograph (Hill 1968) */;q.push([0,1,2].map(k=>(p[i][k]+p[i-1][k])/2+l*nor()),p[i])}p=q}return p};
  const T=[new Float32Array(nh),new Float32Array(nh)],heard=[];
  for(const[at,km,deg,way]of r.strikes){const D=km*1e3,an=deg*Math.PI/180,g=[D*Math.cos(an),D*Math.sin(an),0],top=[g[0]+500*nor(),g[1]+500*nor(),4000],w=P2*rnd(),far=[top[0]+4500*Math.cos(w),top[1]+4500*Math.sin(w),4000+400*nor()];
    let ch;if(way&&way.length){ch=[];for(let i=0;i<way.length;i+=7)ch.push([crook([way[i],way[i+1],way[i+2]],[way[i+3],way[i+4],way[i+5]]),way[i+6]])}else{const main=crook(g,top);ch=[[main,1],[crook(top,far),.45]];for(let k=0;k<4;k++){const p=main[Math.floor((.25+.65*rnd())*main.length)];ch.push([crook(p,[p[0]+500*nor(),p[1]+500*nor(),p[2]-200-500*rnd()]),.4])}}
    const clear=r.sky[Math.round(deg/10)%36]/100*D+D*D/174000,rings=new Map();let first=1e9;
    for(const[p,amp]of ch){let u=0;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),m=Math.max(1,Math.round(l*2)),kind=Math.floor(rnd()*3);for(let j=0;j<m;j++){const f=(j+rnd())/m,x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,z=Math.max(1,a[2]+(b[2]-a[2])*f),d=Math.hypot(x,y,z),t=d/C;first=Math.min(first,t);
      const id=Math.floor(d/400);let o=rings.get(id);if(!o)rings.set(id,o=[0,1,2,3,4,5].map(()=>[]));o[kind+(z<clear?3:0)].push(t,amp/d*l/m*2,x/d,.04/Math.max(.6,km)*Math.max(0,clear-z))}}}
    heard.push([at+first,at,km]);
    for(const[id,o]of rings){const t0=id*400/C-.15,A=new Float64Array(N),B=new Float64Array(N),rr=(id+.5)*.4;
      o.forEach((q,k)=>{if(!q.length)return;const a=new Float64Array(N),b=new Float64Array(N);let de=0;for(let i=0;i<q.length;i+=4){const v=q[i+1],e=q[i+2];de+=q[i+3];for(const[c,g_]of[[a,-1],[b,1]]){const x=(q[i]-t0-g_*e*.0003)*H,j=Math.floor(x),f=x-j,h=v*Math.sqrt(.5+.3*g_*e);c[j]+=h*(1-f);c[j+1]+=h*f}}
        de/=q.length/4;fft(a,b);const[c,d]=NW[k%3];for(let i=0;i<N;i++){const f=(i<=N/2?i:N-i)*H/N;let l=air(f)*rr;if(k>2)l+=Math.min(22,Math.max(0,10*Math.log10(Math.max(1,3+40*de*f/340))));const y=Math.pow(10,-l/20)*f**4/(f**4+81e4);A[i]+=y*(a[i]*c[i]-b[i]*d[i]);B[i]+=y*(a[i]*d[i]+b[i]*c[i])}});
      fft(B,A); // swapped in and out: the way back
      const i0=Math.round((at+t0)*H);for(let i=0;i<N;i++){const k=i>N-2000?i0+i-N:i0+i;if(k>=0&&k<nh){T[0][k]+=B[i]/N*3728;T[1][k]+=A[i]/N*3728}}}
  }
  const rate=t=>{const x=Math.min(.9999,t/r.secs)*(r.rain.length-1),i=Math.floor(x);return r.rain[i]+(r.rain[i+1]-r.rain[i])*(x-i)},mean=r.rain.reduce((a,b)=>a+b)/r.rain.length;
  // rain: a steady hiss from everywhere, and the drops that land close by
  [L,Q].forEach(o=>{const x=new Float32Array(n);for(let i=0;i<n;i++)x[i]=rnd()+rnd()+rnd()-1.5;for(const[f,g]of[[250,.1],[780,.72],[1650,.12],[3500,.05],[7400,.01]]){const w=P2*f/R,al=Math.sin(w)/2.83,b=al/(1+al),a1=-2*Math.cos(w)/(1+al),a2=(1-al)/(1+al);let x1=0,x2=0,y1=0,y2=0,q=0;const y=new Float32Array(n);for(let i=0;i<n;i++){const z=b*(x[i]-x2)-a1*y1-a2*y2;x2=x1;x1=x[i];y2=y1;y1=z;y[i]=z;q+=z*z}q=.8*Math.sqrt(g*n/q);for(let i=0;i<n;i++)o[i]+=y[i]*q}});
  if(mean>0){const dl=new Float32Array(n),dq=new Float32Array(n),m=Math.min(250000,Math.round(mean*400*r.secs));let e=0;for(let i=0;i<m;i++){const i0=Math.floor(rnd()*(n-700)),f=500*Math.pow(11,rnd()),a=Math.exp(.8*nor())/Math.max(.35,2.5*Math.sqrt(rnd()))*Math.pow(1e3/f,.6),p=rnd()-.5,l=a*Math.sqrt(.5-.8*p*.9),q=a*Math.sqrt(.5+.8*p*.9),c=2*Math.cos(P2*f/R)*Math.exp(-f*.5/R),d=-Math.exp(-f/R),k=Math.min(700,Math.round(5*R/f*2));let y1=0,y2=-Math.sin(P2*f/R)*Math.exp(f*.5/R);for(let j=0;j<k;j++){dl[i0+j]+=l*y1;dq[i0+j]+=q*y1;const y=c*y1+d*y2;y2=y1;y1=y}}
    for(let i=0;i<n;i++)e+=dl[i]*dl[i]+dq[i]*dq[i];e=.6/Math.sqrt(e/n/2);for(let i=0;i<n;i++){L[i]+=dl[i]*e;Q[i]+=dq[i]*e}}
  // the ear's exposure: rain and thunder follow one law, squeezed by the range that arrives so it fits the room it is played in
  const S=882,m=Math.ceil(n/S),real=new Float32Array(m),dB=x=>10*Math.log10(Math.max(x,1e-12)/4e-10),hp=1/(1+P2*200/R),A=new Float32Array(n),B=new Float32Array(n);
  for(let i=0;i<n;i++){const a=2e-5*Math.pow(10,52.2/20)*Math.sqrt(rate(i/R)/1.9/2),x=i/2,j=x|0,f=x-j;L[i]*=a;Q[i]*=a;A[i]=T[0][j]*(1-f)+(T[0][j+1]||0)*f;B[i]=T[1][j]*(1-f)+(T[1][j+1]||0)*f;real[i/S|0]+=((L[i]+A[i])**2+(Q[i]+B[i])**2)/S}
  const env=(a,b,fall)=>{const e=new Float32Array(m);let u=0,v=0,p=0,q=0,h=-99;for(let i=0;i<n;i++){u=hp*(u+a[i]-p);v=hp*(v+b[i]-q);p=a[i];q=b[i];e[i/S|0]+=(u*u+v*v)/S}const E=Array.from(e,x=>h=Math.max(dB(x),h-fall));for(let i=0;i<m-2;i++)E[i]=Math.max(E[i],E[i+1],E[i+2]);return E};
  const er=real.map((_,i)=>51.2+10*Math.log10(Math.max(.05,rate(i*S/R))/1.9)),et=env(A,B,.22),so=Array.from(er).map((x,i)=>Math.max(x,et[i])).sort((a,b)=>a-b),lo=so[m*.02|0],hi=so[Math.min(m-1,m*.995|0)],slope=Math.min(1,30/Math.max(1,hi-lo));
  const gain=(E,i)=>{const x=i/S-.5,j=Math.max(0,Math.min(m-2,Math.floor(x))),f=Math.max(0,Math.min(1,x-j)),l=E[j]+(E[j+1]-E[j])*f;return Math.pow(10,((slope-1)*(l-hi)-hi-14)/20)/2e-5*Math.SQRT2};
  for(let i=0;i<n;i++){const g=gain(er,i),h=gain(et,i),f=Math.min(1,i/R,(n-i)/R/2);L[i]=Math.tanh((L[i]*g+A[i]*h)*f);Q[i]=Math.tanh((Q[i]*g+B[i]*h)*f)}
  return{rate:R,left:L,right:Q,heard,range:hi-lo,slope,level:Array.from(real,dB),step:S/R};
}
