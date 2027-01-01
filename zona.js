// Peta per zona: jalan, gedung, dan perabot hanya dibangun dalam radius tertentu di sekitar mobil,
// sedikit demi sedikit tiap bingkai, lalu dibuang lagi saat tertinggal jauh.
import * as THREE from 'three';
import { Builder } from './world.js';
import { Signs } from './tengara.js';
const hyp=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c), S0=300; // sisi zona, meter
export const RADIUS=[300,450,620];

// membagi isi peta ke zona menurut letaknya
export function bagi(R){ const M=new Map(),D=R.D,S=R.paved?1e6:S0,U=R.paved?5e5:0; const Z=(x,z)=>{ const a=Math.floor((x+U)/S),b=Math.floor((z+U)/S),k=a+','+b; let q=M.get(k); if(!q) M.set(k,q={k,id:M.size,kx:(a+.5)*S-U,kz:(b+.5)*S-U,x0:a*S-U,z0:b*S-U,S,E:[],B:[],stops:[],bays:[],bumps:[],parked:[],nodes:[],upz:[],trees:[],areas:[],cross:[],hal:[],lay:[],poi:[],rel:[],pal:[],sta:[],bx:[1e9,-1e9,1e9,-1e9],st:0}); return q; };
  const bb=(q,x0,x1,z0,z1)=>{ const b=q.bx; if(x0<b[0])b[0]=x0; if(x1>b[1])b[1]=x1; if(z0<b[2])b[2]=z0; if(z1>b[3])b[3]=z1; };
  for(const e of R.E){ const m=e.n>>1,q=Z(e.x[m],e.z[m]); q.E.push(e); if(e.lay) q.upz.push(e); for(let i=0;i<e.n;i++) bb(q,e.x[i],e.x[i],e.z[i],e.z[i]); }
  for(const B of R.B){ const q=Z((B.a+B.b)/2,(B.c+B.d)/2); q.B.push(B); bb(q,B.a,B.b,B.c,B.d); }
  for(const k of['stops','bays','bumps','parked','nodes']) for(const o of R[k]) Z(o.x,o.z)[k].push(o);
  for(const k of['trees','cross']) for(let i=0;i<D[k].length;i+=2) Z(D[k][i]/10,D[k][i+1]/10)[k].push(D[k][i],D[k][i+1]);
  for(const h of D.hal||[]) Z(h[1]/10,h[2]/10).hal.push(h); for(const p of D.poi||[]) Z(p[0]/10,p[1]/10).poi.push(p);
  const tengah=(o,q,k)=>{ const m=(q.length>>2)<<1,z=Z(q[m]/10,q[m+1]/10); z[k].push(o); for(let i=0;i<q.length;i+=2) bb(z,q[i]/10,q[i]/10,q[i+1]/10,q[i+1]/10); }; for(const l of D.lay||[]) tengah(l,l[3],'lay'); for(const l of R.rel||[]) { const z=Z(l.x[l.n>>1],l.z[l.n>>1]); z.rel.push(l); for(let i=0;i<l.n;i++) bb(z,l.x[i],l.x[i],l.z[i],l.z[i]); }
  for(const s of R.sta||[]){ const q=Z(s.x,s.z); q.sta.push(s); for(const p of s.L) for(const a of p) bb(q,a[0],a[0],a[1],a[1]); }
  for(const p of R.palang||[]) Z(p.x,p.z).pal.push(p);
  for(const a of D.areas||[]) if('fp'.includes(a[0])){ let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(let i=0;i<a[1].length;i+=2){ x0=Math.min(x0,a[1][i]/10);x1=Math.max(x1,a[1][i]/10);z0=Math.min(z0,a[1][i+1]/10);z1=Math.max(z1,a[1][i+1]/10); } for(const q of M.values()) if(q.x0<x1&&q.x0+S>x0&&q.z0<z1&&q.z0+S>z0){ q.areas.push(a); bb(q,Math.max(x0,q.x0),Math.min(x1,q.x0+S),Math.max(z0,q.z0),Math.min(z1,q.z0+S)); } }
  for(const q of M.values()) if(q.bx[0]>q.bx[1]) q.bx=[q.kx,q.kx,q.kz,q.kz]; return [...M.values()]; }

// tampilan peta sebatas satu zona; pencarian jalan dan gedung tetap memakai peta utuh
function potong(R,q){ const V=Object.create(R),cum=[]; let L=0; for(const e of q.E){ cum.push(L); L+=e.len; }
  Object.assign(V,{E:q.E,B:q.B,stops:q.stops,bays:q.bays,bumps:q.bumps,parked:q.parked,nodes:q.nodes,upz:q.upz,rel:q.rel,palang:q.pal,sta:q.sta,yr:null,len:L,utuh:R.len}); V.D=Object.assign(Object.create(R.D),{trees:q.trees,areas:q.areas,cross:q.cross,hal:q.hal,lay:q.lay,layU:R.D.lay,poi:q.poi});
  V.at=(s,d)=>{ let i=q.E.length-1; while(i>0&&cum[i]>s) i--; const e=q.E[i]; return R.at(e.s0+Math.min(e.len-.01,Math.max(0,s-cum[i])),d); }; if(q.obs) V.addObst=()=>{};  return V; }

export class Zona{
  constructor(W,L){ this.W=W; this.L=L; this.r=RADIUS[W.q]; this.antre=[]; this.kerja=null; this.t=0; this.gb=[]; this.aktif=new Set(); }
  atur(r){ this.r=+r||RADIUS[this.W.q]; this.t=0; }
  jarak(q,x,z){ const b=q.bx; return hyp(Math.max(b[0]-x,0,x-b[1]),Math.max(b[2]-z,0,z-b[3])); }
  papan(){ const s=new Signs(this.W); this.gb.push(s); return s; }
  *bangun(q){ const W=this.W,g=q.g=new THREE.Group(),C=Object.create(W); W.scene.add(g); q.C=C; q.st=1; q.near=[]; this.aktif.add(q);
    Object.assign(C,{R:potong(W.R,q),scene:g,akar:W.scene,near:q.near,dynP:[],plang:null,boards:null,lampu:[],zid:q.id,kotak:[q.x0,q.x0+q.S,q.z0,q.z0+q.S]});
    C.tiles=()=>{ const b=new Builder(); return {get:()=>b,done:(mat,o={})=>{ if(!b.i.length) return; const x=C.mesh(b,mat,o); if(o.order) x.renderOrder=o.order; q.near.push([x,o.far||W.far*1.8]); this.lihat(x,o.far||W.far*1.8); }}; };
    if(q.E.length||q.B.length||q.rel.length){ yield* C.jalan(); yield; yield* C.isi(); }
    q.obs=1; q.st=2; W.lampu=null; if(C.boards) for(const m of C.boards) W.nyalaPapan(m); if(q.cak) q.cak.visible=false; }
  lihat(m,d){ if(!this.c) return; const B=m.geometry.boundingSphere,c=B.center; m.visible=hyp(c.x-this.c.x,c.z-this.c.z)<d+B.radius; }
  buang(q){ const W=this.W,C=q.C; for(const p of C.dynP) p.d.buang(p); C.plang?.tutup(); q.g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); W.scene.remove(q.g); for(const m of C.boards||[]){ m.map?.dispose(); m.dispose(); } for(const L of W.R.lights) if(L.li) L.li=L.li.filter(l=>l[2]!==C.lamps); this.aktif.delete(q); q.g=q.C=null; q.st=0; W.lampu=null; if(q.cak) q.cak.visible=true; }
  // daftar zona yang perlu dibangun, yang terdekat dan searah laju lebih dulu
  rencana(x,z,ax=0,az=0){ this.antre=[]; for(const q of this.L){ const d=this.jarak(q,x,z); if(q.st===0&&d<this.r) this.antre.push([d+(((q.kx-x)*ax+(q.kz-z)*az)<0?70:0),q]); else if(q.st===2&&d>this.r+130) this.buang(q); } this.antre.sort((a,b)=>b[0]-a[0]); }
  langkah(ms){ const t=performance.now(); let n=0; do{ if(!this.kerja){ const a=this.antre.pop(); if(!a) break; if(a[1].st) continue; this.kerja=this.bangun(a[1]); } if(this.kerja.next().done) this.kerja=null; n++; } while(performance.now()-t<ms); return n; }
  update(cam,car){ this.c=cam; const x=car.x,z=car.z,p=this.p||(this.p=[x,z]); if(--this.t<0){ this.t=20; const dx=x-p[0],dz=z-p[1],l=hyp(dx,dz); this.p=[x,z]; this.rencana(x,z,l>1?dx/l:0,l>1?dz/l:0); for(const q of this.aktif) for(const [m,d] of q.near) this.lihat(m,d); }
    if(this.kerja||this.antre.length){ const dk=this.antre.length?this.antre[this.antre.length-1][0]:999; this.langkah(this.W.diam?14:dk<90?9:4); } if(!this.W.lampu) this.lampu(); }
  lampu(){ const L=[]; for(const q of this.aktif) if(q.st===2) for(const l of q.C.lampu||[]) L.push(l); this.W.lampu=L; }
  segera(x,z,r){ this.c={x,z}; this.p=[x,z]; this.t=0; if(this.kerja){ while(!this.kerja.next().done); this.kerja=null; } for(const q of this.L) if(q.st===0&&this.jarak(q,x,z)<r) for(const _ of this.bangun(q)); this.W.lampu=null; this.lampu(); }
  async muat(x,z,r,cb){ this.c={x,z}; const A=this.L.filter(q=>q.st===0&&this.jarak(q,x,z)<r).sort((a,b)=>this.jarak(a,x,z)-this.jarak(b,x,z)); let i=0,t=performance.now(); for(const q of A){ for(const _ of this.bangun(q)) if(performance.now()-t>60){ cb?.(i/A.length); await new Promise(r=>setTimeout(r)); t=performance.now(); } i++; } this.lampu(); }
  plang([x,z,all]){ for(const s of this.gb) s.update(x,z,all); for(const q of this.aktif) if(q.st===2) q.C.plang?.update?.(x,z,all); }
  terang(l){ for(const s of this.gb) s.light(l); for(const q of this.aktif) q.C.plang?.light?.(l); }
  tutup(){ this.kerja=null; this.antre=[]; for(const q of [...this.aktif]) this.buang(q); } }

// cakrawala: kotak ringan untuk gedung menengah dan tinggi, terlihat hanya selama zonanya belum dibangun
export function cakrawala(W){ const R=W.R,D=['#d8d4ca','#cfd3d4','#dcd0ba','#c9d1cb','#a9b4bb'].map(c=>new THREE.Color(c)),fac=W.m.fac; const mt=W.bahan('cakrawala',()=>{ const m=fac[1].clone(); m.vertexColors=true; fac.push(m); return m; });
  // beberapa zona digabung dalam satu petak besar: satu panggilan gambar untuk banyak zona, dan hanya zona yang terlihat yang masuk daftar segitiga
  const P=new Map(); for(const q of W.zona.L){ const k=Math.floor(q.kx/1500)+','+Math.floor(q.kz/1500),e=P.get(k)||P.set(k,{b:new Builder(),B:[]}).get(k),b=e.b,i0=b.i.length; for(const B of q.B){ if(B.sk||B.h<13||B.house||B.mn>3&&B.h<40) continue; const y=R.grid((B.a+B.b)/2,(B.c+B.d)/2),p=B.p,n=p.length,c=D[B.i%5],o=[]; for(let i=0;i<n;i++){ const a=p[i],e=p[(i+1)%n],l=hyp(e[0]-a[0],e[1]-a[1]); if(l<3) continue; const u=Math.max(1,Math.round(l/13)); b.quad(b.v(e[0],y-2,e[1],0,0,c),b.v(a[0],y-2,a[1],u,0,c),b.v(a[0],y+B.h,a[1],u,B.h/13.2,c),b.v(e[0],y+B.h,e[1],0,B.h/13.2,c)); } } if(b.i.length>i0) e.B.push(q.cak={a:i0,z:b.i.length,v:true,e,set visible(v){ if(v!==this.v){ this.v=v; e.ubah?.(); } },get visible(){ return this.v; }}); }
  for(const e of P.values()) if(e.b.i.length){ const g=e.b.geo(),I=g.index.array,asal=I.slice(),m=new THREE.Mesh(g,mt); W.scene.add(m); g.index.onUploadCallback=()=>{}; g.computeBoundingSphere(); e.ubah=()=>{ let n=0; for(const c of e.B) if(c.v){ I.set(asal.subarray(c.a,c.z),n); n+=c.z-c.a; } g.index.needsUpdate=true; g.setDrawRange(0,n); m.visible=n>0; }; e.b=null; } }
