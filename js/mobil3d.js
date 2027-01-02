// Model mobil hasil Blender: bodi, kaca, lampu, velg, interior. Bayangan halus (AO) dihitung dengan Cycles dan disimpan di tiap titik.
import * as THREE from 'three';
let LALU=null; const HERO={},WAIT={};
// Berkas mobil di-gzip setelah tiap bagiannya disusun per byte dan diselisihkan (alat: ringkas.py). Hasil bukanya sama persis dengan aslinya; berkas lama yang belum ringkas tetap bisa dibaca.
async function buka(b){ if(new Uint8Array(b,0,2).join()!=='31,139') return b; if(typeof DecompressionStream==='function') try{ return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }catch(e){ console.warn('gzip',e); } return (await import('./gunzip.js')).gunzip(new Uint8Array(b)).buffer; }
const bagian=(h,L)=>{ if(h&&typeof h==='object'){ if('o' in h&&'n' in h&&'i' in h) L.push(h); else for(const k in h) bagian(h[k],L); } return L; };
export function susun(b,o0,H){ const X=new Uint8Array(b); for(const h of bagian(H,[])){ const N=h.n,o=o0+h.o,M=N*4,m=h.i,w=h.w,S=X.slice(o,o+N*16+m*w),q=new Uint16Array(b,o,M); for(let k=0;k<4;k++){ let v=0; for(let i=0,a=k*N;i<N;i++,a++){ const z=S[a]|S[M+a]<<8; v+=(z>>>1)^-(z&1); q[i*4+k]=v; } }
    for(let t=0;t<2;t++) for(let k=0;k<4;k++){ let v=0; for(let i=0,a=M*(2+t)+k*N,p=o+M*(2+t)+k;i<N;i++,a++,p+=4) X[p]=v=v+S[a]&255; }
    const I=w===2?new Uint16Array(b,o+N*16,m):new Uint32Array(b,o+N*16,m),a=N*16; let v=0; if(w===2) for(let i=0;i<m;i++){ const z=S[a+i]|S[a+m+i]<<8; I[i]=v+=(z>>>1)^-(z&1); } else for(let i=0;i<m;i++){ const z=(S[a+i]|S[a+m+i]<<8|S[a+2*m+i]<<16|S[a+3*m+i]<<24)>>>0; I[i]=v+=(z>>>1)^-(z&1); } } }
async function ambil(u){ const r=await fetch(u); if(!r.ok) throw Error(u+' '+r.status); const b=await buka(await r.arrayBuffer()),n0=new DataView(b).getUint32(0,true),n=n0&0x7fffffff,H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))); if(n0>>>31) susun(b,4+n,H); return {H,b,o:4+n}; }
// warna titik disimpan dalam sRGB; cahaya dihitung dalam ruang linear, jadi diurai dulu (tanpa ini karet dan plastik hitam tampak abu-abu)
const LIN=Uint8Array.from({length:256},(_,i)=>{ const v=i/255; return Math.round((v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4))*255); });
function geo(D,h){ const g=new THREE.BufferGeometry(),q=new Uint16Array(D.b,D.o+h.o,h.n*4),p=new Float32Array(h.n*3); for(let i=0;i<h.n;i++) for(let k=0;k<3;k++) p[i*3+k]=h.lo[k]+q[i*4+k]*h.s; let o=D.o+h.o+h.n*8;
  g.setAttribute('position',new THREE.BufferAttribute(p,3)); const N8=new Int8Array(D.b,o,h.n*4); if(D.n12){ /* empat bit tambahan tiap sumbu disimpan di kolom keempat letak: pantulan mengalir tanpa belang */ const N=new Int16Array(h.n*4); for(let i=0;i<h.n;i++){ const w=q[i*4+3]; for(let k=0;k<3;k++) N[i*4+k]=Math.max(-32767,Math.min(32767,(N8[i*4+k]*16+((w>>k*4)&15)-8)*16.126)); } g.setAttribute('normal',new THREE.BufferAttribute(N,4,true)); } else g.setAttribute('normal',new THREE.BufferAttribute(N8,4,true)); o+=h.n*4; { const w=new Uint8Array(D.b,o,h.n*4); for(let i=0;i<w.length;i+=4){ w[i]=LIN[w[i]]; w[i+1]=LIN[w[i+1]]; w[i+2]=LIN[w[i+2]]; } g.setAttribute('color',new THREE.BufferAttribute(w,4,true)); } o+=h.n*4; g.setIndex(new THREE.BufferAttribute(h.w===2?new Uint16Array(D.b,o,h.i):new Uint32Array(D.b,o,h.i),1)); return g; }
// Arah permukaan cat dirata-ratakan dengan titik di sekitarnya (r meter) yang menghadap searah, supaya pantulan mengalir mulus melintasi
// segitiga, celah pintu, dan tepi potongan. Lekuk tajam dan sisi dalam panel tidak ikut dirata-ratakan. dorong = geser keluar (m).
export function haluskan(g,r,batas=.72,kali=1,dorong=0){ const P=g.attributes.position.array,A=g.attributes.normal.array,n=P.length/3,I=g.index.array,W=new Float32Array(n),K=new Map(); let N=new Float32Array(n*3);
  for(let i=0;i<n;i++){ const x=A[i*4],y=A[i*4+1],z=A[i*4+2],l=Math.hypot(x,y,z)||1; N[i*3]=x/l; N[i*3+1]=y/l; N[i*3+2]=z/l; } for(let i=0;i<I.length;i+=3){ const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],s=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/6; W[a/3]+=s; W[b/3]+=s; W[c/3]+=s; }
  const k=(x,y,z)=>(Math.floor(x/r)+512)*1048576+(Math.floor(y/r)+512)*1024+Math.floor(z/r)+512; for(let i=0;i<n;i++){ const q=k(P[i*3],P[i*3+1],P[i*3+2]),l=K.get(q); l?l.push(i):K.set(q,[i]); } const e=4.5/(r*r),r2=r*r;
  for(let t=0;t<kali;t++){ const O=new Float32Array(n*3); for(const L of K.values()){ const x0=P[L[0]*3],y0=P[L[0]*3+1],z0=P[L[0]*3+2],T=[]; for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) for(let c=-1;c<2;c++){ const l=K.get(k(x0+a*r,y0+b*r,z0+c*r)); if(l) for(const j of l) T.push(j); }
      for(const i of L){ const a=i*3,px=P[a],py=P[a+1],pz=P[a+2],nx=N[a],ny=N[a+1],nz=N[a+2]; let sx=nx*1e-6,sy=ny*1e-6,sz=nz*1e-6; for(const j of T){ const b=j*3,dx=P[b]-px,dy=P[b+1]-py,dz=P[b+2]-pz,d=dx*dx+dy*dy+dz*dz; if(d>r2) continue; const c=nx*N[b]+ny*N[b+1]+nz*N[b+2]; if(c<=batas) continue; const w=(W[j]+1e-7)*Math.exp(-d*e)*Math.min(1,(c-batas)*6); sx+=N[b]*w; sy+=N[b+1]*w; sz+=N[b+2]*w; } const l=Math.hypot(sx,sy,sz)||1; O[a]=sx/l; O[a+1]=sy/l; O[a+2]=sz/l; } } N=O; }
  const Q=new Int16Array(n*4); for(let i=0;i<n;i++) for(let j=0;j<3;j++){ Q[i*4+j]=Math.round(N[i*3+j]*32767); if(dorong) P[i*3+j]+=N[i*3+j]*dorong; } g.setAttribute('normal',new THREE.BufferAttribute(Q,4,true)); return g; }
const semua=(D,o)=>Object.fromEntries(Object.entries(o).map(([k,h])=>[k,geo(D,h)]));
export const siap=()=>!!LALU;
const isiLalu=D=>{ for(const id in D.H){ const {H,L}=D.H[id]; D.n12=H.n12; const b=semua(D,H.b),j=semua(D,L); haluskan(b.paint,H.n12?.07:.16,H.n12?.90:.70,H.n12?1:2); if(b.vc) haluskan(b.vc,.05,.80,1,.006); if(b.glass) haluskan(b.glass,.14,.80,1,.003); haluskan(j.paint,.34,.62,1); LALU[id]={b,w:semua(D,H.w),L:j,plate:H.plate,zf:H.zf,zr:H.zr}; } };
let LP; export function muatLalu(){ return LP||(LP=ambil('mobil/lalu.bin').then(D=>{ LALU={}; isiLalu(D); }).catch(e=>{ LP=null; throw e; })); }
// model sedang mobil yang tidak dipakai lalu lintas baru diunduh saat mobilnya dipilih
const SD={}; export function muatSedang(id){ if(!LALU||LALU[id]) return Promise.resolve(); return SD[id]||(SD[id]=ambil(`mobil/s_${id}.bin`).then(isiLalu).catch(e=>{ delete SD[id]; throw e; })); }
export const lalu=id=>LALU?.[id], hero=id=>HERO[id];
export function muatHero(id){ return WAIT[id]||(WAIT[id]=ambil(`mobil/${id}.bin`).then(D=>{ D.n12=D.H.n12; const b=semua(D,D.H.b); if(!D.n12) haluskan(b.paint,.085,.72,2); if(b.glass) haluskan(b.glass,.07,.85,1); return HERO[id]={b,m:D.H.m?semua(D,D.H.m):{},ruang:D.H.ruang,w:semua(D,D.H.w),plate:D.H.plate,zf:D.H.zf,zr:D.H.zr}; }).catch(e=>{ delete WAIT[id]; throw e; })); }
// wajah lain (generasi lama, facelift, sport) diunduh saat pertama kali dipilih
const MUKA={},MW={}; export const muka=(id,k)=>MUKA[id]?.[k]; export function muatMuka(id){ return MW[id]||(MW[id]=ambil(`mobil/m_${id}.bin`).then(D=>{ D.n12=D.H.n12; const o={}; for(const k in D.H) if(k!=='n12') o[k]=semua(D,D.H[k]); return MUKA[id]=o; }).catch(e=>{ delete MW[id]; throw e; })); }
// gabungkan beberapa geometri (dengan matriks) menjadi satu, warna tetap byte
export function gabung(L){ let n=0,m=0; for(const [g] of L){ n+=g.attributes.position.count; m+=g.index.count; } const P=new Float32Array(n*3),N=new Int16Array(n*4),C=new Uint8Array(n*4),I=n<65536?new Uint16Array(m):new Uint32Array(m),v=new THREE.Vector3(),nm=new THREE.Matrix3(); let o=0,q=0;
  for(const [g,M,col] of L){ const a=g.attributes,c=a.position.count; if(M) nm.getNormalMatrix(M); for(let i=0;i<c;i++){ v.fromBufferAttribute(a.position,i); if(M) v.applyMatrix4(M); v.toArray(P,(o+i)*3); const na=a.normal.array,ks=na instanceof Int8Array?258:1; v.set(na[i*4]*ks,na[i*4+1]*ks,na[i*4+2]*ks); if(M) v.applyMatrix3(nm); N[(o+i)*4]=v.x;N[(o+i)*4+1]=v.y;N[(o+i)*4+2]=v.z; for(let k=0;k<4;k++) C[(o+i)*4+k]=col&&k<3?LIN[col[k]]:a.color.array[i*4+k]; } const x=g.index.array; for(let i=0;i<x.length;i++) I[q+i]=x[i]+o; o+=c; q+=x.length; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(N,4,true)); g.setAttribute('color',new THREE.BufferAttribute(C,4,true)); g.setIndex(new THREE.BufferAttribute(I,1)); return g; }
// kanal alfa warna titik = AO dari Cycles: meredupkan cahaya lingkungan, bukan sinar matahari langsung
export const RIG={RP:{value:[0,1,2].map(()=>new THREE.Vector3(0,0,9))},RC:{value:[0,1,2].map(()=>new THREE.Vector3())},RO:{value:new THREE.Vector3()},RK:{value:0},HB:{value:0}};
export function aoMat(m,flake){ m.vertexColors=true; m.onBeforeCompile=s=>{ Object.assign(s.uniforms,RIG,m.userData.lalin?{RK:{value:0}}:{}); s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 RP[3],RC[3],RO; uniform float RK,HB;').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      if(RK>0.){ float w_=RK*smoothstep(3.6,2.9,distance(RO,geometryPosition)); for(int i=0;i<3;i++){ vec3 e_=RP[i]-geometryPosition; float d_=dot(e_,e_); e_/=sqrt(d_); reflectedLight.directDiffuse+=.03*diffuseColor.rgb*RC[i]*max(0.,dot(geometryNormal,e_)*.8+.2)/(1.+d_*.06)*w_; float nh_=max(dot(geometryNormal,normalize(e_+geometryViewDir)),0.),g_=1.-material.roughness*.6;
#ifdef USE_CLEARCOAT
float nc_=max(dot(geometryClearcoatNormal,normalize(e_+geometryViewDir)),0.);
#else
float nc_=nh_;
#endif
 /* dua lapis: serpih di dasar cat melebar dan ikut warna cat, lapisan bening di atasnya memantulkan bola lampu yang kecil dan tajam */ reflectedLight.directSpecular+=RC[i]*w_*(material.specularColor*pow(nh_,26.)*.20+vec3(smoothstep(.9996,.99993,nc_)*.5+pow(nc_,900.)*.07)*g_*g_); } }`); 
    if(flake){ s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSr=position;'); s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      uniform mat3 normalMatrix; varying vec3 vSr; float db_=0.; float sh_(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float sn_(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(sh_(i),sh_(i+vec3(1,0,0)),f.x),mix(sh_(i+vec3(0,1,0)),sh_(i+vec3(1,1,0)),f.x),f.y),mix(mix(sh_(i+vec3(0,0,1)),sh_(i+vec3(1,0,1)),f.x),mix(sh_(i+vec3(0,1,1)),sh_(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      { float jr_=length(vViewPosition); vec3 q_=floor(vSr*exp2(min(11.,floor(log2(.8/max(length(fwidth(vSr)),1e-5)))))); /* serpih sebesar titik layar: berkilau halus dari dekat, tidak jadi bintik dari jauh */ float fk_=smoothstep(8.,1.5,jr_)*smoothstep(.2,.7,metalness); vec3 r_=vec3(sh_(q_),sh_(q_+7.),sh_(q_+13.))-.5; normal=normalize(normal+r_*.045*fk_); }`)
      .replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
      #ifdef USE_CLEARCOAT
      { float jr_=length(vViewPosition); vec3 p_=vSr*190.; float a_=sn_(p_),k_=.005*smoothstep(6.,1.2,jr_); clearcoatNormal=normalize(clearcoatNormal+(vec3(sn_(p_+vec3(.7,0,0)),sn_(p_+vec3(0,.7,0)),sn_(p_+vec3(0,0,.7)))-a_)*k_);
        /* butir air hujan di atas cat: tiap petak punya butir sendiri, ukurannya acak */ if(HB>.01){ float ja_=HB*smoothstep(7.,2.5,jr_); for(int o_=0;o_<2;o_++){ vec3 w_=vSr*(o_==0?58.:120.)+float(o_)*3.7,c_=floor(w_),h_=vec3(sh_(c_),sh_(c_+5.),sh_(c_+9.)),d_=fract(w_)-.5-(h_-.5)*.4; float rj_=.16+.26*h_.x*h_.x,l_=length(d_); if(h_.z<.55&&l_<rj_){ vec3 dv_=normalMatrix*d_; clearcoatNormal=normalize(clearcoatNormal+dv_/rj_*.75*ja_*smoothstep(rj_,rj_*.7,l_)); } } } }
      #endif`).replace('#include <color_fragment>',`#include <color_fragment>
      { float tp_0=abs(dot(normalize(vNormal),normalize(vViewPosition))); diffuseColor.rgb*=mix(.58,1.06,smoothstep(.05,.85,tp_0)); }
      { /* debu jalan tipis yang menempel di bagian bawah bodi, hilang saat hujan */ db_=(1.-HB)*(smoothstep(.62,.16,vSr.y)*(.35+.65*sn_(vSr*vec3(5.,11.,3.)))*.20+.03*sn_(vSr*9.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.175,.145),db_); }`); }
    s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
      { 
#ifdef USE_COLOR_ALPHA
float ao_=vColor.a;
#else
float ao_=1.;
#endif
 reflectedLight.indirectDiffuse*=ao_; float so_=clamp(pow(clamp(dot(normal,normalize(vViewPosition)),0.,1.)+ao_,exp2(-16.*material.roughness-1.))-1.+ao_,0.,1.); reflectedLight.indirectSpecular*=so_;
      #ifdef USE_CLEARCOAT
      clearcoatSpecularIndirect*=so_*${flake?'1.85':'1.'};
      #endif
      reflectedLight.directDiffuse*=mix(.55,1.,smoothstep(0.,.6,ao_)); float cl_=smoothstep(.22,.62,ao_); reflectedLight.directSpecular*=cl_; reflectedLight.indirectSpecular*=mix(.25,1.,cl_);
      #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect*=cl_; clearcoatSpecularIndirect*=mix(.15,1.,cl_);
      #endif
      }`); if(m.transparent) return; s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\n/* alfa menyimpan terang warna dasar untuk sinema.js: cahaya lampu kota memakai warna cat yang sebenarnya, bukan pantulannya */ gl_FragColor.a=.35*clamp(dot(diffuseColor.rgb*(1.-metalnessFactor),vec3(.3,.5,.2)),0.,1.);');
  }; m.customProgramCacheKey=()=>'ao'+(flake?1:0)+(m.transparent?1:0); return m; }
