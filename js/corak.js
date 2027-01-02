// Corak bodi: tiap corak adalah potongan GLSL kecil. p = titik di bodi (m), n = arah permukaan, q = kulit bodi yang dibentangkan
// (x sepanjang mobil, y dari ban ke tengah atap), s = 0 di hidung sampai 1 di belakang. Hasil: k = seberapa tertutup, w = warnanya.
import * as THREE from 'three';
const ALAT=`uniform vec3 cW; uniform vec4 cA,cH; varying vec3 vLok,nLok;
float hs_(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); } float h2_(vec2 p){ return hs_(vec3(p,7.3)); }
float ns_(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hs_(i),hs_(i+vec3(1,0,0)),f.x),mix(hs_(i+vec3(0,1,0)),hs_(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs_(i+vec3(0,0,1)),hs_(i+vec3(1,0,1)),f.x),mix(hs_(i+vec3(0,1,1)),hs_(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb_(vec3 p){ return ns_(p)*.55+ns_(p*2.1+3.1)*.28+ns_(p*4.3+7.7)*.17; }
float tp_(float d){ float f=fwidth(d)*.75+1e-5; return smoothstep(-f,f,d); } // tepi halus: 1 bila d > 0
float pita_(float d,float l){ return tp_(l-abs(d)); } vec3 tua_(vec3 c,float t){ return c*t; } vec3 muda_(vec3 c,float t){ return mix(c,vec3(.86,.84,.78),t); }
float kawung(vec2 p){ vec2 f=abs(fract(p)-.5); f=vec2(f.x+f.y,abs(f.x-f.y)); float a=length((f-vec2(.5,0.))*vec2(1.,2.1)); return smoothstep(.40,.36,a)*smoothstep(.10,.15,a); }
vec3 karbon(vec3 p){ vec2 q=(p.xz+vec2(0.,p.y))*105.; /* anyaman kepar 2x2 */ vec2 i=floor(q); float a=mod(i.x+i.y,4.); vec2 g=fract(q); float t=a<2.?g.x:g.y,k=clamp(1.6-fwidth(q.x)*2.2-fwidth(q.y)*1.1,0.,1.); float b=(a<2.?.030:.105)*(.55+.45*smoothstep(0.,.35,t)*smoothstep(1.,.65,t)); return vec3(mix(.040,b*.72,k))*vec3(.96,1.,1.05); }
`;
// warna bawaan saat pemain belum memilih warna corak
const BAWAAN={api:'#e2410d',mega:'#1c4fa0',parang:'#6d3f1d',batik:'#6d3f1d',camo:'#55603a',digital:'#5b6552',zebra:'#0e0f11',macan:'#16110c',retro:'#d9641a',kilat:'#f0c419',gunung:'#25506e',segi:'#1f6fd0',kristal:'#1f6fd0',galaksi:'#7b3fd0',leleh:'#d3266b',karat:'#7a3b18',bendera:'#c8102e',catur:'#101113',miring:'#c21f1a',tribal:'#0f1012',ombak:'#1795b8'};
const ISI={
 garis:'k=tp_(ax-.072)*tp_(.243-ax)*step(.24,p.y);',
 samping:'float y_=p.y/H; k=step(hw*.72,ax)*(tp_(y_-.237)*tp_(.313-y_)+tp_(y_-.328)*tp_(.341-y_))*(1.-step(L*.47,abs(p.z)));',
 atap:'k=tp_(p.y-H*.80);',
 kap:'float h=mix(cH.x,cH.y,clamp((p.z-cH.z)/(cH.w-cH.z),0.,1.)); k=step(h,p.y)*step(ax,hw*.84)*step(p.z,cH.w); w=karbon(p);',
 gradasi:'k=smoothstep(.22,.92,s+(hs_(floor(p*230.))-.5)*.05);',
 batik:'k=max(kawung(vec2(p.z,p.y)*5.2)*step(hw*.70,ax)*step(p.y,H*.62),kawung(vec2(p.x,p.z)*5.2)*step(ax,hw*.70)*step(H*.5,p.y))*smoothstep(.32,.62,s);',
 karbon:'k=1.; w=karbon(p);',
 // lidah api dari hidung: lidah panjang dan pendek bergantian, kuning di pangkal, bergaris tepi
 api:'float a=q.y*8.5+sin(q.x*3.1)*.75+.3*sin(q.x*7.+q.y*3.),l=pow(.5+.5*cos(a*2.),1.7),j=.17+(.17+.27*(.5+.5*sin(floor(a/3.1416+.5)*2.4)))*l; float d=j-s; k=tp_(d+.012); w=mix(vec3(.95,.62,.04),cW,smoothstep(.16,.0,d)); w=mix(w,vec3(.02),1.-tp_(d));',
 // bilah melengkung berujung runcing di sepanjang sisi
 tribal:'for(int i=0;i<5;i++){ float f=float(i),a0=.10+f*.145,a1=a0+.42,t=clamp((s-a0)/(a1-a0),0.,1.),y=H*(.36+.05*sin(f*2.1))+H*.13*sin(t*4.6+f*1.7)*(1.-t*.3),b=H*.060*pow(sin(3.1416*pow(t,.55)),1.3); k=max(k,tp_(b-abs(q.y-y))*step(a0,s)*step(s,a1)); float t2=clamp((s-a0-.05)/.22,0.,1.),y2=y+H*.10*t2*t2+H*.03; k=max(k,tp_(H*.028*(1.-t2)*step(.001,t2)-abs(q.y-y2))*step(s,a0+.27)); } float m=clamp(1.-ax/(hw*.62),0.,1.); k=max(k,step(H*.55,p.y)*tp_(.10*m*(1.-smoothstep(.05,.34,s))-abs(ax-hw*.34-.10*sin(s*16.))));',
 camo:'float a=fb_(p*2.3),b=fb_(p*2.3+11.),c=fb_(p*2.9+23.); k=1.; w=muda_(cW,.34); w=mix(w,cW,tp_(a-.50)); w=mix(w,tua_(cW,.42),tp_(b-.56)); w=mix(w,tua_(cW,.13),tp_(c-.63));',
 digital:'vec3 g=floor(p*17.)/17.,u=floor(p*34.)/34.; float a=fb_(g*2.3+.3)+(hs_(u*91.)-.5)*.10,b=fb_(g*2.6+13.)+(hs_(u*53.)-.5)*.10; k=1.; w=muda_(cW,.40); w=mix(w,cW,step(.49,a)); w=mix(w,tua_(cW,.35),step(.56,b)); w=mix(w,tua_(cW,.10),step(.65,a));',
 zebra:'float a=sin(q.x*13.+6.5*ns_(vec3(q*1.7,1.))+2.4*sin(q.y*2.2)); k=tp_(a-.05-.35*smoothstep(.25,.0,p.y/H));',
 macan:'float a=abs(sin(q.x*9.5+4.6*ns_(vec3(q*2.1,4.))+q.y*1.2)),t=smoothstep(.16,.95,q.y/(H+hw*.5)); k=tp_(.10+.42*t*(.55+.75*ns_(vec3(q.x*6.,q.y*2.6,2.)))-a)*step(.18,p.y);',
 // tiga garis gaya 1970-an yang naik di belakang
 retro:'float y=q.y-H*.40-H*.34*smoothstep(.52,.92,s),b=H*.052; float a=tp_(y+b*1.5)*tp_(-y-b*.56),c=pita_(y,b*.46),d=tp_(y-b*.56)*tp_(b*1.5-y); k=max(a,max(c,d)); w=a>.5?tua_(cW,.34):c>.5?cW:vec3(.86,.55,.16); ',
 catur:'vec2 g=q*9.; float c=step(.5,fract((floor(g.x)+floor(g.y))*.5)); float sisi=step(hw*.70,ax)*tp_(p.y-H*.30)*tp_(H*.30+.222-p.y),a=step(ax,.222)*step(H*.5,p.y); vec2 r=floor(vec2(p.x,p.z)*9.); k=max(sisi*c,a*step(.5,fract((r.x+r.y)*.5)));',
 miring:'float d=s*L+q.y*.9-L*.52-H*.34; k=max(tp_(d),tp_(d+.17)*tp_(-.11-d));',
 segi:'vec2 g=q*7.5; g.x*=1.1547; vec2 r=vec2(1.,1.7320508),a=mod(g,r)-r*.5,b=mod(g-r*.5,r)-r*.5,c=dot(a,a)<dot(b,b)?a:b,i=g-c; float d=.5-max(abs(c.x),dot(abs(c),vec2(.5,.8660254))),t=smoothstep(.22,1.,i.x/8.66/L+.5),v=h2_(floor(i*4.+.5)); k=step(v,t*1.25)*tp_(d-.045); w=mix(tua_(cW,.45),muda_(cW,.22),h2_(floor(i*4.+.5)+5.));',
 // bidang-bidang segitiga seperti kristal
 kristal:'vec2 g=q*3.4; g.x+=g.y*.5; vec2 i=floor(g),f=fract(g); float u=step(1.,f.x+f.y),v=h2_(i*2.+u); k=1.; w=mix(tua_(cW,.16),muda_(cW,.38),v*v*.75+.25*s); w=mix(w,tua_(cW,.10),.5*(1.-tp_(min(min(min(f.x,f.y),min(1.-f.x,1.-f.y)),abs(1.-f.x-f.y))-.018)));',
 kilat:'float d=9.,y0=H*.50; vec2 a=vec2(.16,.02); for(int i=1;i<8;i++){ float f=float(i); vec2 b=vec2(.16+f*.105+(mod(f,2.)>.5?.045:-.045),(mod(f,2.)>.5?-.085:.075)*(1.-f*.06)+f*.012),A=vec2(a.x*L,a.y*H*1.3+y0),B=vec2(b.x*L,b.y*H*1.3+y0),e=B-A,r=vec2(s*L,q.y)-A; float t=clamp(dot(r,e)/dot(e,e),0.,1.); d=min(d,length(r-e*t)-H*.034*(1.08-(f-1.+t)/7.)); a=b; } k=step(hw*.45,ax)*tp_(.020-d); w=mix(vec3(.02),mix(cW,vec3(.9),.35*tp_(-.012-d)),tp_(-d));',
 // punggung gunung berlapis di bagian bawah bodi
 gunung:'for(int i=0;i<4;i++){ float f=float(i),r=H*(.66-.125*f)+(.5-abs(fract(q.x*(.55+.12*f)+f*.37)-.5)*1.1)*H*.13+(fb_(vec3(q.x*3.2,f*9.,1.))-.5)*H*.16; float a=tp_(r-q.y)*step(p.y,H*.95); k=max(k,a); w=mix(w,mix(muda_(cW,.52),tua_(cW,.28),f/3.),a); }',
 ombak:'for(int i=0;i<4;i++){ float f=float(i),r=H*(.60-.115*f)+H*.055*sin(q.x*(3.2+f*.35)+f*1.9)+H*.020*sin(q.x*9.+f); float a=tp_(r-q.y); k=max(k,a); w=mix(w,mix(muda_(cW,.55),tua_(cW,.45),f/3.),a); w=mix(w,vec3(.86,.9,.9),a*tp_(.011-(r-q.y))); }',
 galaksi:'float a=fb_(p*1.3+2.),b=fb_(p*2.4+a*2.+9.); k=1.; w=mix(vec3(.006,.008,.022),cW,smoothstep(.42,.78,a)*.85); w=mix(w,vec3(.10,.42,.62),smoothstep(.52,.80,b)*.6); vec3 g=p*34.,i=floor(g); float h=hs_(i); w+=vec3(.9,.95,1.)*step(.955,h)*smoothstep(.34,.02,length(fract(g)-.5-(vec3(hs_(i+1.),hs_(i+2.),hs_(i+3.))-.5)*.5))*(.4+h*.6);',
 // cat yang meleleh dari atap
 leleh:'float c=q.x*7.5,i=floor(c),f=fract(c)-.5,l=H*(.10+.34*h2_(vec2(i,3.))),y0=H*.69,t=y0-l+.045; float a=tp_(q.y-y0+.03*sin(q.x*9.)),b=tp_(.30-abs(f))*step(t,q.y),d=tp_(.30-length(vec2(f,(q.y-t)*7.5))); float e=tp_(q.y-y0+.045-.11*abs(abs(f)-.30)*step(.30,abs(f))*4.); k=max(max(a,e),max(b,d)); ',
 karat:'float a=fb_(p*3.1),b=fb_(p*11.+4.),t=smoothstep(.75,.12,p.y/H)*.30+smoothstep(.02,.0,abs(ax-hw*.93))*.03; float d=a+b*.22+t; k=smoothstep(.60,.70,d); w=mix(tua_(cW,.45),vec3(.42,.19,.07),b); w=mix(w,tua_(cW,.18),smoothstep(.62,.75,ns_(p*38.))); k=max(k,.35*smoothstep(.5,.6,d)*ns_(p*60.));',
 // mega mendung: awan berlapis dari tua ke muda
 mega:'vec2 g=q*vec2(1.9,3.0); float d=9.; vec2 i0=floor(g); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 i=i0+vec2(x,y),o=i+.5+vec2(mod(i.y,2.)*.5-.25,0.)+(vec2(h2_(i),h2_(i+9.))-.5)*.35-g; for(int m=0;m<3;m++){ float f=float(m)-1.; d=min(d,length((o+vec2(f*.30,abs(f)*-.10))*vec2(1.,1.25))-(.33-.09*abs(f))); } } float t=clamp(-d/.21,0.,1.),c=floor(t*4.+.999)/4.; k=1.; w=mix(tua_(cW,.55),mix(vec3(.84,.87,.90),cW,clamp((c-.25)/.75,0.,1.)),tp_(-d)); ',
 parang:'vec2 g=mat2(.7071,-.7071,.7071,.7071)*q*6.; float b=fract(g.x*.5),i=floor(g.x*.5),y=g.y+.28*sin(b*6.2832)+i*.5,v=fract(y*.8); float a=tp_(.40-abs(b-.5))*tp_(.30-abs(v-.5)+.10*sin(b*6.2832)),c=pita_(b-.5,.5)*tp_(abs(b-.5)-.455),d=tp_(.085-length(vec2((b-.5)*1.3,fract(v+.5)-.5))); k=max(max(a*(1.-d),c),0.)*smoothstep(.20,.48,s);',
 bendera:'float y=q.y-H*.46-H*.055*sin(s*9.+.6)-H*.16*smoothstep(.45,1.,s),b=H*.085*smoothstep(.10,.42,s); float a=tp_(y)*tp_(b-y),c=tp_(-y)*tp_(b+y); k=max(a,c); w=a>.5?cW:vec3(.86);'};
export const CORAK=[['','Polos'],['garis','Garis balap'],['samping','Garis samping'],['retro','Garis retro'],['miring','Potong miring'],['atap','Atap dua warna'],['gradasi','Gradasi'],['bendera','Merah putih'],['catur','Kotak balap'],['api','Lidah api'],['tribal','Tribal'],['kilat','Petir'],['batik','Batik kawung'],['parang','Batik parang'],['mega','Mega mendung'],['gunung','Gunung'],['ombak','Ombak'],['camo','Loreng'],['digital','Loreng digital'],['zebra','Zebra'],['macan','Harimau'],['segi','Segi enam'],['kristal','Kristal'],['galaksi','Galaksi'],['leleh','Cat meleleh'],['karat','Karat'],['kap','Kap karbon'],['karbon','Karbon penuh']];
export const berwarna=k=>!!k&&!/^(kap|karbon)$/.test(k);
const UC=new WeakMap(); // nilai warna dan ukuran tetap satu benda per bahan: three.js memakai ulang program lama tanpa memasang nilai baru
// P bahan cat, S permukaan bodi (modif.js)
export function pasangCorak(P,c,m,S){ const isi=ISI[m.corak]; if(!isi) return; const old=P.onBeforeCompile,ck=P.customProgramCacheKey?.()||'',hw=c.W/2,truk=c.shape==='truck',H4=new THREE.Vector4(0,0,0,0);
  if(m.corak==='kap'){ if(!S) return; const za=S.zf-c.R*.4,y0=S.atas(0,za)??c.H*.6,y1=S.atas(0,S.zf+c.R*.6)??c.H*.65; let kaca=S.zf+c.R; for(let z=S.zf;z<0;z+=.03){ const y=S.atas(0,z); if(y>c.H*.60+.16&&y>y1+.10){ kaca=z; break; } } H4.set(y0-.13,y1-.09,za,kaca-.05); }
  let u=UC.get(P); if(!u) UC.set(P,u={cW:{value:new THREE.Color()},cA:{value:new THREE.Vector4()},cH:{value:new THREE.Vector4()}}); u.cW.value.set(m.warna2||BAWAAN[m.corak]||'#121416'); u.cA.value.set(hw,c.H,c.L,truk?.34:1); u.cH.value.copy(H4);
  P.onBeforeCompile=(s,r)=>{ old?.call(P,s,r); Object.assign(s.uniforms,u); s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLok,nLok;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLok=position; nLok=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+ALAT).replace('#include <color_fragment>',`#include <color_fragment>
{ vec3 p=vLok,w=cW; float ax=abs(p.x),hw=cA.x,H=cA.y,L=cA.z,s=(p.z/L+.5)/cA.w,k=0.; vec3 n=abs(normalize(nLok)); vec2 q=vec2(p.z+L*.5,p.y+max(0.,hw-ax)*smoothstep(.15,.45,n.y+n.z*.0)); q=mix(q,vec2(p.z+L*.5-sign(p.z)*(hw-ax),p.y),smoothstep(.55,.85,n.z)); ${isi} diffuseColor.rgb=mix(diffuseColor.rgb,w*vColor.rgb,clamp(k,0.,1.)); }`); };
  P.customProgramCacheKey=()=>ck+'corak2'+m.corak; P.needsUpdate=true; }
