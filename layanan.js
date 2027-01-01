// SPBU, bengkel, dan tambal ban: letak, denah, tinggi lantai, harga, dan data mobil (tangki, tekanan ban, oktan). Tanpa three.js.
// Sumbu setempat tiap tempat: u sejajar jalan, v masuk menjauhi jalan (v=0 tepi aspal).
import { LAYANAN } from './layanan-data.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v, hyp=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c), lerp=(a,b,t)=>a+(b-a)*t;

// harga per liter, 1 Januari 2027. ron: angka oktan, cn: angka setana (diesel)
export const TGL_HARGA='1 Januari 2027';
export const MEREK={
  p:{nama:'Pertamina',warna:['#f5f6f6','#d8232a','#1a4f9c'],bbm:[['Pertalite',10000,90],['Pertamax',15950,92],['Pertamax Turbo',19600,98],['Biosolar',6800,0,48],['Dexlite',23700,0,51],['Pertamina Dex',25200,0,53]]},
  s:{nama:'Shell',warna:['#f7c600','#d9251c','#f5f5f2'],bbm:[['V-Power',19330,95],['V-Power Nitro+',19600,98],['V-Power Diesel',25420,0,51]]},
  v:{nama:'Vivo',warna:['#f4f6f8','#12418f','#35a7df'],bbm:[['Revvo 92',16130,92],['Revvo 95',19330,95],['Diesel Primus',25420,0,51]]},
  b:{nama:'bp',warna:['#f4f7f2','#0b8a3d','#f4d20a'],bbm:[['BP 92',16130,92],['BP Ultimate',19330,95],['Ultimate Diesel',25420,0,53]]} };
export const LISTRIK=2467, LAYANAN_CAS=25000, ANGIN=[10000,15000], TAMBAL=35000; // listrik per kWh dan biaya layanan pengisian cepat dari tarif SPKLU; sisanya perkiraan
// id: [tangki L atau baterai kWh, tekanan anjuran depan, belakang (psi), oktan yang dianjurkan]
const DATA={ pipit:[35,33,33,92],rantau:[43,33,33,92],arjuna:[59,35,36,95],komodo:[80,32,32],banteng:[75,32,36],senyap:[82,38,40],kilat:[64,33,35,98],gajah:[100,75,85],lincah:[36,33,33,90],wisata:[52,33,33,92],cakra:[50,35,33,98],dara:[47,33,33,92],bahari:[42,32,32,92],kelana:[66,35,36,95],klasik:[50,26,28,90],mahkota:[76,36,38,98],pesona:[75,35,35,92],badak:[87,32,33,92],kerbau:[106,38,38,92],kancil:[17,36,36],elang:[84,38,40],layang:[50,33,33,98],petir:[80,31,34,98],antar:[43,35,40,90] };
export const dataMobil=c=>{ const d=DATA[c.id]||[c.ev?60:Math.round(25+c.mass/50),33,33,92]; return {isi:d[0],psi:[d[1],d[1],d[2],d[2]],ron:d[3]||0}; };
// pengaruh tekanan: x = tekanan / anjuran. Cengkeram turun, hambatan gulir naik, dinding ban lentur (sudut slip melebar), mobil turun
export const akibatBan=x=>({k:x>1?1-(x-1)*.22:x<.25?lerp(.52,.80,x/.25):lerp(.80,1,clamp((x-.25)/.6,0,1)),r:clamp(x<.25?lerp(7,2.1,x/.25):Math.pow(Math.max(x,.25),-.55),.9,7),a:1+clamp(1-x,0,1)*1.1,s:clamp(.055*Math.pow(clamp(1-x,0,1),2.2),0,.055)});

// denah menurut ukuran lahan
function denah(s){ const {W,D}=s; if(s.t==='f'){ const dua=D>=21,n=W>=31?3:W>=20?2:1,jr=W>=31?7.2:W>=27?6.6:5.4; s.cv=D*.43; s.baris=dua?[s.cv-3.5,s.cv+3.5]:[s.cv]; s.kol=Array.from({length:n},(_,i)=>(i-(n-1)/2)*jr); s.pompa=s.baris.flatMap(v=>s.kol.map(u=>[u,v])); s.kw=(n-1)*jr+(n>2?8.4:7); s.kd=dua?14.4:Math.min(D*.66,8.4); s.toko=D>=21?{u:-W*.14,v:D-2.9,w:W*.5,d:4.6}:{u:-W*.12,v:D-1.75,w:W*.48,d:2.7}; s.angin=[W*.5-3.1,D-2.1]; s.cas=W>=31?[-W/2+1.3,D*.52]:null; }
  else if(s.t==='b'){ s.bd=Math.min(8.4,D*.52); s.angin=[W/2-1.2,D-s.bd-.7]; s.servis=[0,D-s.bd*.55]; }
  else s.angin=[-W*.5+1.1,D-1.6]; }

// dipanggil CityMap setelah bangunan ada dan sebelum petak parkir dipilih
export function dataLayanan(R){ const S=R.sv=[],H=R.svh=new Map(); for(const [t,br,nm,ox,oz,ux0,uz0,sd,W,D] of LAYANAN[R.id]||[]){ const ux=ux0*sd,uz=uz0*sd,nx=-uz,nz=ux,s={t,br,nm,ox,oz,ux,uz,nx,nz,W,D,i:S.length,x:ox+nx*D/2,z:oz+nz*D/2,yaw:Math.atan2(-uz,ux)}; denah(s);
    const yt=u=>{ const x=ox+ux*u-nx*.4,z=oz+uz*u-nz*.4,L=R.near(x,z,3,e=>!e.el); return L?L.y:R.grid(x,z); }; s.yA=yt(-W/2); s.yB=yt(W/2); let g=0,n=0; for(const u of[-.45,0,.45]){ const p=dunia(s,u*W,D); g+=R.grid(p[0],p[1])-lerp(s.yA,s.yB,u+.5); n++; } s.sl=R.dem?clamp((g/n-.1)/D,-.05,.06):0;
    S.push(s); const r=hyp(W/2,D)+4; for(let a=Math.floor((s.x-r)/32);a<=(s.x+r)/32;a++) for(let b=Math.floor((s.z-r)/32);b<=(s.z+r)/32;b++){ const k=a*8192+b; (H.get(k)||H.set(k,[]).get(k)).push(s); } }
  if(!S.length) return;
  // tanah tidak boleh menembus lantai
  if(R.hgt){ const d=R.dem; for(let t=0;t<5;t++) for(const s of S) for(let v=0;v<=s.D+1;v+=3) for(let u=-s.W/2-1;u<=s.W/2+1;u+=3){ const [x,z]=dunia(s,u,v),b=R.grid(x,z)-(lantai(s,u,v)-.16); if(b<=0) continue; const i=Math.floor((x-d.x0)/d.c),j=Math.floor((z-d.z0)/d.c); if(i<0||j<0||i>=d.nx-1||j>=d.nz-1) continue; const q=j*d.nx+i; for(const k of[q,q+1,q+d.nx,q+d.nx+1]) R.hgt[k]-=b; } }
  // bangunan taksiran di lahan ini diganti
  const hapus=B=>{ B.sk=1; B.mn=9; }; for(const s of S){ for(let v=.4;v<=s.D;v+=1.5) for(let u=-s.W/2;u<=s.W/2+.01;u+=1.5){ let B,g=0; while((B=R.inB(...dunia(s,u,v)))&&g++<9) hapus(B); } const r=hyp(s.W,s.D); for(let a=Math.floor((s.x-r)/24);a<=(s.x+r)/24;a++) for(let b=Math.floor((s.z-r)/24);b<=(s.z+r)/24;b++) for(const B of R.bc.get(a*4096+b)||[]) if(!B.sk&&B.p.some(p=>{ const q=lokal(s,p[0],p[1]); return Math.abs(q[0])<s.W/2+.1&&q[1]>.3&&q[1]<s.D+.1; })) hapus(B); }
  for(const s of S){ const w=s.W/2,D=s.D,k=(u0,v0,u1,v1,h)=>{ const p=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(a=>dunia(s,...a)); R.addB(p,h,{area:Math.abs((u1-u0)*(v1-v0)),nm:'',pn:'',st:0,mn:0,sk:1,sv:1}); }; const q=(u,v,r)=>R.addObst(...dunia(s,u,v),r);
    if(s.t==='f'){ k(-w,D-.2,w,D,2); k(-w,2.2,-w+.2,D,2); k(w-.2,2.2,w,D,2); const t=s.toko; k(t.u-t.w/2,t.v-t.d/2,t.u+t.w/2,t.v+t.d/2,3.6); for(const [u,v] of s.pompa) for(const o of[-.95,-.3,.35,.95]) q(u+o,v,.42); q(s.angin[0],s.angin[1],.55); q(w-1.3,1.3,.5); if(s.cas) q(s.cas[0]-.2,s.cas[1],.45); if(s.W>=20) for(const u of[-1,0,1]) q(u*s.W*.1,1.05,.55); }
    else if(s.t==='b'){ k(-w,D-.25,w,D,4.4); k(-w,D-s.bd,-w+.25,D,4.4); k(w-.25,D-s.bd,w,D,4.4); q(s.angin[0]+.3,s.angin[1],.4); }
    else { k(-w+.4,D-2.7,w*.45,D-.2,2.7); q(w*.45+.6,D-1,.45); } }
  R.pelataran=(R.pelataran||[]).concat(S.map(s=>[[dunia(s,0,-.5),dunia(s,0,s.D+.5)],s.W+1])); R.tamanDA||=()=>[]; }
export const dunia=(s,u,v)=>[s.ox+s.ux*u+s.nx*v,s.oz+s.uz*u+s.nz*v];
export const lokal=(s,x,z)=>{ const a=x-s.ox,b=z-s.oz; return [a*s.ux+b*s.uz,a*s.nx+b*s.nz]; };
export const lantai=(s,u,v)=>lerp(s.yA,s.yB,clamp(u/s.W+.5,-.1,1.1))+(v<1.2?.02+.12*clamp(v/1.2,0,1):.14)+s.sl*Math.max(0,v-1.2);
// tempat pada titik ini (m = kelonggaran)
export function situs(R,x,z,m=0){ const L=R.svh?.get(Math.floor(x/32)*8192+Math.floor(z/32)); if(L) for(const s of L){ const a=x-s.ox,b=z-s.oz,v=a*s.nx+b*s.nz; if(v<-m||v>s.D+m) continue; const u=a*s.ux+b*s.uz; if(Math.abs(u)<=s.W/2+m) return s; } return null; }
// beberapa kendaraan yang sedang mengisi atau diperbaiki
export function tamuLayanan(R){ const K={pipit:[3.66,1.665],rantau:[4.47,1.75],lincah:[3.76,1.665],bahari:[4.43,1.73],antar:[4.05,1.665],dara:[4.3,1.79]},k=Object.keys(K),acak=n=>{ const s=Math.sin(n*127.1+R.id.length*31.7)*43758.5; return s-Math.floor(s); };
  const dalam=p=>{ const s=situs(R,p.x,p.z,.3); return s; }; R.parked=R.parked.filter(p=>!dalam(p)); R.bays=R.bays.filter(p=>!dalam(p));
  for(const s of R.sv||[]){ const r=acak(s.i+1); let u,v,a; if(s.t==='f'&&s.pompa.length>2&&r<.6){ const p=s.pompa[r*97%s.pompa.length|0]; u=p[0]; v=p[1]+1.9; a=s.yaw+Math.PI/2; } else if(s.t==='b'&&s.W>12&&r<.75){ u=-s.W*.31; v=s.servis[1]-.2; a=s.yaw; } else continue; const q=k[r*61%k.length|0],[x,z]=dunia(s,u,v),p={k:q,x,z,y:lantai(s,u,v)+.01,gr:0,yaw:a,L:K[q][0],W:K[q][1],col:r*53%9|0}; R.parked.push(p); for(const w of new Set([-3,3].flatMap(a=>[-3,3].map(b=>((p.x+a*4)>>5)+','+((p.z+b*4)>>5))))) (R.pc.get(w)||R.pc.set(w,[]).get(w)).push(p); s.tamu=[u,v]; } }
