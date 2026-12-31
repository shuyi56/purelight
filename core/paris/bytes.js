// what the city will want, asked for at once; whoever asks later is given the answer already under way
{const plain=self.fetch,early=new Map();self.fetch=(u,...a)=>{const r=early.get(u);if(r){early.delete(u);return r}return plain(u,...a)};
 self.EARLY=(l,came)=>{for(const u of l)if(!early.has(u)){const r=plain(u).then(async a=>{if(!came||!a.ok||!a.body)return a;const d=a.body.getReader(),b=[];for(;;){const{done,value}=await d.read();if(done)break;b.push(value);came(value.length)}return new Response(new Blob(b),{status:200,headers:{'content-type':a.headers.get('content-type')||''}})});r.catch(()=>{});early.set(u,r)}}}
function inflate(d,size){const o=new Uint8Array(size);let p=2,b=0,n=0,q=0;// two bytes of zlib's own head
 const bits=k=>{while(n<k){b|=d[p++]<<n;n+=8}const v=b&(1<<k)-1;b>>>=k;n-=k;return v},
  tree=L=>{const c=new Uint16Array(16),at=new Uint16Array(16),v=new Uint16Array(L.length);for(const l of L)c[l]++;c[0]=0;for(let i=1;i<16;i++)at[i]=at[i-1]+c[i-1];L.forEach((l,i)=>{if(l)v[at[l]++]=i});return{c,v}},
  read=t=>{let code=0,first=0,i=0;for(let l=1;l<16;l++){code|=bits(1);const c=t.c[l];if(code-c<first)return t.v[i+code-first];i+=c;first=first+c<<1;code<<=1}throw Error('deflate')};
 let last=0;while(!last){last=bits(1);const kind=bits(2);
  if(!kind){b=n=0;const l=d[p]|d[p+1]<<8;p+=4;o.set(d.subarray(p,p+l),q);p+=l;q+=l;continue}
  let A,B;if(kind===1){A=tree(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));B=tree(Array(30).fill(5))}
  else{const a=bits(5)+257,e=bits(5)+1,c=bits(4)+4,l=Array(19).fill(0);for(let i=0;i<c;i++)l[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]]=bits(3);const t=tree(l),L=[];
   while(L.length<a+e){const y=read(t);if(y<16)L.push(y);else{const v=y===16?L[L.length-1]:0;for(let r=y===16?3+bits(2):y===17?3+bits(3):11+bits(7);r--;)L.push(v)}}A=tree(L.slice(0,a));B=tree(L.slice(a))}
  for(;;){let y=read(A);if(y<256){o[q++]=y;continue}if(y===256)break;y-=257;const e=y<8||y===28?0:(y>>2)-1,l=y===28?258:y<8?y+3:((4+(y&3))<<e)+3+bits(e),z=read(B),f=z<4?0:(z>>1)-1,D=z<4?z+1:((2+(z&1))<<f)+1+bits(f);for(let i=0;i<l;i++,q++)o[q]=o[q-D]}}
 return o}
// The bytes of a land's file, which comes as an image: NAME.png holds what NAME did
async function bytes(url){const r=await fetch(url+'.png').catch(()=>null);if(!r||!r.ok){const b=await fetch(url);if(!b.ok)throw Error('missing: '+url);return b.arrayBuffer()}
 const d=new Uint8Array(await r.arrayBuffer()),V=new DataView(d.buffer);let p=8,w=0,h=0,bpp=1,len=0;const parts=[];
 while(p<d.length){const n=V.getUint32(p),t=String.fromCharCode(...d.subarray(p+4,p+8)),at=p+8;if(t==='IHDR'){bpp=(d[at+8]>>3)*(d[at+9]===6?4:1);w=V.getUint32(at)*bpp;h=V.getUint32(at+4)}else if(t==='leNg')len=V.getUint32(at);else if(t==='IDAT')parts.push(d.subarray(at,at+n));p=at+n+4}
 if(!len)throw Error('not a land file: '+url);const z=new Blob(parts),a=typeof DecompressionStream==='function'?new Uint8Array(await new Response(z.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()):inflate(new Uint8Array(await z.arrayBuffer()),h*(w+1)),o=new Uint8Array(h*w);
 for(let y=0,i=0;y<h;y++){const k=a[i++],q=y*w;for(let x=0;x<w;x++){const l=x>=bpp?o[q+x-bpp]:0,u=y?o[q+x-w]:0;let v=0;if(k===1)v=l;else if(k===2)v=u;else if(k===3)v=l+u>>1;else if(k===4){const c=x>=bpp&&y?o[q+x-w-bpp]:0,A=Math.abs(u-c),B=Math.abs(l-c),C=Math.abs(l+u-2*c);v=A<=B&&A<=C?l:B<=C?u:c}o[q+x]=a[i++]+v}}
 return o.buffer.slice(0,len)}
{const plain=self.fetch;self.fetch=(u,...a)=>typeof u==='string'&&/\.bin$/.test(u)?bytes(u).then(b=>new Response(b)):plain(u,...a)}
