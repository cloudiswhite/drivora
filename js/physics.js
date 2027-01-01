// Dinamika kendaraan: benda tegar 6 derajat kebebasan, 4 suspensi, ban magic-formula
// dengan slip gabungan, putaran roda, mesin, kopling, transmisi, diferensial, ABS/TCS/ESC.
// Sumbu lokal: x kanan, y atas, z belakang (depan = -z).
import { curveAt } from './cars.js';
const G=9.81, RHO=1.2, H=1/720, RPM=30/Math.PI;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;

export class Vehicle {
  constructor(spec){
    this.c=spec; const c=spec, m=c.mass;
    this.p=[0,0,0]; this.q=[0,0,0,1]; this.v=[0,0,0]; this.w=[0,0,0]; // w: rangka lokal
    this.I=[m/12*(c.L*c.L+c.H*c.H)*.95, m/12*(c.L*c.L+c.W*c.W)*1.02, m/12*(c.W*c.W+c.H*c.H)*1.25];
    const a=c.wb*(1-c.front), b=c.wb*c.front;
    const Iw=.9*Math.pow(c.R/.3,3)*(c.tw/.2)*(m>4000?2.2:1);
    this.wheels=[0,1,2,3].map(i=>{ const f=i<2, mc=m*(f?c.front:1-c.front)/2, w=2*Math.PI*c.ride[f?0:1], k=mc*w*w;
      return { f, x:(i%2?1:-1)*c.track/2, z:f?-a:b, mc, k, cd:2*c.zeta*Math.sqrt(k*mc), xs:G/(w*w), Fz0:mc*G, I:Iw,
        om:0, ang:0, ux:0, uy:0, Fz:0, Fx:0, Fy:0, kap:0, alp:0, s:0, t:c.hcg, air:false, steer:0, abs:1, esc:0, temp:40, g:{h:0,n:[0,1,0],surf:null,depth:0}, slip:0, comp:0 }; });
    this.a=a; this.b=b; this.on=true; this.we=(c.ev?0:c.idle/RPM); this.boost=0; this.limiter=0;
    this.gear=1; this.target=1; this.shiftT=0; this.shiftHold=0; this.clutch=1; this.mode='auto'; this.sel='D';
    this.thr=0; this.brk=0; this.hb=0; this.steer=0; this.clutchIn=0; this.tcs=1; this.tcCut=1;
    this.assist={abs:true,tcs:true,esc:true}; this.lamp={abs:0,tcs:0,esc:0}; this.stalled=false;
    this.acc=[0,0,0]; this.fuel=0; this.dist=0; this.hits=[]; this.bentur=[]; this.rs=null; this.ban=null; this.kering=false; this.daya=1; this.acum=0; this.rate=0; this.Tout=0; this.starter=0; this.rot();
  }
  rot(){ const [x,y,z,w]=this.q; // kolom matriks: kanan, atas, belakang
    this.X=[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)]; this.Y=[2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)]; this.Z=[2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)]; }
  place(x,y,z,yaw,n=[0,1,0]){ // yaw: putaran terhadap sumbu Y; n: normal jalan
    const s=Math.sin(yaw/2),k=Math.cos(yaw/2); let q=[0,s,0,k];
    const ax=n[2], az=-n[0], l=Math.hypot(ax,az); if(l>1e-6){ const an=Math.acos(clamp(n[1],-1,1))/2, si=Math.sin(an)/l, r=[ax*si,0,az*si,Math.cos(an)];
      const [x1,y1,z1,w1]=r,[x2,y2,z2,w2]=q; q=[w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2]; }
    this.q=q; this.p=[x,y+this.c.hcg,z]; this.v=[0,0,0]; this.w=[0,0,0]; for(const w of this.wheels){w.om=w.ux=w.uy=0;w.t=this.c.hcg;} this.rot();
    if(this.mode==='auto'&&this.sel==='D') this.gear=this.target=1; else if(this.gear>1) this.gear=this.target=1; }
  get speed(){ return -(this.v[0]*this.Z[0]+this.v[1]*this.Z[1]+this.v[2]*this.Z[2]); }
  get rpm(){ return this.we*RPM; }
  ratio(g=this.gear){ const c=this.c; return g>0?c.gears[g-1]*c.final:g<0?-c.rev*c.final:0; }
  weight(i){ return (i<2?this.c.split:1-this.c.split)/2; }
  toWorld(x,y,z){ const {X,Y,Z,p}=this; return [p[0]+X[0]*x+Y[0]*y+Z[0]*z,p[1]+X[1]*x+Y[1]*y+Z[1]*z,p[2]+X[2]*x+Y[2]*y+Z[2]*z]; }
  velAt(rx,ry,rz){ const {X,Y,Z,w,v}=this; // kecepatan titik pada jarak r (dunia)
    const wx=X[0]*w[0]+Y[0]*w[1]+Z[0]*w[2], wy=X[1]*w[0]+Y[1]*w[1]+Z[1]*w[2], wz=X[2]*w[0]+Y[2]*w[1]+Z[2]*w[2];
    return [v[0]+wy*rz-wz*ry, v[1]+wz*rx-wx*rz, v[2]+wx*ry-wy*rx]; }
  // impuls di titik dunia P, searah normal n; ov = kecepatan lawan, om = massa lawan
  hit(P,n,ov=[0,0,0],om=Infinity,e=.15,mu=.35){
    const r=[P[0]-this.p[0],P[1]-this.p[1],P[2]-this.p[2]], v=this.velAt(...r), d=[v[0]-ov[0],v[1]-ov[1],v[2]-ov[2]];
    const vn=d[0]*n[0]+d[1]*n[1]+d[2]*n[2]; if(vn>=0){ this.lb=this.Eh=0; return 0; }
    const inv=(q)=>{ const c=[r[1]*q[2]-r[2]*q[1],r[2]*q[0]-r[0]*q[2],r[0]*q[1]-r[1]*q[0]], l=[this.X,this.Y,this.Z].map(A=>A[0]*c[0]+A[1]*c[1]+A[2]*c[2]);
      return 1/this.c.mass+1/om+l[0]*l[0]/this.I[0]+l[1]*l[1]/this.I[1]+l[2]*l[2]/this.I[2]; };
    const j=-(1+e)*vn/inv(n); let t=[d[0]-vn*n[0],d[1]-vn*n[1],d[2]-vn*n[2]]; const tl=Math.hypot(...t);
    let J=[n[0]*j,n[1]*j,n[2]*j]; if(tl>1e-4){ t=t.map(x=>x/tl); const jt=Math.min(mu*j,tl/inv(t)); J=J.map((x,i)=>x-t[i]*jt); }
    for(let i=0;i<3;i++) this.v[i]+=J[i]/this.c.mass;
    const c=[r[1]*J[2]-r[2]*J[1],r[2]*J[0]-r[0]*J[2],r[0]*J[1]-r[1]*J[0]]; [this.X,this.Y,this.Z].forEach((A,i)=>this.w[i]+=(A[0]*c[0]+A[1]*c[1]+A[2]*c[2])/this.I[i]);
    // energi yang habis untuk meremukkan logam; saat bertemu kendaraan lain dibagi dua
    const E=this.Eh=.5*j*-vn*(1-e)*(om===Infinity?1:.5); if(E>150&&-vn>.8) this.bentur.push({E,vn:-vn,w:this.lb||0,p:[r[0]*this.X[0]+r[1]*this.X[1]+r[2]*this.X[2],r[0]*this.Y[0]+r[1]*this.Y[1]+r[2]*this.Y[2]+this.c.hcg,r[0]*this.Z[0]+r[1]*this.Z[1]+r[2]*this.Z[2]-(this.b-this.a)/2],n:[this.X,this.Y,this.Z].map(A=>A[0]*n[0]+A[1]*n[1]+A[2]*n[2])}); this.lb=0;
    if(-vn>.35) this.hits.push(-vn); return j; }
  start(){ if(this.rs?.mati||this.kering) return; if(!this.on){ this.starter=.9; } }
  stop(){ this.on=false; this.stalled=false; }
  shift(d){ // +1 / -1 oleh pengemudi
    if(this.mode==='auto'){ const o=['R','N','D'], i=clamp(o.indexOf(this.sel)+d,0,2); if(o[i]!==this.sel){ if(Math.abs(this.speed)>2.5&&(o[i]==='R'||(o[i]==='D'&&this.speed<0))) return 'Berhenti dulu'; this.sel=o[i]; this.request(o[i]==='D'?1:o[i]==='R'?-1:0); } return; }
    const g=this.target+d, n=this.c.gears.length; if(g>n||g<-1) return;
    if(g<0&&this.speed>2) return 'Berhenti dulu'; if(g>0&&this.speed<-2) return 'Berhenti dulu';
    if(d<0&&g>0&&Math.abs(this.speed)/this.c.R*this.ratio(g)*RPM>this.c.red*1.05) return 'Putaran terlalu tinggi';
    if(this.mode==='clutch'&&!this.c.ev&&g!==0&&this.clutchIn<.6) return 'Injak kopling';
    this.request(g); }
  request(g){ if(g===this.target) return; this.target=g; this.shiftT=this.c.ev||this.mode==='clutch'?.02:this.c.shift; this.shiftHold=.9; }
  // langkah luar: env.ground(x,z,out,i) mengisi tinggi, normal, permukaan
  step(dt,env){ this.acum=Math.min(this.acum+dt,.1); const D=1/120; while(this.acum>=D){ this.acum-=D; this.outer(D,env); } }
  outer(D,env){
    const {wheels:W,c}=this; for(let i=0;i<4;i++){ const w=W[i], P=this.toWorld(w.x,-w.t,w.z); env.ground(P[0],P[2],w.g,i); }
    this.logic(D); const v0=[...this.v]; for(let i=0;i<6;i++) this.sub(H);
    const a=[(this.v[0]-v0[0])/D,(this.v[1]-v0[1])/D,(this.v[2]-v0[2])/D], k=.12, dot=A=>a[0]*A[0]+a[1]*A[1]+a[2]*A[2];
    this.acc[0]+=(dot(this.X)-this.acc[0])*k; this.acc[1]+=(dot(this.Y)-this.acc[1])*k; this.acc[2]+=(-dot(this.Z)-this.acc[2])*k;
    const hw=c.W/2*.95, hl=c.L/2, y0=-(c.hcg-c.R*.55), y1=c.H-c.hcg, off=(this.a-this.b)/2*-1; // sudut bodi menyentuh tanah
    if(this.Y[1]<.97||W.some(w=>w.comp>w.k*0+.09)) for(let i=0;i<8;i++){ const P=this.toWorld((i&1?1:-1)*hw,i&4?y1:y0,(i&2?1:-1)*hl*.96+off), g=this.tmp||(this.tmp={h:0,n:[0,1,0],surf:null}); env.ground(P[0],P[2],g,-1);
      if(P[1]<g.h){ this.hit([P[0],P[1],P[2]],g.n,undefined,undefined,.05,.5); this.p[1]+=(g.h-P[1])*.3; } }
    if(env.collide) env.collide(this); this.dist+=Math.abs(this.speed)*D; }
  logic(D){ // elektronik dan transmisi, 120 Hz
    const c=this.c, W=this.wheels, v=Math.abs(this.speed), rpm=this.rpm; this.shiftHold-=D;
    if(this.starter>0){ this.starter-=D; if(this.starter<=0){ this.on=true; this.stalled=false; if(!c.ev){ this.we=c.idle*1.45/RPM; this.hid=1.5; } } }
    if(this.shiftT>0){ this.shiftT-=D; if(this.shiftT<=0){ this.gear=this.target; this.clutch=0; } }
    else this.clutch=Math.min(1,this.clutch+D/(c.shift*.7+.03));
    if(this.mode==='auto'&&this.sel==='D'&&this.shiftT<=0&&this.shiftHold<=0&&this.gear>0&&c.gears.length>1){
      const r=v/c.R*this.ratio()*RPM, t=this.thr, up=lerp(c.idle+(c.red-c.idle)*(c.diesel?.34:.27),c.red*.965,Math.pow(t,1.3)), g=this.gear;
      const spin=Math.max(...W.map((w,i)=>this.weight(i)&&!w.air?w.kap:0))>.25;
      let dn=lerp(c.idle*1.3,c.red*.52,Math.pow(t,1.5)); if(this.brk>.1) dn=Math.max(dn,c.idle+(c.red-c.idle)*.24);
      if(g<c.gears.length&&(r>up||(rpm>c.red*.985&&r>c.red*.85))&&!spin) this.request(g+1);
      else if(g>1&&r<dn&&r*c.gears[g-2]/c.gears[g-1]<up*.94) this.request(g-1); }
    // kontrol traksi
    let mx=0; W.forEach((w,i)=>{ if(this.weight(i)&&!w.air&&w.g.surf) mx=Math.max(mx,Math.sign(this.gear||1)*w.kap/(w.g.surf.kpk*1.25)); });
    const tg=this.assist.tcs&&this.gear&&this.thr>.05?clamp(1-(mx-.75)*1.6,.03,1):1; this.tcCut+=(tg-this.tcCut)*(tg<this.tcCut?.3:.06); if(this.tcCut<.8&&tg<.95) this.lamp.tcs=.25;
    // kontrol stabilitas
    for(const w of W) w.esc=0;
    if(this.assist.esc&&this.speed>6&&!this.hb){ const L=c.wb, d=(W[0].steer+W[1].steer)/2, mu=W[0].g.surf?W[0].g.surf.mu*c.mu:1; let ref=-v*d/(L+.0028*v*v); const lim=.95*mu*G/v; ref=clamp(ref,-lim,lim);
      const e=this.w[1]-ref, over=Math.abs(this.w[1])>Math.abs(ref)&&e*this.w[1]>0;
      if(Math.abs(e)>.10+.4/v){ const k=clamp((Math.abs(e)-.1)*2.2,0,.8); this.lamp.esc=.3;
        if(over){ W[this.w[1]>0?1:0].esc=k; this.tcCut=Math.min(this.tcCut,.35); } else { W[ref>0?2:3].esc=k*.5; this.tcCut=Math.min(this.tcCut,.7); } } }
    for(const k in this.lamp) this.lamp[k]=Math.max(0,this.lamp[k]-D);
    // rem anti-kunci
    for(const w of W){ const lim=w.g.surf?w.g.surf.kpk*1.15:.12, k=-w.kap*Math.sign(this.speed||1);
      if(this.assist.abs&&v>1.8&&k>lim&&this.brk>.05){ w.abs=Math.max(.08,w.abs-D*14); this.lamp.abs=.25; } else w.abs=Math.min(1,w.abs+D*5); }
    this.rate=this.on&&!c.ev?Math.max(c.disp*.16*rpm/800*.5,(this.Tout>0?this.Tout:0)*this.we*(c.diesel?.000000061:.000000078)*3600+c.disp*.25*rpm/c.idle*.8*(this.thr<.02&&rpm>c.idle*1.6?0:1)):c.ev?Math.max(-60,this.Tout*this.we/1000*1.1):0; // L/jam atau kW
    this.fuel+=this.rate*D/3600; }
  sub(h){
    const c=this.c, W=this.wheels, {X,Y,Z,p,v}=this, m=c.mass; let F=[0,-m*G,0], T=[0,0,0];
    const add=(f,r)=>{ F[0]+=f[0];F[1]+=f[1];F[2]+=f[2]; T[0]+=r[1]*f[2]-r[2]*f[1];T[1]+=r[2]*f[0]-r[0]*f[2];T[2]+=r[0]*f[1]-r[1]*f[0]; };
    // suspensi
    const L=c.wb, d0=this.steer*c.steerMax, tn=Math.tan(d0);
    for(let i=0;i<4;i++){ const w=W[i]; w.steer=(w.f?Math.atan(tn/(1-tn*w.x/L*.6)):0)+(this.rs?this.rs.toe[i]:0);
      const hx=p[0]+X[0]*w.x+Z[0]*w.z, hy=p[1]+X[1]*w.x+Z[1]*w.z, hz=p[2]+X[2]*w.x+Z[2]*w.z, n=w.g.n;
      const den=Y[0]*n[0]+Y[1]*n[1]+Y[2]*n[2],bn=this.ban&&this.ban[i]; w.hx=hx; w.hz=hz; w.hy=hy;
      if(w.gx===undefined||w.g.x!==w.gx){ w.gx=w.g.x; }
      const dist=(hx-w.g.x)*n[0]+(hy-w.g.h)*n[1]+(hz-w.g.z)*n[2]+(bn?bn.s:0); let t=den>.25?dist/den:9; w.comp=c.hcg-t; const mxd=Math.min(.14,w.xs*1.1); w.air=t>c.hcg+mxd; w.t=w.air?c.hcg+mxd:t; }
    for(let i=0;i<4;i++){ const w=W[i], o=W[i^1]; if(w.air){ w.Fz=0; w.Fx=w.Fy=0; w.kap=w.alp=w.s=0; w.ux=w.uy=0; continue; }
      const n=w.g.n, r=[X[0]*w.x-Y[0]*w.t+Z[0]*w.z, X[1]*w.x-Y[1]*w.t+Z[1]*w.z, X[2]*w.x-Y[2]*w.t+Z[2]*w.z], vc=this.velAt(...r), vn=vc[0]*n[0]+vc[1]*n[1]+vc[2]*n[2];
      let f=w.k*Math.max(0,w.xs+w.comp)-w.cd*vn*(vn<0?.8:1.5); const bs=c.mass>4000?.10:.085; if(w.comp>bs) f+=w.k*7*(w.comp-bs)-w.cd*2*Math.min(vn,0);
      f+=c.arb[w.f?0:1]*(w.comp-(o.air?-.08:o.comp)); w.Fz=f=clamp(f,0,w.Fz0*7);
      // ban
      const sd=Math.sin(w.steer), cd=Math.cos(w.steer); let a=[X[0]*sd-Z[0]*cd,X[1]*sd-Z[1]*cd,X[2]*sd-Z[2]*cd]; const an=a[0]*n[0]+a[1]*n[1]+a[2]*n[2]; a=[a[0]-n[0]*an,a[1]-n[1]*an,a[2]-n[2]*an]; const al=1/Math.hypot(...a); a=[a[0]*al,a[1]*al,a[2]*al];
      const b=[a[1]*n[2]-a[2]*n[1],a[2]*n[0]-a[0]*n[2],a[0]*n[1]-a[1]*n[0]]; // kanan
      const Vx=vc[0]*a[0]+vc[1]*a[1]+vc[2]*a[2], Vy=vc[0]*b[0]+vc[1]*b[1]+vc[2]*b[2], bn=this.ban&&this.ban[i], apk=bn?w.g.surf.apk*bn.a:w.g.surf.apk, S=w.g.surf, av=Math.abs(Vx), sx=.2, sy=.5, Vs=w.om*c.R-Vx;
      w.ux=(w.ux+h*Vs)/(1+h*av/sx); w.uy=(w.uy-h*Vy)/(1+h*av/sy);
      const kl=Math.max(S.kpk*1.4,Math.abs(Vs)/Math.max(av,.3)), all=Math.max(apk*1.4,Math.abs(Vy)/Math.max(av,.3)); w.ux=clamp(w.ux,-kl*sx,kl*sx); w.uy=clamp(w.uy,-all*sy,all*sy);
      const lo=Math.max(0,1-av/4); w.kap=w.ux/sx; w.alp=w.uy/sy; const kx=(w.ux+lo*.02*Vs)/sx/S.kpk, ky=(w.uy-lo*.05*Vy)/sy/apk, s=Math.hypot(kx,ky)+1e-6;
      let mu=S.mu*c.mu*(S.loose?c.loose:S.wet?c.wet:1)*(1-.12*(f/w.Fz0-1)); if(this.rs) mu*=this.rs.cengkeram[i]; if(bn) mu*=bn.k; if(mu<.05)mu=.05;
      if(w.g.depth>0){ const Vp=(23-w.g.depth*900)*(c.mass>4000?1.25:1)*Math.sqrt(.2/c.tw); mu*=1-.88*clamp((av-Vp*.75)/(Vp*.45),0,1); } // selip air
      const F0=mu*f*Math.sin(S.C*Math.atan(S.B*s)); w.s=s; w.mu=mu; w.vs=Math.hypot(Vs,Vy); w.Fx=F0*kx/s; w.Fy=F0*ky/s; w.vx=Vx;
      const dr=w.g.depth>0?-Math.sign(Vx)*Math.min(av*av*w.g.depth*220*c.tw,w.Fz*.3):0, fx=w.Fx+dr;
      add([n[0]*f+a[0]*fx+b[0]*w.Fy,n[1]*f+a[1]*fx+b[1]*w.Fy,n[2]*f+a[2]*fx+b[2]*w.Fy],r); }
    // mesin
    if(this.hid>0) this.hid-=h; const kuat=(this.rs?this.rs.tenaga*this.rs.panasK:1)*this.daya; let rpm=this.we*RPM, Te=0, thr=this.thr*this.tcCut; const rt=this.ratio(), Ie=c.Ie;
    if(c.ev){ const reg=this.on&&this.gear?Math.min(1,Math.max(0,Math.abs(rpm)-250)/900)*c.mass*G*.13*c.R/Math.abs(rt||9):0; const pk=curveAt(c.curve,Math.abs(rpm)); this.boost=lerp(this.boost,thr,Math.min(1,h*14));
      Te=this.on?(Math.abs(rpm)>c.red?0:this.boost*pk*kuat)-Math.sign(rpm)*Math.max(0,1-this.thr*6)*Math.min(reg,pk):0; if(!this.gear) Te=-this.we*.05; }
    else { const Tf=c.disp*(7+rpm*(c.diesel?.0065:.0034)); let Tw=curveAt(c.curve,Math.max(rpm,100));
      if(c.turbo){ const tg=thr*clamp((rpm-c.idle*.9)/(c.idle*1.0),0,1); this.boost+=(tg-this.boost)*Math.min(1,h/(tg>this.boost?c.turbo*.6:.25)); Tw*=.55+.45*this.boost; } Tw*=kuat;
      if(rpm>c.red) this.limiter=.05; this.limiter-=h; let t=thr; if(this.shiftT>0) t=this.target<this.gear&&this.target>0&&Math.abs(this.speed)>3?(rpm<Math.abs(this.speed)/c.R*this.ratio(this.target)*RPM?.7:0):0;
      if(this.limiter>0) t=0; const idle=clamp(Tf/(Tw+Tf)+(c.idle*(this.hid>0?1.25:1)-rpm)*.0035,0,this.mode==='clutch'?.35:this.hid>0?1:.6); if(rpm<c.idle*1.5&&this.shiftT<=0) t=Math.max(t,idle);
      Te=this.on?t*(Tw+Tf)-Tf:-Tf; if(this.on&&rpm<c.idle*.42){ this.on=false; this.stalled=true; } }
    this.Tout=Te;
    // roda bebas dulu, lalu kopling sebagai kendala implisit
    for(const w of W) w.om-=h*w.Fx*c.R/w.I;
    this.we+=h*Te/Ie; if(!c.ev&&this.we<0) this.we=0; if(c.ev&&!this.on) this.we*=1;
    if(rt&&(c.ev||this.shiftT<=0)){ let wg=0, inv=0; for(let i=0;i<4;i++){ const k=this.weight(i); wg+=k*W[i].om; inv+=k*k/W[i].I; } wg*=rt; inv*=rt*rt;
      const mx=Math.max(...c.curve.map(q=>q[1])); let cap;
      if(c.ev) cap=1e6; else if(this.mode==='clutch'){ const e=1-this.clutchIn; cap=mx*2.2*Math.pow(clamp((e-.15)/.7,0,1),1.8); }
      else { const lk=clamp((Math.abs(wg)*Math.sign(wg*1)*RPM-c.idle*1.0)/(c.idle*.35),0,1), la=c.idle*(c.diesel?1.9:c.red>8000?3.6:2.3), sl=clamp((rpm-c.idle*1.02)/(la-c.idle),0,1), creep=this.mode==='auto'&&this.on?mx*.10*(1-this.brk*.8):0;
        cap=lk>=1?mx*2.4:Math.max(creep,mx*1.25*sl*sl*Math.min(1,this.thr*8),mx*2.4*lk*lk); cap*=this.clutch; if(!this.on) cap=this.mode==='auto'?0:mx; }
      const Tc=clamp((this.we-wg)/(h*(1/Ie+inv)),-cap,cap); this.Tc=Tc; this.we-=h*Tc/Ie; const ef=Tc>0?.93:1; for(let i=0;i<4;i++) W[i].om+=h*Tc*rt*this.weight(i)/W[i].I*ef; }
    // diferensial selip terbatas dan kopling tengah
    const Tin=Math.abs((this.Tc||0)*rt), lock=(A,B,cap)=>{ const t=clamp((A.om-B.om)/(h*(1/A.I+1/B.I)),-cap,cap); A.om-=h*t/A.I; B.om+=h*t/B.I; };
    if(c.lsd){ if(c.split>0) lock(W[0],W[1],Tin*c.lsd*.2); if(c.split<1) lock(W[2],W[3],60+Tin*c.lsd); }
    if(c.ctr){ lock(W[0],W[2],c.ctr/2); lock(W[1],W[3],c.ctr/2); }
    // rem
    const tb=c.brake*m*G*c.R;
    for(let i=0;i<4;i++){ const w=W[i],fade=1-clamp((w.temp-420)/500,0,.6); let b=tb*(w.f?c.bias:1-c.bias)/2*Math.min(1,Math.max(this.brk*w.abs,w.esc))*fade; if(!w.f) b+=this.hb*Math.max(m*G*.36*c.R,0);
      if(this.rs) b+=this.rs.seret[i]*w.Fz*.5*c.R; const heat=b*Math.abs(w.om)*h; w.temp+=heat/(w.f?m*3.3:m*2.4)-(w.temp-30)*h*(.004+Math.abs(w.vx||0)*.00085);
      const rr=w.air?.5:(S=>w.Fz*c.R*(S.rr*(S.loose?1/c.loose:1)+(m>4000?.004:0)))(w.g.surf)*(this.ban?this.ban[i].r:1), dw=h*(b+rr)/w.I; w.om=Math.abs(w.om)<=dw?0:w.om-Math.sign(w.om)*dw; w.ang+=w.om*h; }
    // udara
    const wa=this.angin,va=wa?[v[0]-wa[0],v[1],v[2]-wa[2]]:v, sp=Math.hypot(...v), q=.5*RHO*sp, qa=.5*RHO*Math.hypot(...va); F[0]-=qa*c.cda*va[0];F[1]-=q*c.cda*v[1];F[2]-=qa*c.cda*va[2];
    if(wa){ const s=-(wa[0]*X[0]+wa[2]*X[2]),k=-.5*RHO*Math.max(8,Math.hypot(...va))*s*c.L*c.H*.62,z=-c.L*.05; add([X[0]*k,X[1]*k,X[2]*k],[Z[0]*z+Y[0]*.15,Z[1]*z+Y[1]*.15,Z[2]*z+Y[2]*.15]); } // dorongan angin samping
    for(let i=0;i<2;i++){ const l=q*sp*c.cl[i], z=i?this.b:-this.a; add([Y[0]*l,Y[1]*l,Y[2]*l],[Z[0]*z,Z[1]*z,Z[2]*z]); }
    // integrasi
    const w=this.w,I=this.I, t=[X,Y,Z].map(A=>A[0]*T[0]+A[1]*T[1]+A[2]*T[2]);
    for(let i=0;i<3;i++) v[i]+=F[i]/m*h;
    const w0=w[0]+h*(t[0]+(I[1]-I[2])*w[1]*w[2])/I[0], w1=w[1]+h*(t[1]+(I[2]-I[0])*w[2]*w[0])/I[1], w2=w[2]+h*(t[2]+(I[0]-I[1])*w[0]*w[1])/I[2]; w[0]=w0;w[1]=w1;w[2]=w2;
    for(let i=0;i<3;i++) p[i]+=v[i]*h;
    const Q=this.q,[x,y,z,s]=Q,k=h/2; Q[0]+=k*(s*w0+y*w2-z*w1); Q[1]+=k*(s*w1+z*w0-x*w2); Q[2]+=k*(s*w2+x*w1-y*w0); Q[3]+=k*(-x*w0-y*w1-z*w2); const l=1/Math.hypot(...Q); for(let i=0;i<4;i++) Q[i]*=l; this.rot(); }
}

// Tabel permukaan: mu koefisien gesek puncak, C bentuk kurva, kpk/apk slip puncak, rr hambatan gulir
const S=(name,mu,C,kpk,apk,rr,o={})=>({name,mu,C,B:Math.tan(Math.PI/2/C),kpk,apk,rr,...o});
export const SURF={
  asphalt:S('Aspal kering',1,1.42,.11,.14,.012), asphaltWet:S('Aspal basah',.72,1.5,.10,.13,.014,{wet:1}), asphaltFlood:S('Aspal tergenang',.62,1.52,.10,.13,.017,{wet:1}),
  pave:S('Tepi jalan',.85,1.35,.12,.15,.02),
  gravel:S('Kerikil',.60,1.12,.26,.26,.028,{loose:1}), gravelWet:S('Kerikil basah',.54,1.12,.26,.26,.034,{loose:1}),
  dirt:S('Tanah kering',.68,1.18,.20,.22,.024,{loose:1}), mud:S('Lumpur',.36,1.08,.36,.32,.075,{loose:1}), mudFilm:S('Aspal berlumpur',.46,1.2,.2,.2,.035,{loose:1}),
  grass:S('Rumput',.55,1.2,.2,.2,.05,{loose:1}), grassWet:S('Rumput basah',.36,1.2,.2,.2,.065,{loose:1}),
  snow:S('Salju',.31,1.1,.24,.24,.032,{loose:1}), snowDeep:S('Salju tebal',.28,1.08,.32,.3,.09,{loose:1}), ice:S('Es',.13,1.3,.08,.10,.011) };
// kondisi jalan yang dipilih -> permukaan sebenarnya, menurut bahan dasar jalan
export const CONDS={
  dry:{name:'Kering',asphalt:'asphalt',gravel:'gravel',dirt:'dirt',grass:'grass'},
  wet:{name:'Basah',asphalt:'asphaltWet',gravel:'gravelWet',dirt:'mud',grass:'grassWet'},
  flood:{name:'Tergenang',asphalt:'asphaltFlood',gravel:'gravelWet',dirt:'mud',grass:'grassWet'},
  mud:{name:'Berlumpur',asphalt:'mudFilm',gravel:'mud',dirt:'mud',grass:'mud'},
  gravel:{name:'Kerikil',asphalt:'gravel',gravel:'gravel',dirt:'gravel',grass:'grass'},
  snow:{name:'Salju',asphalt:'snow',gravel:'snow',dirt:'snow',grass:'snowDeep'},
  ice:{name:'Es',asphalt:'ice',gravel:'ice',dirt:'ice',grass:'snowDeep'} };
