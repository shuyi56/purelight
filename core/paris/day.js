// The day's light, cut from index.html as it stands: SKYLIGHT, facing, daylight(gl, sun) -> { light: { at, facing, sun, sky, bounce } }. Needs SHOW (glsl vec3 show(vec3)) defined before it.
// The sky as sunlight solved through round, clear air: what the air's gases, its ozone and its haze turn toward the eye.
// EXPERIMENTAL. Rayleigh, ozone and haze as in Hillaire 2020; haze set so that the whole air at sea level hides 1/22 km, as the page's own; ground light .06.
const SKYLIGHT=(()=>{const R0=6360,R1=6460,RAY=[5.802e-3,13.558e-3,33.1e-3],OZ=[.65e-3,1.881e-3,.085e-3],HZ=[.81,1,1.25].map(v=>v*0.06667),TOA=3.31,NH=24,NM=96,PI=Math.PI;
 const den=h=>[Math.exp(-h/8),Math.exp(-h/1.2),Math.max(0,1-Math.abs(h-25)/15)],ext=(d,c)=>RAY[c]*d[0]+HZ[c]*d[1]+OZ[c]*d[2];
 // how far a ray from height r in direction m (sine of its height) runs to the top of the air, or to the ground
 const top=(r,m)=>-r*m+Math.sqrt(Math.max(0,r*r*(m*m-1)+R1*R1)),low=(r,m)=>{const D=r*r*(m*m-1)+R0*R0;return m<0&&D>0?-r*m-Math.sqrt(D):-1};
 let TT,MS;const hOf=i=>100*(i/(NH-1))**2,mOf=j=>{const x=2*j/(NM-1)-1;return Math.sign(x)*x*x};
 const get=(A,h,m,o)=>{const x=Math.sqrt(Math.min(1,Math.max(0,h/100)))*(NH-1),y=(Math.sign(m)*Math.sqrt(Math.abs(m))+1)/2*(NM-1),i=Math.min(NH-2,x|0),j=Math.min(NM-2,y|0),f=x-i,g=y-j,p=(i*NM+j)*3;for(let c=0;c<3;c++)o[c]=(A[p+c]*(1-g)+A[p+3+c]*g)*(1-f)+(A[p+NM*3+c]*(1-g)+A[p+NM*3+3+c]*g)*f;return o};
 function start(){if(TT)return;TT=new Float32Array(NH*NM*3);MS=new Float32Array(NH*NM*3);
  for(let i=0;i<NH;i++)for(let j=0;j<NM;j++){const r=R0+Math.max(hOf(i),.001),m=mOf(j),p=(i*NM+j)*3;if(low(r,m)>0)continue;const l=top(r,m),s=[0,0,0];let was=0;for(let k=1;k<=40;k++){const x=l*(k/40)**2,q=(x+was)/2,d=den(Math.sqrt(r*r+q*q+2*r*m*q)-R0);for(let c=0;c<3;c++)s[c]+=ext(d,c)*(x-was);was=x}for(let c=0;c<3;c++)TT[p+c]=Math.exp(-s[c])}
  // light turned twice or more, taken as even all round (Hillaire 2020)
  const a=[0,0,0];for(let i=0;i<NH;i+=1)for(let j=0;j<NM;j+=3){const r=R0+Math.max(hOf(i),.01),ms=mOf(j),L2=[0,0,0],F=[0,0,0];for(let u=0;u<4;u++)for(let v=0;v<8;v++){const m=(u+.5)/2-1,az=(v+.5)/8*2*PI,st=Math.sqrt(1-m*m),nu=m*ms+st*Math.sqrt(1-ms*ms)*Math.cos(az),g=low(r,m),l=g>0?g:top(r,m),T=[1,1,1];for(let k=0;k<12;k++){const x=l*(k+.5)/12,dx=l/12,rr=Math.sqrt(r*r+x*x+2*r*m*x),d=den(rr-R0),mu=(r*ms+x*nu)/rr;get(TT,rr-R0,mu,a);for(let c=0;c<3;c++){const sc=RAY[c]*d[0]+.9*HZ[c]*d[1],e=ext(d,c),q=(1-Math.exp(-e*dx))/Math.max(e,1e-9)*T[c]*sc/32;L2[c]+=q*a[c]/(4*PI);F[c]+=q;T[c]*=Math.exp(-e*dx)}}if(g>0){get(TT,0,(r*ms+g*nu)/R0,a);for(let c=0;c<3;c++)L2[c]+=T[c]*a[c]*.06/PI*Math.max(0,(r*ms+g*nu)/R0)/32}}
   for(let q=0;q<3;q++)for(let c=0;c<3;c++)if(j+q<NM)MS[(i*NM+j+q)*3+c]=L2[c]/(1-F[c])}
}
 // seen from the sea's level with the sun e (sine) high: NV rows by the square root of the look's own sine, NA columns round from the sun. gas: ready to use; haze: still to be weighed by how haze turns light
 const NV=40,NA=24;function solve(e){start();const gas=new Float32Array(NV*NA*4),haze=new Float32Array(NV*NA*4),a=[0,0,0],b=[0,0,0],r=R0+.01,se=Math.sqrt(1-e*e);
  for(let j=0;j<NV;j++){const m=Math.max(1e-4,(j/(NV-1))**2),st=Math.sqrt(1-m*m),l=top(r,m);for(let i=0;i<NA;i++){const nu=m*e+st*se*Math.cos(PI*i/(NA-1)),pr=3/(16*PI)*(1+nu*nu),T=[1,1,1],p=(j*NA+i)*4;let was=0;for(let k=1;k<=28;k++){const x1=l*(k/28)**2,dx=x1-was,x=was+dx/2;was=x1;const rr=Math.sqrt(r*r+x*x+2*r*m*x),d=den(rr-R0),mu=(r*e+x*nu)/rr;get(TT,rr-R0,mu,a);get(MS,rr-R0,mu,b);for(let c=0;c<3;c++){const ex=ext(d,c),q=(1-Math.exp(-ex*dx))/Math.max(ex,1e-9)*T[c],R_=RAY[c]*d[0],M_=.9*HZ[c]*d[1];gas[p+c]+=q*(R_*(pr*a[c]+b[c])+M_*b[c])*TOA*PI;haze[p+c]+=q*M_*a[c]*TOA*PI;T[c]*=Math.exp(-ex*dx)}}}}
  return{gas,haze}}
 // sunlight on a wall that faces it, with the part of its disc that stands over the horizon; the air lifts a sun at the horizon by .57 degrees
 const beam=e=>{start();const h=Math.asin(e)*180/PI,up=h+1/Math.tan((h+7.31/(Math.max(h,-1.5)+4.4))*PI/180)/60,x=Math.min(1,Math.max(-1,up/.2665)),f=.5+(x*Math.sqrt(1-x*x)+Math.asin(x))/PI,o=get(TT,0,Math.sin(Math.max(up,.02)*PI/180),[0,0,0]);return h<-1.5?[0,0,0]:o.map(v=>v*TOA*f)};
 const phase=nu=>(1-.64)/(4*PI*(1.64-1.6*nu)**1.5);
 const at=(S,z,az)=>{const y=Math.sqrt(Math.max(z,0))*(NV-1),x=Math.abs(az)/PI*(NA-1),j=Math.min(NV-2,y|0),i=Math.min(NA-2,x|0),g=y-j,f=x-i,q=(A,c)=>{const p=(j*NA+i)*4+c;return(A[p]*(1-f)+A[p+4]*f)*(1-g)+(A[p+NA*4]*(1-f)+A[p+NA*4+4]*f)*g};return(nu)=>[0,1,2].map(c=>q(S.gas,c)+q(S.haze,c)*phase(nu))};
 return{NV,NA,solve,beam,at,phase}})();
// what the page asks for: sunlight, the sky as a picture, and the two colours of the plain law hor + (zen-hor)(1-exp(-3.2 z)) that nearest fits it away from the sun
SKYLIGHT.now=function(e){const k=Math.round(e*2000);if(k===this.k)return this.q;this.k=k;const S=this.solve(e),A=[[0,0],[0,0]],B=[[0,0,0],[0,0,0]],se=Math.sqrt(Math.max(0,1-e*e));
 for(let j=0;j<10;j++)for(let i=0;i<6;i++){const z=(j+.5)/10,az=Math.PI*(1/3+(i+.5)/9),h=Math.exp(-3.2*z),v=this.at(S,z,az)(z*e+Math.sqrt(1-z*z)*se*Math.cos(az)),w=[h,1-h];for(let a=0;a<2;a++){for(let b=0;b<2;b++)A[a][b]+=w[a]*w[b];for(let c=0;c<3;c++)B[a][c]+=w[a]*v[c]}}
 const D=A[0][0]*A[1][1]-A[0][1]**2,hor=[0,1,2].map(c=>Math.max(0,(B[0][c]*A[1][1]-B[1][c]*A[0][1])/D)),zen=[0,1,2].map(c=>Math.max(0,(B[1][c]*A[0][0]-B[0][c]*A[0][1])/D));
 const sum=[0,0,0];for(let j=0;j<8;j++)for(let i=0;i<16;i++){const z=Math.sqrt((j+.5)/8),az=(i+.5)*Math.PI/16,v=this.at(S,z,az)(z*e+Math.sqrt(1-z*z)*se*Math.cos(az));for(let c=0;c<3;c++)sum[c]+=v[c]/128}
 return this.q={...S,hor,zen,sum,sun:this.beam(e),k}};
if(typeof module!=='undefined')module.exports=SKYLIGHT;
// The day over the cathedral, all of it from one solved air (garden/build/air_light.js): the sun's beam, the light of the whole sky, what the ground throws back, and the sky one sees behind the church.
// In the page's units: a white wall that takes light E shows E, and a sky of evenly that brightness throws E on it. Direction: the bay's metres, z up.
// Light of the sky by the way a stone faces, against an even sky of the same light on the ground: 1 + R t2 + P s + Q s2 (t: how upright, s: how far toward the sun), a colour each. Walls toward a low sun get far more than walls away from it.
const facing = (sun, A) => {
  const len = Math.hypot(...sun), s = sun.map(v => v / len), e = s[2], se = Math.hypot(s[0], s[1]), rows = [], N = 16;
  const dirs = []; for (let i = 0; i < N; i++) for (let j = 0; j < 4 * N; j++) { const z = (i + .5) / N, r = Math.sqrt(1 - z * z), p = (j + .5) / (2 * N) * Math.PI, c = Math.cos(p); dirs.push([r * c, r * Math.sin(p), z, SKYLIGHT.at(A, z, Math.acos(c))(z * e + r * se * c)]); }      // x toward the sun
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 8; j++) { const nz = i / 4, t = Math.sqrt(1 - nz * nz), p = j * Math.PI / 8, n = [t * Math.cos(p), t * Math.sin(p), nz], E = [0, 0, 0]; for (const [x, y, z, L] of dirs) { const c = Math.max(0, n[0] * x + n[1] * y + n[2] * z) * 2 / dirs.length; for (let k = 0; k < 3; k++) E[k] += L[k] * c; } rows.push([[t * t, n[0], n[0] * n[0]], E.map((v, k) => v / (A.sum[k] * (1 + nz) / 2) - 1)]); }
  const M = [0, 1, 2].map(a => [0, 1, 2].map(b => rows.reduce((q, r) => q + r[0][a] * r[0][b], 0))), B = [0, 1, 2].map(a => [0, 1, 2].map(k => rows.reduce((q, r) => q + r[0][a] * r[1][k], 0)));
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) { const f = M[b][a] / M[a][a]; for (let k = 0; k < 3; k++) { M[b][k] -= f * M[a][k]; B[b][k] -= f * B[a][k]; } }
  const F = B.map((r, a) => r.map(v => v / M[a][a])); F.off = Math.max(...rows.map(([x, y]) => Math.max(...y.map((v, k) => Math.abs(F[0][k] * x[0] + F[1][k] * x[1] + F[2][k] * x[2] - v))))); return F;
};
