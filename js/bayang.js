// Bayangan matahari dua tingkat. Peta dekat (1,3 cm per titik) untuk mobil, motor, dan orang di sekitar kamera; peta jauh untuk gedung dan pohon.
// Tepi bayangan melebar menurut jarak bendanya, seperti matahari asli yang lebarnya setengah derajat.
import * as THREE from 'three';
const C=THREE.ShaderChunk, RENTANG=410, SISI=13;
if(!C.bayangSiap){ C.bayangSiap='';
  C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.replace(/#endif\s*$/,`
	#if NUM_DIR_LIGHT_SHADOWS > 1
	float bdZ(sampler2D m,vec2 u){ return unpackRGBAToDepth(textureLod(m,u,0.)); }
	float bdL(sampler2D m,vec2 u,vec2 n,float z){ vec2 q=u*n-.5,f=fract(q),b=(floor(q)+.5)/n,e=1./n; return mix(mix(step(z,bdZ(m,b)),step(z,bdZ(m,b+vec2(e.x,0.))),f.x),mix(step(z,bdZ(m,b+vec2(0.,e.y))),step(z,bdZ(m,b+e)),f.x),f.y); }
	float bayangJauh(){ vec4 c=vDirectionalShadowCoord[0]; vec2 e=abs(c.xy/c.w-.5); return mix(getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,1.,directionalLightShadows[0].shadowBias,1.,c),1.,smoothstep(.43,.5,max(e.x,e.y))); }
	float bayang(){ vec4 c=vDirectionalShadowCoord[1]; vec3 p=c.xyz/c.w; vec2 a=abs(p.xy-.5); float k=p.z>1.?0.:smoothstep(.5,.45,max(a.x,a.y)),s=1.,g=1.,d=0.,w=0.; if(k>0.){
		vec2 n=directionalLightShadows[1].shadowMapSize,e=1./n; float z=p.z+directionalLightShadows[1].shadowBias;
		for(int i=0;i<9;i++){ float r=i==0?0.:i<5?3.5:10.,t=float(i)*1.5707963+(i>4?.785:0.); float q=bdZ(directionalShadowMap[1],p.xy+vec2(cos(t),sin(t))*r*e); if(q<z){ d+=z-q; w+=1.; } }
		d=w>0.?d/w*${RENTANG}.:0.; g=smoothstep(3.5,12.,d);
		if(w>0.&&g<1.){ float r=clamp(d*.0093*n.x/${SISI*2}.*.75,.8,2.6); s=0.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) s+=bdL(directionalShadowMap[1],p.xy+vec2(i,j)*r*e,n,z)*(i==0?2.:1.)*(j==0?2.:1.); s/=16.; }
		g=max(g,1.-k); if(w<=0.) g=max(g,.5); }
		return g>0.?mix(s,min(bayangJauh(),mix(1.,s,step(d,12.))),g):s; }
	#endif
#endif
`);
  const a='#pragma unroll_loop_start\n\tfor ( int i = 0; i < NUM_DIR_LIGHTS; i ++ )',L=C.lights_fragment_begin,i=L.indexOf(a),z='#pragma unroll_loop_end',j=L.indexOf(z,i)+z.length;
  if(i>0) C.lights_fragment_begin=L.slice(0,i)+`#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
	directionalLight=directionalLights[0]; getDirectionalLightInfo(directionalLight,directLight);
	if(receiveShadow) directLight.color*=bayang()*smoothstep(-.02,.05,dot(geometryNormal,directLight.direction));
	RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
	#else
	`+L.slice(i,j)+'\n\t#endif'+L.slice(j); else console.warn('bayang: cahaya bawaan three berubah'); }
const X=new THREE.Vector3(),Y=new THREE.Vector3(),Q=new THREE.Vector3(),U=new THREE.Vector3(0,1,0);
// geser per titik penuh supaya tepi bayangan tidak bergetar saat mobil berjalan
const kunci=(L,sd,x,y,z,s)=>{ X.crossVectors(U,sd).normalize(); Y.crossVectors(sd,X); Q.set(x,y,z); const a=Q.dot(X),b=Q.dot(Y),c=Q.dot(sd); Q.copy(X).multiplyScalar(Math.round(a/s)*s).addScaledVector(Y,Math.round(b/s)*s).addScaledVector(sd,c); L.target.position.copy(Q); L.position.copy(Q).addScaledVector(sd,220); L.target.updateMatrixWorld(); L.updateMatrixWorld(); };
export class Bayang{
  constructor(W){ this.W=W; const S=W.sun.shadow,e=this.e=W.q>1?70:48; S.mapSize.setScalar(W.q>1?2048:1024); Object.assign(S.camera,{left:-e,right:e,top:e,bottom:-e,near:10,far:10+RENTANG}); S.bias=-.0003; S.normalBias=.07; if(W.q<1) return;
    const n=this.n=new THREE.DirectionalLight('#fff',0),s=n.shadow; s.mapSize.setScalar(W.q>1?2048:1024); Object.assign(s.camera,{left:-SISI,right:SISI,top:SISI,bottom:-SISI,near:10,far:10+RENTANG}); s.bias=-.00004; s.normalBias=W.q>1?.018:.034; n.castShadow=true; W.scene.add(n,n.target); }
  // cam posisi kamera, mobil posisi mobil; peta dekat mencakup kamera sampai sekitar 20 m ke depan
  // kamera udara melihat daerah yang lebih luas, jadi peta bayangan jauh ikut dilebarkan
  lebar(r){ const d=this.W.q>1?70:48,e=r?Math.max(d,Math.round(r/20)*20):d; if(e===this.e) return; this.e=e; const C=this.W.sun.shadow.camera; Object.assign(C,{left:-e,right:e,top:e,bottom:-e}); C.updateProjectionMatrix(); this.k=0; }
  update(cam,mobil,sd,arah){ if(Math.abs(cam.x-mobil.x)+Math.abs(cam.y-mobil.y)+Math.abs(cam.z-mobil.z)>45){ cam={x:mobil.x-5.5,y:mobil.y,z:mobil.z-5.5}; arah={x:1,z:1}; } const J=this.W.sun.shadow; J.autoUpdate=false; if((this.k=((this.k|0)+1)%2)||!J.map) J.needsUpdate=true; /* peta jauh cukup digambar dua bingkai sekali */ kunci(this.W.sun,sd,mobil.x,mobil.y,mobil.z,2*this.e/this.W.sun.shadow.mapSize.x); const n=this.n; if(!n) return; if(n.castShadow!==this.W.sun.castShadow) n.castShadow=this.W.sun.castShadow; let ax=arah?.x??mobil.x-cam.x,az=arah?.z??mobil.z-cam.z; const l=Math.hypot(ax,az)||1; kunci(n,sd,cam.x+ax/l*8.5,mobil.y,cam.z+az/l*8.5,2*SISI/n.shadow.mapSize.x); }
}
