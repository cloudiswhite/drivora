// Data teknis mobil. Satuan SI kecuali disebut lain. Nama mobil fiktif, angka mengikuti kelasnya.
// curve: torsi puncak mesin [rpm, Nm]. ride: frekuensi suspensi (Hz) depan/belakang.
export const CARS = [
  { id:'pipit', t100:12.0, top:177, name:'Pipit 1.2', kind:'City car', note:'Ringan dan irit. Lincah di kota, terengah di tanjakan.',
    mass:940, L:3.66, W:1.665, H:1.52, wb:2.455, track:1.45, hcg:.53, front:.62, R:.287, tw:.175,
    curve:[[800,70],[1500,88],[2500,101],[4200,108],[5000,105],[6000,100],[6500,88]], idle:800, red:6400, cyl:3, disp:1.2, Ie:.10,
    gears:[3.55,1.90,1.31,.97,.82], rev:3.3, final:3.90, box:'Manual 5', shift:.32, drive:'FWD', split:1, lsd:0,
    cda:.66, cl:[.02,.03], ride:[1.45,1.6], zeta:.34, arb:[14000,6000], mu:.92, wet:.95, loose:.9, steerMax:.62, ratio:15, brake:1.15, bias:.72, shape:'hatch', color:'#e8b21a' },
  { id:'rantau', t100:12.3, top:179, name:'Rantau 1.5', kind:'MPV 7 penumpang', note:'Mobil keluarga. Empuk, tinggi, dan limbung bila dipaksa.',
    mass:1210, L:4.47, W:1.75, H:1.70, wb:2.75, track:1.51, hcg:.62, front:.58, R:.317, tw:.195,
    curve:[[800,95],[2000,122],[3200,133],[4200,138],[5200,132],[6000,123],[6500,108]], idle:750, red:6300, cyl:4, disp:1.5, Ie:.13,
    gears:[3.77,2.05,1.38,1.03,.82], rev:3.5, final:4.35, box:'Manual 5', shift:.36, drive:'FWD', split:1, lsd:0,
    cda:.80, cl:[.03,.04], ride:[1.25,1.4], zeta:.31, arb:[17000,8000], mu:.90, wet:.95, loose:.95, steerMax:.62, ratio:16, brake:1.12, bias:.70, shape:'mpv', color:'#c9ccd0' },
  { id:'arjuna', t100:7.0, top:268, name:'Arjuna 2.0T', kind:'Sedan eksekutif', note:'Turbo penggerak belakang. Tenang di tol, seimbang di tikungan.',
    mass:1560, L:4.71, W:1.83, H:1.44, wb:2.85, track:1.58, hcg:.52, front:.51, R:.325, tw:.235,
    curve:[[800,170],[1450,400],[2500,400],[4400,400],[5000,365],[6000,300],[6800,235]], idle:720, red:6700, cyl:4, disp:2, Ie:.16, turbo:.55,
    gears:[4.71,3.14,2.11,1.67,1.29,1,.84,.67], rev:3.3, final:2.81, box:'Otomatis 8', shift:.18, drive:'RWD', split:0, lsd:.12,
    cda:.62, cl:[.04,.05], ride:[1.35,1.5], zeta:.4, arb:[24000,14000], mu:1.0, wet:1, loose:.85, steerMax:.62, ratio:14.5, brake:1.3, bias:.66, shape:'sedan', color:'#17324f' },
  { id:'komodo', t100:9.3, top:203, name:'Komodo 2.8D', kind:'SUV diesel 4x4', note:'Rangka tangga, torsi besar sejak putaran rendah, ban segala medan.',
    mass:2180, L:4.80, W:1.86, H:1.84, wb:2.745, track:1.56, hcg:.76, front:.54, R:.388, tw:.265,
    curve:[[700,230],[1600,500],[2800,500],[3400,430],[4000,330],[4600,200]], idle:680, red:4400, cyl:4, disp:2.8, Ie:.30, turbo:.5, diesel:1,
    gears:[3.60,2.09,1.49,1,.69,.58], rev:3.73, final:3.91, box:'Otomatis 6', shift:.3, drive:'AWD', split:.42, lsd:.35, ctr:900,
    cda:1.09, cl:[.05,.06], ride:[1.3,1.45], zeta:.36, arb:[30000,14000], mu:.88, wet:.96, loose:1.18, steerMax:.6, ratio:17, brake:1.12, bias:.66, shape:'suv', color:'#f1f1ec' },
  { id:'banteng', t100:12.1, top:182, name:'Banteng 2.4D', kind:'Pikap kabin ganda', note:'Buritan ringan saat kosong. Hati-hati gas di jalan basah.',
    mass:1930, L:5.32, W:1.85, H:1.81, wb:3.085, track:1.54, hcg:.72, front:.57, R:.384, tw:.265,
    curve:[[700,190],[1600,400],[2000,400],[2800,370],[3400,315],[4200,220]], idle:700, red:4300, cyl:4, disp:2.4, Ie:.27, turbo:.6, diesel:1,
    gears:[4.78,2.42,1.45,1,.80,.70], rev:4.1, final:3.58, box:'Manual 6', shift:.42, drive:'RWD', split:0, lsd:.2,
    cda:1.12, cl:[.05,.08], ride:[1.4,1.85], zeta:.33, arb:[30000,5000], mu:.86, wet:.92, loose:1.12, steerMax:.58, ratio:18, brake:1.05, bias:.70, shape:'pickup', color:'#7d2320' },
  { id:'senyap', t100:5.0, top:244, name:'Senyap EV', kind:'Sedan listrik', note:'Torsi penuh sejak diam dan pengereman regeneratif. Berat tapi rendah.',
    mass:1880, L:4.72, W:1.85, H:1.44, wb:2.875, track:1.58, hcg:.46, front:.48, R:.334, tw:.235,
    curve:[[0,470],[5600,470],[7000,385],[9000,300],[12000,225],[16000,165],[18000,140]], idle:0, red:17500, cyl:0, disp:0, Ie:.07, ev:1,
    gears:[9.0], rev:9.0, final:1, box:'Satu percepatan', shift:.05, drive:'AWD', split:.42, lsd:0, ctr:0,
    cda:.52, cl:[.03,.02], ride:[1.55,1.7], zeta:.42, arb:[27000,18000], mu:1.0, wet:1, loose:.85, steerMax:.62, ratio:12, brake:1.3, bias:.62, shape:'fastback', color:'#e9ecef' },
  { id:'kilat', t100:4.2, top:332, name:'Kilat GT', kind:'Mobil sport', note:'Mesin enam silinder di belakang, 9.000 rpm. Setir tajam, tidak pemaaf.',
    mass:1435, L:4.57, W:1.85, H:1.28, wb:2.457, track:1.58, hcg:.455, front:.40, R:.345, tw:.29,
    curve:[[900,240],[2500,340],[4000,410],[5000,435],[6300,470],[7500,460],[8400,427],[9000,385]], idle:900, red:9000, cyl:6, disp:4, Ie:.11,
    gears:[3.75,2.38,1.72,1.34,1.11,.96,.84], rev:3.4, final:3.97, box:'Kopling ganda 7', shift:.07, drive:'RWD', split:0, lsd:.45,
    cda:.68, cl:[-.35,-.75], ride:[1.95,2.2], zeta:.5, arb:[42000,30000], mu:1.18, wet:.92, loose:.72, steerMax:.58, ratio:13, brake:1.6, bias:.60, shape:'coupe', color:'#c21f1a' },
  { id:'gajah', t100:60.5, top:104, name:'Gajah 4.0D', kind:'Truk boks', note:'Bermuatan, total 5,6 ton. Rencanakan pengereman jauh-jauh.',
    mass:5600, L:6.0, W:2.0, H:2.85, wb:3.36, track:1.60, hcg:1.12, front:.38, R:.385, tw:.4,
    curve:[[600,250],[1300,385],[1600,392],[2200,370],[2700,330],[3100,210]], idle:600, red:2950, cyl:4, disp:3.9, Ie:.65, turbo:.7, diesel:1,
    gears:[5.38,3.02,1.70,1,.72], rev:5.2, final:5.57, box:'Manual 5', shift:.6, drive:'RWD', split:0, lsd:0,
    cda:3.3, cl:[0,0], ride:[1.6,1.8], zeta:.3, arb:[90000,60000], mu:.68, wet:.93, loose:.95, steerMax:.62, ratio:20, brake:.85, bias:.45, shape:'truck', color:'#f3f3ef' },
];
export const carPower = c => { // tenaga puncak dalam PS
  let p=0; for(let r=500;r<=c.red;r+=50) p=Math.max(p, curveAt(c.curve,r)*r*Math.PI/30); return p/735.5; };
export const carTorque = c => Math.max(...c.curve.map(p=>p[1]));
export function curveAt(c,r){ if(r<=c[0][0]) return c[0][1]*(c[0][0]?Math.max(0,r/c[0][0]):1);
  for(let i=1;i<c.length;i++) if(r<=c[i][0]){ const a=c[i-1],b=c[i]; return a[1]+(b[1]-a[1])*(r-a[0])/(b[0]-a[0]); }
  return Math.max(0, c[c.length-1][1]*(1-(r-c[c.length-1][0])/600)); }
