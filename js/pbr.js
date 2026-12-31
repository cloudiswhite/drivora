// Material PBR: warna, normal, dan kekasaran dari tekstur pindaian Poly Haven (CC0). Normal XY di kanal RG, kekasaran di kanal B.
import * as THREE from 'three';
const L=new THREE.TextureLoader(),T={};
const muat=(u,srgb)=>T[u]||(T[u]=L.load(u,undefined,undefined,()=>{ T[u].gagal=1; })); 
export function tx(n){ const a=muat(`pbr/${n}.jpg`),b=muat(`pbr/${n}_n.jpg`); for(const t of[a,b]){ t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; } a.colorSpace=THREE.SRGBColorSpace; return {map:a,nr:b}; }
// kaca bangunan dan dinding: relief dan kekasaran diturunkan dari gambar fasad (kusen miring seperti bevel)
export function relief(src,{kuat=2.2,dinding=.86,kaca=.07}={}){ const c=src.image,w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data,H=new Float32Array(w*h),G=new Uint8Array(w*h); for(let i=0;i<w*h;i++){ const r=d[i*4],g=d[i*4+1],b=d[i*4+2],l=(r*.3+g*.59+b*.11)/255,k=b>=r-4&&b-r>-2&&l<.62&&(b-r>7||l<.32); G[i]=k?1:0; H[i]=k?0:.55+l*.45; }
  const e=document.createElement('canvas'); e.width=w; e.height=h; const x=e.getContext('2d'),im=x.createImageData(w,h),o=im.data,at=(i,j)=>H[((j+h)%h)*w+(i+w)%w]; for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const q=(j*w+i)*4,gx=(at(i-1,j)-at(i+1,j)+(at(i-2,j)-at(i+2,j))*.5)*kuat*.5,gy=(at(i,j+1)-at(i,j-1)+(at(i,j+2)-at(i,j-2))*.5)*kuat*.5,n=1/Math.hypot(gx,gy,1); o[q]=(gx*n*.5+.5)*255; o[q+1]=(gy*n*.5+.5)*255; o[q+2]=(G[j*w+i]?kaca:dinding)*255; o[q+3]=255; } x.putImageData(im,0,0); const t=new THREE.CanvasTexture(e); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; }
// pasang ke MeshStandardMaterial; roughness materi menjadi pengali supaya efek basah tetap bekerja
export function pasang(m,nr,{skala=1,kaca=0,rm=1,anti=0}={}){ m.normalMap=nr; m.normalScale.set(skala,skala); const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old.call(m,s,r); s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec4 nr_=texture2D(normalMap,vNormalMapUv); vec3 mapN; mapN.xy=(nr_.xy*2.-1.); mapN.z=sqrt(max(.04,1.-dot(mapN.xy,mapN.xy))); mapN.xy*=normalScale; normal=normalize(tbn*mapN);`)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness; { float r_=texture2D(normalMap,vNormalMapUv).b; roughnessFactor=clamp(roughness*r_*${rm.toFixed(2)},.03,1.); }`)
      .replace('#include <metalnessmap_fragment>',kaca?`float metalnessFactor=metalness; { float r_=texture2D(normalMap,vNormalMapUv).b; metalnessFactor=mix(.72,metalness*.2,smoothstep(.15,.5,r_)); }`:'#include <metalnessmap_fragment>')
      ; if(anti) s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      #ifdef USE_MAP
      { float f_=texture2D(map,vMapUv*.0613+.31).g,g_=texture2D(map,vMapUv.yx*.0171+.77).g; diffuseColor.rgb*=clamp(.46+.30*f_/${anti.toFixed(3)}+.24*g_/${anti.toFixed(3)},.6,1.35); }
      #endif`); }; m.customProgramCacheKey=()=>'pbr'+kaca+rm+anti+(m.userData.k||''); return m; }
