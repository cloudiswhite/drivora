// Sudut putar HP seperti setir: giroskop untuk gerak cepat dan putaran penuh, gravitasi untuk mencegah sudut bergeser.
// Peramban tidak sepakat sumbu mana yang disebut alpha, beta, dan gamma, jadi sumbu layar dikenali dari data saat HP diputar.
const D=Math.PI/180, bungkus=a=>a-2*Math.PI*Math.round(a/(2*Math.PI));
export class Gyro{
  // kabar(sudut searah jarum jam dalam radian, kecepatan rad/detik)
  constructor(kabar){ this.kabar=kabar; this.reset(); }
  reset(){ this.a=0; this.w=0; this.g0=null; this.t=0; this.gl=null; this.S=[[0,0],[0,0],[0,0]]; this.E=0; this.ax=2; this.sg=-1; }
  nol(){ this.a=0; this.g0=this.gl; }
  data(v,now=performance.now()){ const g=v.accelerationIncludingGravity,r=v.rotationRate; const ada=g&&g.x!=null,put=r&&(r.alpha!=null||r.gamma!=null); if(!ada&&!put) return false; const dt=this.t?Math.min(.1,Math.max(.001,(now-this.t)/1000)):0; this.t=now; let th=null,k=0; if(ada){ const n=Math.hypot(g.x,g.y,g.z||0),d=Math.hypot(g.x,g.y); if(d>2.2){ th=-Math.atan2(g.x,g.y); k=Math.min(1,(d-2.2)/4)*Math.max(0,1-Math.abs(n-9.81)/4); } }
    const R=put?[r.alpha||0,r.beta||0,r.gamma||0].map(x=>x*D):null; let w=0;
    if(th!==null&&this.gl!==null&&dt){ const dg=bungkus(th-this.gl)/dt; if(R){ if(Math.abs(dg)>.6&&Math.abs(dg)<12&&k>.5){ for(let i=0;i<3;i++){ this.S[i][0]=this.S[i][0]*.995+R[i]*dg; this.S[i][1]=this.S[i][1]*.995+R[i]*R[i]; } this.E=this.E*.995+dg*dg; if(this.E>40){ let b=-1,bi=2; this.S.forEach((s,i)=>{ const c=Math.abs(s[0])/Math.sqrt(s[1]*this.E+1e-6); if(c>b){ b=c; bi=i; } }); if(b>.6){ this.ax=bi; this.sg=Math.sign(this.S[bi][0]); } } } } else this.w+=(dg-this.w)*.4; }
    if(R) w=R[this.ax]*this.sg; else w=this.w; if(Math.abs(w)<.012) w=0; this.a+=w*dt; if(th!==null){ if(this.g0===null) this.g0=th-this.a; const e=bungkus(th-this.g0-this.a); this.a+=R?e*k*Math.min(1,dt*(Math.abs(e)>.6?6:2.2)):e*.5; this.gl=th; } this.w=w; this.kabar(this.a,w); return true; } }
// izin sensor: '' bila boleh, selain itu pesan untuk pengguna
export async function izinGerak(){ let pes=''; if(typeof DeviceMotionEvent==='undefined') return 'Sensor gerak tidak ada di perangkat ini.'; try{ const p=await window.claude?.use?.('permissions'); if(p){ const s=await p.state?.('motion'); if(s==='unavailable') return 'Gyro tidak tersedia di aplikasi ini. Buka lewat Safari atau Chrome.'; if(s!=='granted') await p.request(['motion']); } }catch{} try{ if(DeviceMotionEvent.requestPermission&&await DeviceMotionEvent.requestPermission()!=='granted') pes='Izin gyro ditolak. Izinkan sensor gerak di pengaturan peramban.'; }catch{ pes='Ketuk "Gyro" untuk menyalakan sensor.'; } return pes; }
