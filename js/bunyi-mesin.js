// Perender suara mesin. Tiap silinder meletupkan gas menurut urutan nyalanya, lewat header, pipa, dan peredam.
// Hasilnya potongan berulang pada beberapa putaran mesin: knalpot saat digas, knalpot saat gas dilepas, dan ruang mesin.
// Angka karakter adalah perkiraan menurut jenis mesinnya, bukan rekaman mobil tertentu.
const TAU=Math.PI*2, clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const acak=s=>()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
// susunan: a = saat nyala dalam satu siklus 720 derajat, b = sisi pipa tiap silinder
export const SUSUN={
  i1:{n:'Satu silinder',a:[0],b:[0]}, i3:{n:'Tiga silinder segaris',a:[0,1/3,2/3],b:[0,0,0]}, i4:{n:'Empat silinder segaris',a:[0,.25,.5,.75],b:[0,0,0,0]},
  b4:{n:'Empat silinder boxer',a:[0,.25,.5,.75],b:[0,0,1,1]}, i6:{n:'Enam silinder segaris',a:[0,1/6,2/6,3/6,4/6,5/6],b:[0,0,0,0,0,0]},
  v6:{n:'V6',a:[0,1/6,2/6,3/6,4/6,5/6],b:[0,1,0,1,0,1]}, b6:{n:'Enam silinder boxer',a:[0,1/6,2/6,3/6,4/6,5/6],b:[0,1,0,1,0,1]},
  v8:{n:'V8',a:[0,1,2,3,4,5,6,7].map(i=>i/8),b:[0,1,1,0,1,0,0,1]}, v10:{n:'V10',a:[0,54,144,198,288,342,432,486,576,630].map(x=>x/720),b:[0,1,0,1,0,1,0,1,0,1]} };
// s susunan, L panjang pipa (m), sb selisih panjang header (m), rd batas nada peredam (Hz), sr serak, dg [Hz,dB] dengung, hs [Hz kotak udara, Hz manifold, kuat],
// kl ketukan katup, kt ketukan injektor atau diesel, gt goyangan antar siklus, kr keras, kb kedap kabin (Hz), si siulan turbo, gr dengung girboks, st motor starter (Hz)
const D={L:3.2,sb:.10,rd:950,sr:.10,dg:[118,3],hs:[210,640,.30],kl:.20,kt:0,gt:.07,kr:.8,kb:900,si:0,gr:.03,st:178,rt:1};
export const WATAK={
  pipit:{s:'i3',L:2.7,sb:.05,rd:900,sr:.12,dg:[96,4],hs:[190,560,.42],kl:.24,gt:.10,kr:.72,kb:1150,gr:.05,st:205},
  lincah:{s:'i3',L:2.5,sb:.08,rd:780,sr:.15,dg:[88,5],hs:[230,700,.36],kl:.30,gt:.13,kr:.70,kb:1300,gr:.06,st:215},
  rantau:{s:'i4',L:3.3,sb:.08,rd:820,dg:[112,3],hs:[200,610,.36],kl:.22,kr:.74,kb:1050,gr:.045},
  bahari:{s:'i4',L:3.0,sb:.10,rd:880,dg:[126,3],hs:[220,680,.38],kl:.20,kr:.74,kb:1000,gr:.045,st:186},
  antar:{s:'i4',L:2.3,sb:.16,rd:1150,sr:.22,dg:[140,5],hs:[260,760,.44],kl:.38,gt:.12,kr:.88,kb:1700,gr:.10,st:196},
  wisata:{s:'i4',L:3.6,sb:.05,rd:700,sr:.07,dg:[98,2],hs:[180,540,.28],kl:.14,kr:.66,kb:720,gr:.015},
  pesona:{s:'i4',L:3.8,sb:.04,rd:620,sr:.05,dg:[84,2],hs:[165,480,.24],kl:.10,kr:.62,kb:620,gr:.01,st:168},
  arjuna:{s:'i4',L:3.5,sb:.06,rd:980,sr:.13,dg:[92,4],hs:[170,520,.24],kl:.13,kt:.16,kr:.82,kb:700,si:.5,gr:.015,st:165},
  kelana:{s:'i4',L:3.5,sb:.07,rd:900,sr:.12,dg:[104,3],hs:[180,560,.26],kl:.13,kt:.18,kr:.78,kb:760,si:.55,gr:.015},
  dara:{s:'i4',L:3.2,sb:.08,rd:800,sr:.10,dg:[116,3],hs:[200,600,.26],kl:.16,kt:.20,kr:.73,kb:850,si:.45,gr:.02},
  cakra:{s:'i3',L:2.9,sb:.12,rd:1700,sr:.34,dg:[102,6],hs:[240,820,.46],kl:.18,kt:.18,gt:.09,kr:1.12,kb:1150,si:.8,gr:.05,st:190},
  layang:{s:'b4',L:3.0,sb:.42,rd:1300,sr:.20,dg:[86,5],hs:[215,740,.50],kl:.18,kt:.12,gt:.08,kr:.98,kb:1150,gr:.04,st:180},
  klasik:{s:'i4',L:2.8,sb:.20,rd:1250,sr:.30,dg:[78,6],hs:[290,880,.62],kl:.48,gt:.20,kr:.95,kb:1900,gr:.13,st:142,krb:1},
  mahkota:{s:'i6',L:3.7,sb:.03,rd:820,sr:.08,dg:[74,3],hs:[150,470,.22],kl:.07,kt:.10,gt:.04,kr:.78,kb:480,si:.4,gr:.006,st:158},
  badak:{s:'v6',L:3.5,sb:.13,rd:900,sr:.13,dg:[70,5],hs:[160,500,.34],kl:.18,gt:.08,kr:.88,kb:850,gr:.05,st:160},
  kerbau:{s:'v6',L:3.9,sb:.18,rd:1250,sr:.22,dg:[62,6],hs:[150,520,.34],kl:.16,kt:.16,gt:.08,kr:1.05,kb:850,si:.75,gr:.05,st:155},
  kilat:{s:'b6',L:1.9,sb:.05,rd:3300,sr:.32,dg:[205,5],hs:[330,1150,.75],kl:.26,gt:.05,kr:1.35,kb:2100,gr:.09,st:172,tgh:1},
  petir:{s:'v10',L:1.7,sb:.04,rd:4200,sr:.36,dg:[250,5],hs:[360,1300,.80],kl:.24,gt:.05,kr:1.45,kb:2300,gr:.08,st:176,tgh:1},
  komodo:{s:'i4',L:3.6,sb:.10,rd:620,sr:.12,dg:[82,4],hs:[150,430,.24],kl:.26,kt:.95,gt:.06,kr:.84,kb:950,si:.8,gr:.06,st:128,ds:1},
  banteng:{s:'i4',L:3.9,sb:.12,rd:700,sr:.15,dg:[90,4],hs:[165,460,.26],kl:.30,kt:1.15,gt:.07,kr:.88,kb:1150,si:1,gr:.08,st:132,ds:1},
  gajah:{s:'i4',L:2.6,sb:.14,rd:900,sr:.24,dg:[58,7],hs:[120,360,.34],kl:.42,kt:1.6,gt:.09,kr:1.18,kb:1700,si:1.25,gr:.16,st:104,ds:1},
  motor:{s:'i1',L:1.1,rd:1500,sr:.30,dg:[170,5],hs:[420,1100,.5],kl:.35,gt:.10,kr:.8}, v8:{s:'v8',L:3.2,sb:.24,rd:1500,sr:.22,dg:[72,6],hs:[170,560,.4],kl:.16,gt:.07,kr:1.1,kb:900} };
export const watak=(c,m)=>({...D,...(WATAK[c.id]||{s:c.cyl===3?'i3':c.cyl===6?'v6':c.cyl===10?'v10':'i4'}),...m});
// pilihan knalpot: rd pengali batas nada, kr pengali keras, sr tambahan serak, dg tambahan dengung (dB), L pengali panjang, let letupan, tj ketajaman logam
export const KNALPOT={
  '':{rd:1,kr:1,sr:0,dg:0,L:1,let:0,tj:0}, senyap:{rd:.62,kr:.62,sr:-.05,dg:-3,L:1.05,let:0,tj:0}, bulat:{rd:.85,kr:1.22,sr:0,dg:5,L:1.12,let:.1,tj:0},
  sport:{rd:1.75,kr:1.42,sr:.08,dg:2,L:.98,let:.25,tj:.1}, katup:{rd:2.3,kr:1.60,sr:.12,dg:2,L:.96,let:.45,tj:.15,kt:1}, titan:{rd:2.7,kr:1.55,sr:.10,dg:-1,L:.94,let:.35,tj:.65},
  balap:{rd:3.4,kr:1.95,sr:.18,dg:3,L:.88,let:.8,tj:.3}, lurus:{rd:5.5,kr:2.35,sr:.28,dg:4,L:.82,let:1,tj:.4} };
export const HEADER={'':{sb:1,sr:0},'421':{sb:.35,sr:.02},'41':{sb:.12,sr:.07},beda:{sb:2.6,sr:.04}};
// ---- penyaring
const biq=(t,f,q,g,sr)=>{ f=clamp(f,12,sr*.46); const w=TAU*f/sr,c=Math.cos(w),a=Math.sin(w)/(2*q),A=Math.pow(10,(g||0)/40); let b0,b1,b2,a0,a1,a2; if(t==='lp'){ b1=1-c; b0=b2=b1/2; a0=1+a; a1=-2*c; a2=1-a; } else if(t==='hp'){ b1=-1-c; b0=b2=-b1/2; a0=1+a; a1=-2*c; a2=1-a; } else if(t==='bp'){ b0=a; b1=0; b2=-a; a0=1+a; a1=-2*c; a2=1-a; } else { b0=1+a*A; b1=-2*c; b2=1-a*A; a0=1+a/A; a1=-2*c; a2=1-a/A; } b0/=a0; b1/=a0; b2/=a0; a1/=a0; a2/=a0; let x1=0,x2=0,y1=0,y2=0; return x=>{ const y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2; x2=x1; x1=x; y2=y1; y1=y; return y; }; };
export { biq, acak };
// satu potongan: bagian 'gas' | 'lepas' | 'ruang'
export function potong(w,k,h,rpm,bagian,sr,benih=1){ const S=SUSUN[w.s],n=S.a.length,f=rpm/120,siklus=Math.max(3,Math.round((rpm<1400?1.5:rpm<3500?1.0:.7)*f)),N=Math.round(sr*siklus/f),W=Math.min(N,Math.round(sr*.16)),o=new Float32Array(N),r=acak(benih*977+Math.round(rpm)),dph=siklus/N;
  const ri=new Float32Array(N); for(let i=0;i<N;i++) ri[i]=r()*2-1; const gt=w.gt*(rpm<1300?1.5:rpm<2500?1:.6); // beda kuat dan saat letupan tiap siklus
  const A=[],T=[]; for(let q=0;q<siklus;q++) for(let i=0;i<n;i++){ A.push(1+(r()-.5)*2*gt); T.push((r()-.5)*.012*gt/.07*(rpm<1500?1:.4)); } const tetap=S.a.map((_,i)=>1+((i*7919%13)/13-.5)*(.34+w.sb*.9)),tunda=S.a.map((_,i)=>w.sb*h.sb*((i*5+2)%n)/Math.max(1,n-1)/480*f);
  let pk=0;
  if(bagian!=='ruang'){ const gas=bagian==='gas',M=S.b.includes(1)?2:1,Lp=w.L*k.L,del=[Math.max(8,Math.round(2*Lp/500*sr)),Math.max(8,Math.round(2*Lp*1.035/500*sr))],bf=del.map(d=>new Float32Array(d)),ps=[0,0],lpz=[0,0],r0=gas?.50:.60,al=clamp(.42+.10*k.rd,.4,.75);
    const lebar=clamp(.013+f*.00042,.014,.040)*(w.ds?1.35:1),tepi=Math.exp(-1/(sr*.00035)); const fc=clamp(w.rd*1.35*k.rd*(gas?1:.72)*(.62+.38*Math.min(1,rpm/4500)),160,sr*.44); const L1=biq('lp',fc,.8,0,sr),L2=biq('lp',fc*1.25,.6,0,sr),P1=biq('pk',w.dg[0]/k.L,3.2,w.dg[1]+k.dg,sr),P2=biq('pk',w.dg[0]*2.9,2.2,(w.dg[1]+k.dg)*.55,sr),H1=biq('hp',34,.7,0,sr),B=biq('bp',clamp(620+k.rd*170,600,1500),.6,0,sr),HB=biq('lp',2600,.6,0,sr),J1=biq('bp',2350,9,0,sr),J2=biq('bp',3900,11,0,sr); const serak=Math.max(0,w.sr+k.sr+h.sr)*(gas?1:1.35),kuat=gas?1:.34,ra=Math.exp(-TAU*520/sr); let xr=0,yr=0,xt=0,yt=0;
    let s0=0,en=0; const hl=1-Math.exp(-1/(sr*.0022)); for(let t=-W;t<N;t++){ const m=(t+N)%N,cy=m*dph; const X=[0,0]; let al2=0; for(let i=0;i<n;i++){ let p=cy-S.a[i]-tunda[i]; let q=Math.floor(p); p-=q; q=(q+siklus)%siklus; const e=q*n+i; p-=T[e]+.008; if(p<0||p>.40) continue; const u=p/lebar; const a=A[e]*tetap[i]; const z=(u*Math.exp(1-u)*(gas?1:.8)-(u>1.2?.34*Math.exp(-(u-1.2)*.8)*(1-Math.exp(-(u-1.2)*2)):0)+.10*Math.sin(Math.PI*Math.min(1,p/.27))*(p<.27?1:0))*a; X[S.b[i]]+=z; al2+=Math.abs(z); }
      let y=0; for(let j=0;j<M;j++){ const b=bf[j],d=b[ps[j]]; lpz[j]+=al*(d-lpz[j]); let v=X[j]*kuat-r0*lpz[j]; v=v+.30*v*v*(gas?1:.4); v=v/(1+Math.abs(v)*.55); b[ps[j]]=v; ps[j]=(ps[j]+1)%b.length; y+=v+lpz[j]*.35; }
      en+=(Math.min(1.2,al2)-en)*hl; const hs=HB(B(ri[m]))*(.25+en)*serak*kuat*.85*(.35+.65*Math.min(1,rpm/3200)); s0=s0*tepi+y*(1-tepi); let v=L2(L1(y*.75+s0*.25))+hs*clamp(k.rd*.45,.25,1.3)*clamp(fc/2200,.3,1); v=P2(P1(v)); { const a=v; yr=ra*(yr+a-xr); xr=a; yt=ra*(yt+yr-xt); xt=yr; v=a*.16+yr*.9+yt*(.5+.35*Math.min(k.rd,4)); } if(k.tj) v+=(J1(v+hs*.5)*.9+J2(v+hs)*.8)*k.tj; v=H1(v); if(t>=0) o[t]=v; } }
  else { const [f1,f2,ku]=w.hs,R1=biq('bp',f1,1.1,0,sr),R2=biq('bp',f2,2.2,0,sr),R3=biq('bp',f2*2.3,2,0,sr),T1=biq('bp',3100,2.2,0,sr),T2=biq('bp',5600,2.5,0,sr),K=[850,1650,2700,4100].map((x,i)=>biq('bp',x,[5,6,6,5][i],0,sr)),B=biq('lp',2600,.6,0,sr),R4=biq('bp',118,1.6,0,sr),HX=biq('hp',f1*.8,.7,0,sr); const tp=1/(sr*.0011),ph=1/(sr*.0009); let ek=0,et=0; const kn=new Float32Array(siklus*n),sd=[]; for(let i=0;i<kn.length;i++) kn[i]=.55+r()*.9; const klp=[]; for(let i=0;i<n;i++){ klp.push([(S.a[i]+.62)%1,.8+((i*31)%7)*.06],[(S.a[i]+.30)%1,.6+((i*17)%5)*.07]); }
    for(let t=-W;t<N;t++){ const m=(t+N)%N,cy=m*dph,c0=cy-dph; let x=0; for(let i=0;i<n;i++){ let p=cy-S.a[i]-.52; p-=Math.floor(p); if(p<.22){ const u=p/.22; x-=Math.sin(Math.PI*u)*(1+.9*Math.sin(TAU*u*2.5))*(1-.4*u)*tetap[i]*A[(Math.floor(cy-S.a[i]-.52)+siklus*2)%siklus*n+i]; } let q=cy-S.a[i]; const e=Math.floor(q); if(w.kt&&Math.floor(c0-S.a[i])!==e) ek+=kn[((e+siklus)%siklus)*n+i]; }
      x=HX(x); for(const [a,g] of klp) if(Math.floor(cy-a)!==Math.floor(c0-a)) et+=g; ek*=1-ph; et*=1-tp; const z=ri[m]; let v=(R1(x)*.45+R2(x)*1.9+R3(x)*1.7)*ku; if(w.krb) v+=B(z)*Math.max(0,-x)*.10; const kt=w.kt*(w.ds?1:.5); if(kt){ const q=ek*(z*.22+.6); v+=(K[0](q)*(w.ds?1.5:.1)+K[1](q)*(w.ds?1.0:.2)+K[2](q)*.45+K[3](q)*.16)*kt*.42; if(w.ds) v+=R4(ek)*.5*kt; } const e=et*(z*.25+.5); v+=(T1(e)*.5+T2(e)*.15)*w.kl*.22; v+=B(z)*.0022*(1+w.kl); if(t>=0) o[t]=v; } }
  let s=0; for(const v of o) s+=v*v; s=Math.sqrt(s/N)||1; for(const v of o) pk=Math.max(pk,Math.abs(v)); const g=Math.min(.20/s,1.05/pk); for(let i=0;i<N;i++){ const v=o[i]*g,a=Math.abs(v); o[i]=a<.6?v:Math.sign(v)*(.6+.38*Math.tanh((a-.6)/.38)); } return o; }
// titik putaran untuk satu mobil; jarak antartitik sama secara nada
export const titik=(c)=>{ const a=c.idle*.92,b=c.red*1.03,n=clamp(Math.ceil(Math.log(b/a)/Math.log(1.42))+1,4,8); return Array.from({length:n},(_,i)=>a*Math.pow(b/a,i/(n-1))); };
export const SR=32000;
