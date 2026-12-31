// Langit fisik model Nishita: hamburan Rayleigh, Mie, dan serapan ozon dihitung sepanjang garis pandang,
// ditambah posisi matahari dan bulan sebenarnya, serta cuaca asli atau perkiraan musim. Tanpa three.js.
const RG=6360e3,RT=6420e3,HR=8000,HM=1200,BR=[5.802e-6,13.558e-6,33.1e-6],BM=3.996e-6,BE=4.44e-6,BO=[.65e-6,1.881e-6,.085e-6];
const rad=Math.PI/180,clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const LW=128,LH=64;
// kedalaman optik ke tepi atmosfer: tabel ketinggian x sudut
const NH=48,NC=128; let OT; const ozon=h=>Math.max(0,1-Math.abs(h-25e3)/15e3);
function tabel(){ if(OT) return OT; OT=new Float32Array(NH*NC*3); for(let i=0;i<NH;i++){ const h=(i/(NH-1))**2*60e3,r=RG+h; for(let j=0;j<NC;j++){ const c=sudut(j),b=r*c,d=b*b-r*r+RT*RT,q=(i*NC+j)*3; const g=b*b-r*r+RG*RG; if(c<0&&g>0){ OT[q]=OT[q+1]=OT[q+2]=1e9; continue; } const L=-b+Math.sqrt(d),N=40; let R=0,M=0,O=0; for(let k=0;k<N;k++){ const t0=(k/N)**2*L,t1=((k+1)/N)**2*L,t=(t0+t1)/2,H=Math.sqrt(r*r+t*t+2*r*t*c)-RG,dt=t1-t0; R+=Math.exp(-H/HR)*dt; M+=Math.exp(-H/HM)*dt; O+=ozon(H)*dt; } OT[q]=R; OT[q+1]=M; OT[q+2]=O; } } return OT; }
const sudut=j=>{ const u=j/(NC-1)*2-1; return Math.sign(u)*u*u; };
function od(h,c,o){ const T=tabel(),a=clamp(Math.sqrt(Math.max(0,h)/60e3)*(NH-1),0,NH-1.001),b=clamp((Math.sign(c)*Math.sqrt(Math.abs(c))+1)/2*(NC-1),0,NC-1.001),i=a|0,j=b|0,f=a-i,g=b-j,q=(i*NC+j)*3; for(let k=0;k<3;k++) o[k]=(T[q+k]*(1-g)+T[q+3+k]*g)*(1-f)+(T[q+NC*3+k]*(1-g)+T[q+NC*3+3+k]*g)*f; return o; }
const O1=[0,0,0];
// warna cahaya matahari setelah menembus atmosfer; mi = kekeruhan udara
export function matahari(el,mi=1){ od(20,Math.sin(el*rad),O1); return BR.map((b,k)=>Math.exp(-(b*O1[0]+BE*mi*O1[1]+BO[k]*O1[2]))); }
// tabel pancaran langit: u = akar(sudut dari azimut matahari / 180 derajat), v = akar(ketinggian / 90 derajat)
export function nishita(el,mi=1,out=new Float32Array(LW*LH*4)){ const sy=Math.sin(el*rad),sx=Math.cos(el*rad),N=22,o=[0,0,0],r0=RG+20,g=.76; for(let y=0;y<LH;y++){ const e=((y+.02)/(LH-1))**2*Math.PI/2,vy=Math.sin(e),vh=Math.cos(e),b=r0*vy,L=-b+Math.sqrt(b*b-r0*r0+RT*RT); const S=[]; { let R=0,M=0,O=0; for(let k=0;k<N;k++){ const t0=(k/N)**2.2*L,t1=((k+1)/N)**2.2*L,t=(t0+t1)/2,dt=t1-t0,rr=Math.sqrt(r0*r0+t*t+2*r0*t*vy),h=rr-RG,dR=Math.exp(-h/HR)*dt,dM=Math.exp(-h/HM)*dt*mi,dO=ozon(h)*dt; S.push([t,h,rr,dR,dM,R+dR/2,M+dM/2,O+dO/2]); R+=dR;M+=dM;O+=dO; } }
    for(let x=0;x<LW;x++){ const az=(x/(LW-1))**2*Math.PI,mu=vh*Math.cos(az)*sx+vy*sy,pR=3/(16*Math.PI)*(1+mu*mu),pM=3/(8*Math.PI)*(1-g*g)*(1+mu*mu)/((2+g*g)*Math.pow(1+g*g-2*g*mu,1.5)); let c0=0,c1=0,c2=0; for(const [t,h,rr,dR,dM,R,M,O] of S){ const px=t*vh*Math.cos(az),py=r0+t*vy,cs=(px*sx+py*sy)/rr; od(h,cs,o); if(o[0]>1e8) continue; const m=BE*(M+o[1]*mi); // hamburan ganda didekati dengan suku merata
        const f=k=>{ const T=Math.exp(-(BR[k]*(R+o[0])+m+BO[k]*(O+o[2]))),T2=Math.exp(-(BR[k]*(R+o[0]*.55)+m*.5+BO[k]*(O+o[2]*.8))); return BR[k]*dR*(T*pR+T2*.018)+BM*dM*(T*pM+T2*.022); }; c0+=f(0);c1+=f(1);c2+=f(2); } const q=(y*LW+x)*4; out[q]=c0*20;out[q+1]=c1*20;out[q+2]=c2*20;out[q+3]=1; } } return out; }
// contoh tabel untuk warna kabut dan cahaya sekitar
export function contoh(T,az,el){ const x=Math.sqrt(clamp(Math.abs(az)/180,0,1))*(LW-1),y=Math.sqrt(clamp(el/90,0,1))*(LH-1),q=(Math.round(y)*LW+Math.round(x))*4; return [T[q],T[q+1],T[q+2]]; }

// ---- posisi benda langit (rumus ringkas, galat di bawah satu derajat)
const hari=d=>d.valueOf()/864e5-.5+2440588-2451545,EC=rad*23.4397;
const azel=(H,ph,dc)=>({az:(Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(ph)-Math.tan(dc)*Math.cos(ph))/rad+180+360)%360,el:Math.asin(Math.sin(ph)*Math.sin(dc)+Math.cos(ph)*Math.cos(dc)*Math.cos(H))/rad});
const ekliptika=(l,b)=>({ra:Math.atan2(Math.sin(l)*Math.cos(EC)-Math.tan(b)*Math.sin(EC),Math.cos(l)),dc:Math.asin(Math.sin(b)*Math.cos(EC)+Math.cos(b)*Math.sin(EC)*Math.sin(l))});
export function benda(date,lat,lon){ const d=hari(date),ph=lat*rad,th=rad*(280.16+360.9856235*d)+lon*rad,M=rad*(357.5291+.98560028*d),L=M+rad*(1.9148*Math.sin(M)+.02*Math.sin(2*M)+.0003*Math.sin(3*M))+rad*102.9372+Math.PI,s=ekliptika(L,0),S=azel(th-s.ra,ph,s.dc); const l0=rad*(218.316+13.176396*d),mm=rad*(134.963+13.064993*d),F=rad*(93.272+13.22935*d),l=l0+rad*6.289*Math.sin(mm),b=rad*5.128*Math.sin(F),m=ekliptika(l,b),B=azel(th-m.ra,ph,m.dc); const fasa=(1-Math.cos(l-L))/2,umur=((l-L)/(2*Math.PI)%1+1)%1; return {matahari:S,bulan:{...B,fasa,umur}}; }

// ---- waktu dan cuaca di tiap daerah
export const TEMPAT={jakarta:['Jakarta',-6.19,106.82,7,'WIB'],yogya:['Yogyakarta',-7.796,110.371,7,'WIB'],bandung:['Bandung',-6.904,107.615,7,'WIB'],puncak:['Cisarua, Puncak, Bogor',-6.708,106.99,7,'WIB'],ubud:['Ubud, Bali',-8.478,115.268,8,'WITA']};
export const tempat=id=>TEMPAT[id]||TEMPAT.jakarta;
export function jam(id,d=new Date()){ const t=tempat(id),x=new Date(d.valueOf()+t[3]*36e5); return {h:x.getUTCHours(),m:x.getUTCMinutes(),bln:x.getUTCMonth(),tgl:x.getUTCDate(),hari:['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][x.getUTCDay()],nama:['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'][x.getUTCMonth()],z:t[4],s:Math.floor(x.valueOf()/108e5)}; }
// perkiraan kasar jumlah hari hujan per bulan; dipakai hanya bila cuaca asli belum diambil
const HJ={jakarta:[18,17,14,11,8,6,5,4,4,8,12,15],yogya:[19,17,17,12,7,4,3,2,3,9,15,18],bandung:[20,19,21,18,12,8,6,5,8,14,20,21],puncak:[24,23,24,20,14,10,8,7,11,17,22,23],ubud:[18,16,13,9,7,6,6,5,6,9,12,16]};
export function musim(id,d=new Date()){ const j=jam(id,d),p=(HJ[id]||HJ.jakarta)[j.bln]/30; let x=Math.sin(j.s*12.9898+id.length*78.233)*43758.5453; x-=Math.floor(x); const sore=j.h>=12&&j.h<21?1.25:.45,hujan=p*sore*.62; const w=x<hujan?'hujan':x<hujan+p*.35?'mendung':x<hujan+p*.35+.34?'berawan':id==='puncak'&&(j.h<7||j.h>17)&&x>.8?'kabut':'cerah'; return {w,asal:'musim'}; }
const KW=['cerah','berawan','mendung','hujan','kabut'];
// cuaca asli lewat Claude dengan pencarian web; hasil disimpan 45 menit
export async function cuacaWeb(sample,id){ const j=jam(id),t=tempat(id); const v=await sample.json(`Cari di web cuaca SAAT INI di ${t[0]}, Indonesia (waktu setempat ${j.hari} ${j.tgl} ${j.nama} pukul ${String(j.h).padStart(2,'0')}.${String(j.m).padStart(2,'0')} ${t[4]}). Utamakan BMKG, lalu situs cuaca lain. Balas hanya JSON: {"kondisi":"cerah|berawan|mendung|hujan|kabut","suhu":angka Celsius atau null,"angin":angka km/jam atau null,"jam":"jam data HH.MM atau null","sumber":"nama situs","url":"https://...","yakin":true bila datanya untuk hari ini, false bila tidak}. Jangan mengarang; bila tidak menemukan data hari ini isi "yakin":false.`,{webSearch:true,cache:false}); if(!v||!v.yakin||!KW.includes(v.kondisi)) return null; const n=x=>typeof x==='number'&&isFinite(x)?x:null; return {w:v.kondisi,suhu:n(v.suhu),angin:n(v.angin),jam:typeof v.jam==='string'?v.jam.slice(0,8):null,sumber:String(v.sumber||'').slice(0,40),url:/^https:\/\//.test(v.url||'')?v.url:null,asal:'web',t:Date.now()}; }

// cuaca asli tanpa kunci dari Open-Meteo, dipakai saat game berjalan di situs sendiri; yang dikirim hanya koordinat kota
export async function cuacaBuka(id){ const t=tempat(id),r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${t[1]}&longitude=${t[2]}&current=temperature_2m,weather_code,wind_speed_10m`); if(!r.ok) throw Error('cuaca '+r.status); const c=(await r.json()).current,k=c?.weather_code; if(typeof k!=='number') return null; const j=jam(id),n=x=>typeof x==='number'&&isFinite(x)?x:null; return {w:k===0?'cerah':k<3?'berawan':k===3?'mendung':k<50?'kabut':'hujan',suhu:n(c.temperature_2m),angin:n(c.wind_speed_10m),jam:`${String(j.h).padStart(2,'0')}.${String(j.m).padStart(2,'0')}`,sumber:'Open-Meteo',asal:'web',t:Date.now()}; }
