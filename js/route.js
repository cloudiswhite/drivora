// Rute: sumbu jalan tertutup, ketinggian, medan, dan kueri permukaan untuk fisika. Tanpa three.js.
import { SURF, CONDS } from './physics.js';
export const rng=s=>()=>{ s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const hash=(x,y)=>{ let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0; n=Math.imul(n^n>>>13,1274126177); return ((n^n>>>16)>>>0)/4294967296; };
export const noise=(x,y)=>{ const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g); return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v; };
export const fbm=(x,y,o=4)=>{ let a=.5,s=0; for(let i=0;i<o;i++){ s+=a*noise(x,y); x=x*2.03+17; y=y*2.03+9; a*=.5; } return s; };
export const smooth=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const lerp=(a,b,t)=>a+(b-a)*t, TAU=Math.PI*2;
const table=t=>u=>{ for(let i=0;i<t.length-1;i++) if(u<=t[i+1][0]) return lerp(t[i][1],t[i+1][1],smooth(t[i][0],t[i+1][0],u)); return t[0][1]; };

export const ROUTES={
  kota:{ name:'Kota', info:'Empat lajur, lampu merah, polisi tidur, lalu lintas padat', limit:50, hw:7, sh:.0, lanes:[-1.75,-5.2], opp:[1.75,5.2], walk:4.4, start:30, traffic:20, theme:'city',
    pts:[[-300,-250,24],[110,-250,24],[110,-40,24],[390,-40,26],[390,290,30],[-60,290,24],[-60,90,24],[-300,90,24]], elev:()=>0, land:(x,z)=>-.6+fbm(x/260,z/260)*1.2 },
  tol:{ name:'Tol', info:'Tiga lajur per arah, median beton, batas 100 km/jam', limit:100, hw:14.6, sh:.6, lanes:[-2.9,-6.5,-10.1], opp:[2.9,6.5,10.1], median:1, rail:'all', start:60, traffic:26, theme:'highway',
    pts:[[-950,-480,330],[-100,-720,520],[820,-560,330],[960,260,330],[240,760,420],[-840,520,360]], elev:u=>6*Math.sin(TAU*u)+5*Math.sin(TAU*2*u+1), land:(x,z)=>-4+fbm(x/420,z/420)*20 },
  gunung:{ name:'Pegunungan', info:'Tikungan tajam, tanjakan 120 m, rem bisa panas', limit:40, hw:3.9, sh:.9, lanes:[-1.85], opp:[1.85], rail:'drop', start:40, traffic:8, theme:'mountain',
    pts:[[-420,330,45],[-120,372,90],[120,318,90],[420,345,36],[420,262,36],[120,250,90],[-120,205,90],[-320,232,34],[-320,152,34],[-60,140,90],[300,172,38],[300,84,38],[40,52,90],[-150,66,50],[-190,-60,45],[-30,-130,45],[130,-60,50],[330,-150,60],[270,-350,60],[20,-290,60],[-140,-390,60],[-380,-350,70],[-480,-170,55],[-400,10,60],[-540,130,55],[-560,290,60]],
    elev:table([[0,0],[.12,16],[.25,42],[.38,72],[.5,104],[.58,120],[.68,104],[.8,62],[.92,18],[1,0]]), land:(x,z)=>-18+fbm(x/230,z/230,5)*190*smooth(520,-250,z)+fbm(x/90+7,z/90)*18 },
  desa:{ name:'Pedesaan', info:'Jalan sempit di antara sawah, sebagian kerikil', limit:40, hw:3.1, sh:.9, lanes:[-1.5], opp:[1.5], start:30, traffic:8, theme:'rural',
    pts:[[-430,-300,60],[-60,-365,90],[150,-205,60],[430,-270,60],[490,50,80],[260,170,50],[310,390,60],[-60,430,90],[-170,215,60],[-460,270,60],[-385,0,120]], elev:u=>4*Math.sin(TAU*u)+2.5*Math.sin(TAU*3*u), land:(x,z)=>-3+fbm(x/300,z/300)*9, gravel:[[.3,.42],[.7,.8]] },
  hutan:{ name:'Jalur tanah', info:'Tanah, gundukan, dan lumpur di hutan. Pakai 4x4', limit:0, hw:2.7, sh:.8, lanes:[0], opp:[], start:20, traffic:0, theme:'forest',
    pts:[[-330,-210,35],[-150,-260,45],[-60,-120,35],[90,-150,35],[180,-290,45],[350,-200,45],[300,-20,40],[380,130,40],[220,240,40],[90,110,38],[-40,160,38],[-90,310,45],[-290,270,45],[-250,90,38],[-390,0,40]], elev:u=>9*Math.sin(TAU*u)+6*Math.sin(TAU*3*u+1)+3*Math.sin(TAU*7*u), land:(x,z)=>-9+fbm(x/170,z/170,5)*38, base:'dirt' },
  sirkuit:{ name:'Sirkuit', info:'Lintasan tertutup dengan catatan waktu putaran', limit:0, hw:6.2, sh:1.2, lanes:[-2.4], opp:[], start:260, traffic:0, theme:'track',
    pts:[[-520,-240,80],[340,-240,48],[430,-40,38],[190,40,34],[230,190,42],[460,250,60],[390,440,75],[-100,340,120],[-250,130,46],[-540,140,65]], elev:u=>4*Math.sin(TAU*u+2)+3*Math.sin(TAU*2*u), land:(x,z)=>-5+fbm(x/300,z/300)*14 },
};

function centerline(def,ds=2){ // poligon dengan busur di setiap sudut -> titik berjarak sama
  const P=def.pts,n=P.length,raw=[];
  const seg=(a,b)=>{ const l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.ceil(l)); for(let i=0;i<k;i++) raw.push([lerp(a[0],b[0],i/k),lerp(a[1],b[1],i/k)]); };
  const C=P.map((p,i)=>{ const a=P[(i+n-1)%n],b=P[(i+1)%n]; let u=[a[0]-p[0],a[1]-p[1]],v=[b[0]-p[0],b[1]-p[1]]; const lu=Math.hypot(...u),lv=Math.hypot(...v); u=[u[0]/lu,u[1]/lu]; v=[v[0]/lv,v[1]/lv];
    const th=Math.acos(Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1]))), t=Math.min(p[2]/Math.tan(th/2),lu*.498,lv*.498), r=t*Math.tan(th/2);
    const bi=[u[0]+v[0],u[1]+v[1]],bl=Math.hypot(...bi)||1,cd=r/Math.sin(th/2),c=[p[0]+bi[0]/bl*cd,p[1]+bi[1]/bl*cd];
    return {a:[p[0]+u[0]*t,p[1]+u[1]*t],b:[p[0]+v[0]*t,p[1]+v[1]*t],c,r}; });
  for(let i=0;i<n;i++){ const k=C[i],m=C[(i+1)%n]; let a0=Math.atan2(k.a[1]-k.c[1],k.a[0]-k.c[0]),a1=Math.atan2(k.b[1]-k.c[1],k.b[0]-k.c[0]),d=a1-a0; while(d>Math.PI)d-=TAU; while(d<-Math.PI)d+=TAU;
    const q=Math.max(2,Math.ceil(Math.abs(d)*k.r)); for(let j=0;j<q;j++) raw.push([k.c[0]+k.r*Math.cos(a0+d*j/q),k.c[1]+k.r*Math.sin(a0+d*j/q)]); seg(k.b,m.a); }
  let pts=raw; for(let it=0;it<3;it++){ const w=5; pts=pts.map((_,i)=>{ let x=0,y=0; for(let j=-w;j<=w;j++){ const p=pts[(i+j+pts.length)%pts.length]; x+=p[0]; y+=p[1]; } return [x/(2*w+1),y/(2*w+1)]; }); }
  const cum=[0]; for(let i=0;i<pts.length;i++){ const a=pts[i],b=pts[(i+1)%pts.length]; cum.push(cum[i]+Math.hypot(b[0]-a[0],b[1]-a[1])); }
  const len=cum[pts.length],N=Math.round(len/ds),out=[]; let j=0; for(let i=0;i<N;i++){ const s=i*len/N; while(cum[j+1]<s) j++; const t=(s-cum[j])/(cum[j+1]-cum[j]),a=pts[j],b=pts[(j+1)%pts.length]; out.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)]); }
  return {out,len,N,ds:len/N}; }

export class Route {
  constructor(id){
    const def=ROUTES[id]; Object.assign(this,def); this.id=id; const {out,len,N,ds}=centerline(def); Object.assign(this,{len,N,ds});
    const F=()=>new Float32Array(N); this.x=F();this.z=F();this.y=F();this.tx=F();this.tz=F();this.k=F();this.bank=F();this.gr=F();this.limL=F().fill(1e9);this.limR=F().fill(1e9);this.base=new Array(N).fill(def.base||'asphalt');
    out.forEach((p,i)=>{ this.x[i]=p[0]; this.z[i]=p[1]; this.y[i]=def.elev(i/N); });
    const M=i=>(i%N+N)%N; this.M=M;
    for(let i=0;i<N;i++){ const dx=this.x[M(i+1)]-this.x[M(i-1)],dz=this.z[M(i+1)]-this.z[M(i-1)],l=Math.hypot(dx,dz); this.tx[i]=dx/l; this.tz[i]=dz/l; this.gr[i]=(this.y[M(i+1)]-this.y[M(i-1)])/(2*ds); }
    for(let i=0;i<N;i++){ const a=M(i-2),b=M(i+2); this.k[i]=(this.tx[a]*this.tz[b]-this.tz[a]*this.tx[b])/(4*ds); } // + = belok kanan
    const mb=id==='kota'?0:id==='hutan'?.02:.055; for(let i=0;i<N;i++){ let s=0; for(let j=-10;j<=10;j++) s+=this.k[M(i+j)]; this.bank[i]=-Math.max(-mb,Math.min(mb,s/21*7)); } // miring ke dalam
    if(def.gravel) for(const [a,b] of def.gravel) for(let i=a*N|0;i<b*N;i++) this.base[i]='gravel';
    this.terrain(def); this.sites(def); this.holes=[]; this.hb=[]; this.obst=new Map(); this.set('dry','smooth'); }
  terrain(def){ const pad=230,mm=a=>[Math.min(...a)-pad,Math.max(...a)+pad],[x0,x1]=mm(this.x),[z0,z1]=mm(this.z),cs=Math.max(5,Math.max(x1-x0,z1-z0)/300),nx=Math.ceil((x1-x0)/cs)+1,nz=Math.ceil((z1-z0)/cs)+1;
    Object.assign(this,{x0,z0,cs,nx,nz}); const n=nx*nz,near=this.near=new Int32Array(n).fill(-1),nd=new Float32Array(n).fill(1e9),sw=new Float32Array(n),sy=new Float32Array(n),R=130;
    for(let i=0;i<this.N;i+=4){ const cx=this.x[i],cz=this.z[i]; for(let b=Math.max(0,Math.ceil((cz-R-z0)/cs));b<nz&&z0+b*cs<cz+R;b++) for(let a=Math.max(0,Math.ceil((cx-R-x0)/cs));a<nx&&x0+a*cs<cx+R;a++){ const d2=(x0+a*cs-cx)**2+(z0+b*cs-cz)**2; if(d2>R*R) continue; const q=b*nx+a; if(d2<nd[q]){ nd[q]=d2; near[q]=i; } const w=1/(d2+30)**1.5; sw[q]+=w; sy[q]+=w*this.y[i]; } }
    this.hgt=new Float32Array(n); this.dst=new Float32Array(n).fill(999); const o={}, f0=def.hw+def.sh+1.5+cs*1.4+(def.walk||0);
    for(let b=0;b<nz;b++) for(let a=0;a<nx;a++){ const q=b*nx+a,x=x0+a*cs,z=z0+b*cs,nat=def.land(x,z); let h=nat; if(near[q]>=0){ this.proj(x,z,near[q],o); const d=Math.abs(o.d)+Math.max(0,Math.abs(o.e)-1), w=Math.max(d,0); this.dst[q]=w; const ry=o.y+o.bank*Math.max(-f0,Math.min(f0,o.d))-.35, mid=lerp(sy[q]/sw[q]-.6+(fbm(x/28,z/28,3)-.45)*3,nat,smooth(35,R,w)); h=lerp(ry,mid,smooth(f0,f0+26,w)); } const eg=Math.min(a,b,nx-1-a,nz-1-b)*cs; this.hgt[q]=lerp(-7,h,smooth(0,95,eg)); } }
  proj(x,z,i,o){ // proyeksi ke sumbu jalan mulai dari sampel i
    const {N}=this; let best=1e18; for(let c=0;c<40;c++){ const d=(this.x[i]-x)**2+(this.z[i]-z)**2,a=(i+1)%N,b=(i+N-1)%N,da=(this.x[a]-x)**2+(this.z[a]-z)**2,db=(this.x[b]-x)**2+(this.z[b]-z)**2; best=d; if(da<d&&da<=db) i=a; else if(db<d) i=b; else break; }
    let e=(x-this.x[i])*this.tx[i]+(z-this.z[i])*this.tz[i]; if(e<0){ i=(i+N-1)%N; e=(x-this.x[i])*this.tx[i]+(z-this.z[i])*this.tz[i]; }
    const j=(i+1)%N,t=Math.max(0,Math.min(1,e/this.ds)); let tx=lerp(this.tx[i],this.tx[j],t),tz=lerp(this.tz[i],this.tz[j],t); const l=Math.hypot(tx,tz); tx/=l; tz/=l;
    const cx=lerp(this.x[i],this.x[j],t),cz=lerp(this.z[i],this.z[j],t); o.i=i;o.t=t;o.e=(x-cx)*tx+(z-cz)*tz;o.d=-(x-cx)*tz+(z-cz)*tx;o.tx=tx;o.tz=tz;o.s=(i+t)*this.ds;o.y=lerp(this.y[i],this.y[j],t);o.bank=lerp(this.bank[i],this.bank[j],t);o.gr=lerp(this.gr[i],this.gr[j],t); return o; }
  cell(x,z){ const a=Math.round((x-this.x0)/this.cs),b=Math.round((z-this.z0)/this.cs); return a<0||b<0||a>=this.nx||b>=this.nz?-1:b*this.nx+a; }
  locate(x,z,o={}){ const q=this.cell(x,z); if(q<0||this.near[q]<0) return null; return this.proj(x,z,this.near[q],o); }
  grid(x,z,o){ // tinggi medan persis seperti segitiga yang digambar
    const {cs,nx,nz,hgt}=this,u=Math.max(0,Math.min(nx-1.001,(x-this.x0)/cs)),v=Math.max(0,Math.min(nz-1.001,(z-this.z0)/cs)),a=u|0,b=v|0,f=u-a,g=v-b,q=b*nx+a,h00=hgt[q],h10=hgt[q+1],h01=hgt[q+nx],h11=hgt[q+nx+1]; let gx,gz,h;
    if(f+g<=1){ gx=h10-h00; gz=h01-h00; h=h00+gx*f+gz*g; } else { gx=h11-h01; gz=h11-h10; h=h11-gx*(1-f)-gz*(1-g); }
    if(o){ const l=Math.hypot(gx/cs,1,gz/cs); o.n=[-gx/cs/l,1/l,-gz/cs/l]; } return h; }
  at(s,d=0){ const u=((s/this.ds)%this.N+this.N)%this.N,i=u|0,j=(i+1)%this.N,t=u-i; let tx=lerp(this.tx[i],this.tx[j],t),tz=lerp(this.tz[i],this.tz[j],t); const l=Math.hypot(tx,tz); tx/=l; tz/=l; const bank=lerp(this.bank[i],this.bank[j],t);
    return {i,x:lerp(this.x[i],this.x[j],t)-tz*d,z:lerp(this.z[i],this.z[j],t)+tx*d,y:lerp(this.y[i],this.y[j],t)+bank*d,tx,tz,gr:lerp(this.gr[i],this.gr[j],t),bank,k:lerp(this.k[i],this.k[j],t),yaw:Math.atan2(-tx,-tz)}; }
  normal(tx,tz,gr,bank){ const nx=-gr*tx+bank*tz,nz=-gr*tz-bank*tx,l=Math.hypot(nx,1,nz); return [nx/l,1/l,nz/l]; }
  sites(def){ const {N,ds}=this,straight=(i,w)=>{ for(let j=-w;j<=w;j++) if(Math.abs(this.k[this.M(i+j)])>.004) return false; return true; }; this.lights=[]; this.bumps=[]; this.side=[];
    if(this.id==='kota'){ let last=-99; for(let i=40;i<N-30;i++) if(i-last>62&&straight(i,13)){ this.side.push(i); last=i; } this.side.forEach((i,n)=>{ if(n%2===1) this.lights.push({i,s:i*ds,off:n*7.3}); }); this.side.forEach((i,n)=>{ if(n%3===2){ const j=this.M(i+32); if(straight(j,4)) this.bumps.push(j*ds); } }); }
    if(this.id==='desa') for(const u of [.16,.55,.9]) this.bumps.push(u*this.len);
    for(let i=0;i<N;i++){ const R=def.hw+def.sh; if(def.walk) this.limL[i]=this.limR[i]=def.hw+def.walk; if(def.rail==='all') this.limL[i]=this.limR[i]=R;
      if(def.rail==='drop') for(const s of[-1,1]){ const X=this.x[i]-this.tz[i]*s*22,Z=this.z[i]+this.tx[i]*s*22; if(this.grid(X,Z)<this.y[i]-2.2) (s<0?this.limL:this.limR)[i]=R; } }
    if(def.rail==='drop') for(const a of[this.limL,this.limR]){ const c=a.slice(); for(let i=0;i<N;i++) for(let j=-4;j<=4;j++) if(c[this.M(i+j)]<99) a[i]=c[this.M(i+j)]; } }
  light(L,t){ const c=(t+(this.dt0||0)+L.off)%26; return c<13?'g':c<16?'y':'r'; }
  set(cond,rough){ // kondisi jalan dan kerusakan
    this.cond=cond; this.rough=rough; const map=CONDS[cond]; this.map=map; this.holes=[]; this.pud=[]; const r=rng(77),hw=this.hw,B=this.N>>3; this.hb=Array.from({length:B+1},()=>[]);
    const put=(list,h)=>{ list.push(h); const m=Math.ceil(h.a/(8*this.ds))+1; for(let j=-m;j<=m;j++){ const b=((h.s/this.ds/8|0)+j+B+1)%(B+1); if(!this.hb[b].includes(h)) this.hb[b].push(h); } };
    if(rough==='holes') for(let s=20;s<this.len-20;s+=5+r()*16) put(this.holes,{s,d:(r()*2-1)*(hw-.8),a:.35+r()*.35,b:.3+r()*.3,dep:.045+r()*.05});
    if(cond==='flood') for(let s=20;s<this.len-20;s+=9+r()*20) put(this.pud,{s,d:(r()*2-1)*(hw-.6),a:3+r()*6,b:.9+r()*1.3,wat:.004+r()*.005}); }
  rug(s,d){ const w=this.rough==='smooth'?.0:this.rough==='wavy'?1:.35, dirt=this.id==='hutan'?1.6:this.base[(s/this.ds|0)%this.N]!=='asphalt'?.8:0;
    let h=.0015*Math.sin(s*1.9+d); if(w) h+=w*(.022*Math.sin(s*.62+d*.5)+.014*Math.sin(s*1.37-d*.9)+.012*(noise(s*.7,d*.9)-.5)); if(dirt) h+=dirt*(.03*(noise(s*.28,d*.5)-.5)+.022*(noise(s*.8+40,d*1.1)-.5)); return h; }
  ground(x,z,o,i){ o.x=x; o.z=z; o.depth=0; const L=this.locate(x,z,this._l||(this._l={})), g=this.grid(x,z,o); o.h=g; o.surf=SURF[this.map.grass]; o.road=false; if(!L||Math.abs(L.e)>3) return;
    const d=L.d,ad=Math.abs(d),R=this.hw+this.sh+(this.walk||0),k=ad>R?R:ad; let h=L.y+L.bank*(d<0?-k:k); if(ad>R) h-=(ad-R)*.4; if(this.walk&&ad>this.hw) h+=.14; if(h<g) return; o.h=h;
    if(ad<=R){ o.n=this.normal(L.tx,L.tz,L.gr,L.bank); const on=ad<=this.hw; o.road=on; o.surf=on||this.walk?SURF[this.map[this.base[L.i]]]:SURF[this.map[this.id==='tol'||this.id==='sirkuit'?'asphalt':'gravel']]; if(on&&i>=0){ o.h+=this.rug(L.s,d);
      for(const b of this.bumps){ const e=Math.abs(L.s-b); if(e<.9) o.h+=.075*Math.cos(e/.9*Math.PI/2)**2; }
      for(const p of this.hb[L.i>>3]||[]){ const q=((L.s-p.s)/p.a)**2+((d-p.d)/p.b)**2; if(q<1){ if(p.dep) o.h-=p.dep*(1-q); else o.depth=p.wat*(1-q*q); } } } } }
  addObst(x,z,r){ const k=(x>>4)+','+(z>>4); (this.obst.get(k)||this.obst.set(k,[]).get(k)).push([x,z,r]); }
  collide(v){ const c=v.c,hl=c.L/2,hw=c.W/2,oz=(v.b-v.a)/2,up=v.Y[1]>0?1:-1,o={},C=this.locate(v.p[0],v.p[2],{}); if(!C) return;
    for(let i=0;i<4;i++){ const P=v.toWorld((i&1?1:-1)*hw,.55-c.hcg+.1,(i&2?1:-1)*hl+oz); const L=this.locate(P[0],P[2],o); if(!L) continue; const rx=-L.tz,rz=L.tx; let lim=this.limR[L.i],pen=L.d-lim,s=-1; if(L.d<0){ lim=this.limL[L.i]; pen=-L.d-lim; s=1; }
      if(lim<99&&pen>0&&pen<3){ v.hit(P,[rx*s,0,rz*s]); v.p[0]+=rx*s*pen*.4; v.p[2]+=rz*s*pen*.4; }
      if(this.median){ const sd=C.d<0?-1:1,q=.42-L.d*sd; if(q>0&&q<3){ v.hit(P,[rx*sd,0,rz*sd]); v.p[0]+=rx*sd*q*.4; v.p[2]+=rz*sd*q*.4; } } }
    this.collideObst(v); }
  collideObst(v){ const c=v.c,hl=c.L/2,hw=c.W/2,oz=(v.b-v.a)/2;
    const a=v.p[0]>>4,b=v.p[2]>>4; for(let i=-1;i<2;i++) for(let j=-1;j<2;j++) for(const t of this.obst.get((a+i)+','+(b+j))||[]){ if(this.lewat?.(t)) continue; const dx=t[0]-v.p[0],dz=t[1]-v.p[2],lx=dx*v.X[0]+dz*v.X[2],lz=dx*v.Z[0]+dz*v.Z[2]-oz,qx=Math.max(-hw,Math.min(hw,lx)),qz=Math.max(-hl,Math.min(hl,lz)),ex=qx-lx,ez=qz-lz,d=Math.hypot(ex,ez); if(d>=t[2]||d<1e-5) continue;
      const nx=(v.X[0]*ex+v.Z[0]*ez)/d,nz=(v.X[2]*ex+v.Z[2]*ez)/d,l=Math.hypot(nx,nz)||1,P=v.toWorld(qx,.6-c.hcg,qz+oz); v.lb=Math.min(1.2,Math.max(.3,t[2]*2)); v.hit(P,[nx/l,0,nz/l],undefined,undefined,.1,.3); v.p[0]+=nx*(t[2]-d); v.p[2]+=nz*(t[2]-d); } }
}
