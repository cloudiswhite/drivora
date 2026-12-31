// Model mobil hasil Blender: bodi, kaca, lampu, velg, interior. Bayangan halus (AO) dihitung dengan Cycles dan disimpan di tiap titik.
import * as THREE from 'three';
let LALU=null; const HERO={},WAIT={};
async function ambil(u){ const r=await fetch(u); if(!r.ok) throw Error(u+' '+r.status); const b=await r.arrayBuffer(),n=new DataView(b).getUint32(0,true); return {H:JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),b,o:4+n}; }
function geo(D,h){ const g=new THREE.BufferGeometry(),q=new Uint16Array(D.b,D.o+h.o,h.n*4),p=new Float32Array(h.n*3); for(let i=0;i<h.n;i++) for(let k=0;k<3;k++) p[i*3+k]=h.lo[k]+q[i*4+k]*h.s; let o=D.o+h.o+h.n*8;
  g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(D.b,o,h.n*4),4,true)); o+=h.n*4; g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(D.b,o,h.n*4),4,true)); o+=h.n*4; g.setIndex(new THREE.BufferAttribute(h.w===2?new Uint16Array(D.b,o,h.i):new Uint32Array(D.b,o,h.i),1)); return g; }
const semua=(D,o)=>Object.fromEntries(Object.entries(o).map(([k,h])=>[k,geo(D,h)]));
export const siap=()=>!!LALU;
const isiLalu=D=>{ for(const id in D.H){ const {H,L}=D.H[id]; LALU[id]={b:semua(D,H.b),w:semua(D,H.w),L:semua(D,L),plate:H.plate,zf:H.zf,zr:H.zr}; } };
export async function muatLalu(){ if(LALU) return; const D=await ambil('mobil/lalu.bin'); LALU={}; isiLalu(D); }
// model sedang mobil yang tidak dipakai lalu lintas baru diunduh saat mobilnya dipilih
const SD={}; export function muatSedang(id){ if(!LALU||LALU[id]) return Promise.resolve(); return SD[id]||(SD[id]=ambil(`mobil/s_${id}.bin`).then(isiLalu).catch(e=>{ delete SD[id]; throw e; })); }
export const lalu=id=>LALU?.[id], hero=id=>HERO[id];
export function muatHero(id){ return WAIT[id]||(WAIT[id]=ambil(`mobil/${id}.bin`).then(D=>HERO[id]={b:semua(D,D.H.b),w:semua(D,D.H.w),plate:D.H.plate,zf:D.H.zf,zr:D.H.zr}).catch(e=>{ delete WAIT[id]; throw e; })); }
// gabungkan beberapa geometri (dengan matriks) menjadi satu, warna tetap byte
export function gabung(L){ let n=0,m=0; for(const [g] of L){ n+=g.attributes.position.count; m+=g.index.count; } const P=new Float32Array(n*3),N=new Int8Array(n*4),C=new Uint8Array(n*4),I=n<65536?new Uint16Array(m):new Uint32Array(m),v=new THREE.Vector3(),nm=new THREE.Matrix3(); let o=0,q=0;
  for(const [g,M,col] of L){ const a=g.attributes,c=a.position.count; if(M) nm.getNormalMatrix(M); for(let i=0;i<c;i++){ v.fromBufferAttribute(a.position,i); if(M) v.applyMatrix4(M); v.toArray(P,(o+i)*3); const na=a.normal.array; v.set(na[i*4],na[i*4+1],na[i*4+2]); if(M) v.applyMatrix3(nm); N[(o+i)*4]=v.x;N[(o+i)*4+1]=v.y;N[(o+i)*4+2]=v.z; for(let k=0;k<4;k++) C[(o+i)*4+k]=col&&k<3?col[k]:a.color.array[i*4+k]; } const x=g.index.array; for(let i=0;i<x.length;i++) I[q+i]=x[i]+o; o+=c; q+=x.length; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(N,4,true)); g.setAttribute('color',new THREE.BufferAttribute(C,4,true)); g.setIndex(new THREE.BufferAttribute(I,1)); return g; }
// kanal alfa warna titik = AO dari Cycles: meredupkan cahaya lingkungan, bukan sinar matahari langsung
export function aoMat(m,flake){ m.vertexColors=true; m.onBeforeCompile=s=>{ if(flake) s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLok;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLok=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
      { 
#ifdef USE_COLOR_ALPHA
float ao_=vColor.a;
#else
float ao_=1.;
#endif
 reflectedLight.indirectDiffuse*=ao_; float so_=clamp(pow(clamp(dot(normal,normalize(vViewPosition)),0.,1.)+ao_,exp2(-16.*material.roughness-1.))-1.+ao_,0.,1.); reflectedLight.indirectSpecular*=so_;
      #ifdef USE_CLEARCOAT
      clearcoatSpecularIndirect*=so_;
      #endif
      reflectedLight.directDiffuse*=mix(.55,1.,smoothstep(0.,.6,ao_)); }`); if(m.transparent) return; s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a=1.;\n#include <opaque_fragment>');
    if(flake) s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLok; float hs_(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      { vec3 q_=floor(vLok*900.); float d_=length(vViewPosition); normal=normalize(normal+(vec3(hs_(q_),hs_(q_+7.),hs_(q_+13.))-.5)*.10*smoothstep(9.,2.5,d_)); }`); }; m.customProgramCacheKey=()=>'ao'+(flake?1:0)+(m.transparent?1:0); return m; }
