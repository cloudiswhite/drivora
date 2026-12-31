// Kamar main bersama: satu ruang untuk semua pemain di tiap peta, ditambah kamar privat dengan kode. Dua jalur:
//  - KamarClaude: saluran `room` claude.ai.
//  - KamarWeb: di situs sendiri, WebRTC lewat PeerJS. Pemain pertama di sebuah peta menjadi tuan rumah yang meneruskan kabar
//    pemain lain; bila ia keluar, pemain berikutnya mengambil alih. Semua sambungan dipaksa lewat server perantara (TURN),
//    jadi perangkat pemain tidak pernah saling mengetahui alamatnya.
// Bidang tiap pemain: a = gerak (sering berubah), d = jati diri dan mobil, o = obrolan terakhir, r = kerusakan mobil.
import { muat } from './sambung.js';
const BID=['a','d','o','r'], MAKS=32, JAUH=350;
// server perantara bawaan PeerJS. Ganti dengan server TURN sendiri bila situsnya ramai.
export const JARINGAN={iceServers:[{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}],iceTransportPolicy:'relay',sdpSemantics:'unified-plan'};
const acak=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>b.toString(16).padStart(2,'0')).join('');
const HURUF='abcdefghjkmnpqrstuvwxyz23456789'; export const kodeBaru=()=>[...crypto.getRandomValues(new Uint8Array(10))].map(b=>HURUF[b%HURUF.length]).join('');
export const kodeSah=k=>typeof k==='string'&&/^[a-z0-9]{4,16}$/.test(k);

export class KamarClaude{
  constructor(room,peta,kode,ubah){ this.room=room; this.peta=peta; this.ubah=ubah; this.st='mencari'; this.K=null; this.aku={}; this.lepas=[];
    room.presence({main:kode?null:{p:peta}}).catch(()=>{});
    Promise.resolve().then(()=>room.join(kode?`privat-${kode}-${peta}`:'peta-'+peta)).then(k=>{ if(this.usai) return k.leave(); this.K=k; this.lepas.push(k.onPeers(()=>this.usai||this.ubah(),()=>{ if(!this.usai){ this.K=null; kode?this.gagal():this.lobi(); } })); this.siap(); }).catch(()=>{ if(!this.usai) kode?this.gagal():this.lobi(); }); }
  // bila kamar bernama tidak tersedia, semua peta memakai saluran utama dan disaring menurut petanya
  gagal(){ this.st='gagal'; this.ubah(); }
  lobi(){ this.K=this.room; this.umum=1; this.lepas.push(this.room.onPeers(()=>this.usai||this.ubah())); this.siap(); }
  siap(){ this.st=this.K.connected?.()===false?'mencari':'tersambung'; this.K.presence(this.aku).catch(()=>{}); this.lepas.push(this.K.onConnection?.(v=>{ if(this.usai) return; this.st=v?'tersambung':'mencari'; this.ubah(); },()=>{ this.st='gagal'; this.ubah(); })); this.ubah(); }
  kirim(p){ Object.assign(this.aku,p); this.K?.presence(p).catch(()=>{}); }
  peers(){ const o=[]; if(this.K) for(const q of this.K.peers()) if(!q.sameTab&&q.kind==='viewer'&&q.presence.d) o.push({id:q.peer,...q.presence}); return o; }
  tutup(){ this.usai=1; for(const f of this.lepas) f?.(); this.room.presence({main:null}).catch(()=>{}); if(this.umum) this.room.presence({a:null,d:null,o:null}).catch(()=>{}); else this.K?.leave?.().catch?.(()=>{}); }
}

export class KamarWeb{
  constructor(peta,kode,ubah){ this.peta=peta; this.kode=kode; this.ubah=ubah; this.aku={}; this.id='smp-'+acak(12); this.P=new Map(); this.C=new Map(); this.st='mencari'; this.cari(); this.iv=setInterval(()=>this.jaga(),500); }
  alamat(){ return `smgm2-${this.kode||'umum'}-${this.peta}`; }
  ganti(s){ if(this.st!==s){ this.st=s; } this.ubah(); }
  peers(){ return [...this.P].filter(([i,p])=>i!==this.id&&p.d).map(([id,p])=>({id,...p})); }
  nanti(ms,f){ clearTimeout(this.tn); this.tn=setTimeout(()=>{ if(!this.usai) f(); },ms); }
  bersih(){ for(const c of this.C.keys()) try{ c.close(); }catch{} this.C.clear(); this.P.clear(); this.hub=null; this.tuan=0; const p=this.peer; this.peer=null; try{ p?.destroy?.(); }catch{} }
  ulang(ms){ this.bersih(); this.ganti('mencari'); this.nanti(ms+Math.random()*900,()=>this.cari()); }
  // langkah 1: coba masuk ke kamar yang sudah ada
  async cari(){ if(this.usai) return; this.bersih(); this.ganti('mencari'); try{ await muat(); }catch{ this.ganti('gagal'); return this.nanti(8000,()=>this.cari()); } if(this.usai) return; this.id='smp-'+acak(12); const p=this.peer=new window.Peer(this.id,{debug:0,config:JARINGAN}); let ok=0; const sah=()=>this.peer===p&&!this.usai;
    // tuan rumah tidak menjawab (jaringan menghalangi, atau baru saja terputus): coba lagi, nomor kamarnya tetap satu
    this.nanti(12000,()=>{ if(!ok&&sah()){ this.bersih(); this.ganti('gagal'); this.nanti(3000,()=>this.cari()); } });
    p.on('open',()=>{ if(!sah()) return; const c=p.connect(this.alamat(),{reliable:true,serialization:'json'}); this.hub={c,t:performance.now(),q:{}}; c.on('open',()=>{ if(!sah()) return; ok=1; clearTimeout(this.tn); this.hub.t=performance.now(); this.hub.b=1; this.antre(this.hub,this.id,this.aku); this.siram(); });
      c.on('data',m=>{ if(!sah()||!m||typeof m!=='object') return; this.hub.t=performance.now(); if(m.penuh){ this.bersih(); this.ganti('penuh'); return this.nanti(12000,()=>this.cari()); } if(this.st!=='tersambung') this.ganti('tersambung'); if(m.u&&typeof m.u==='object') for(const i of Object.keys(m.u).slice(0,MAKS+2)) if(i!==this.id&&i.length<48) this.catat(i,m.u[i]); if(Array.isArray(m.x)) for(const i of m.x) this.P.delete(i); this.ubah(); });
      const putus=()=>{ if(sah()&&this.hub?.c===c) this.ulang(300); }; c.on('close',putus); c.on('error',putus); });
    p.on('error',e=>{ if(!sah()||ok&&e.type!=='peer-unavailable') return; if(e.type==='peer-unavailable') this.jadiTuan(); else { this.bersih(); this.ganti('gagal'); this.nanti(6000,()=>this.cari()); } }); p.on('disconnected',()=>{ if(sah()&&!p.destroyed&&ok) setTimeout(()=>{ try{ sah()&&p.reconnect(); }catch{} },2000); }); }
  // langkah 2: belum ada siapa-siapa, jadi kita yang membuka kamarnya
  jadiTuan(){ this.bersih(); clearTimeout(this.tn); const p=this.peer=new window.Peer(this.alamat(),{debug:0,config:JARINGAN}),sah=()=>this.peer===p&&!this.usai; this.tuan=1; this.nanti(12000,()=>{ if(sah()&&this.st!=='tersambung') this.ulang(1500); });
    p.on('open',()=>{ if(!sah()) return; clearTimeout(this.tn); this.ganti('tersambung'); });
    p.on('connection',c=>{ if(!sah()) return; if(this.C.size>=MAKS-1){ c.on('open',()=>{ try{ c.send({penuh:1}); }catch{} setTimeout(()=>c.close(),800); }); return; } const id=String(c.peer); if(id.length>47||id===this.id) return c.close(); for(const [k,q] of this.C) if(q.id===id) this.keluar(k); const q={c,id,q:{},t:performance.now()+6000,n:0,nt:0}; this.C.set(c,q);
      c.on('open',()=>{ if(!sah()) return; q.b=1; q.t=performance.now(); this.antre(q,this.id,this.aku); for(const [i,p] of this.P) if(i!==id) this.antre(q,i,p); q.hai=q.hai0=1; this.siram(); });
      c.on('data',m=>{ if(!sah()||!m||typeof m!=='object'||!this.C.has(c)) return; const t=performance.now(); if(t-q.nt>1000){ q.nt=t; q.n=0; } if(++q.n>45) return; q.t=t; const u=m.u?.[id]; if(!u) return; const s=this.catat(id,u); if(s) for(const k of this.C.values()) if(k!==q) this.antre(k,id,s); this.siram(); this.ubah(); });
      const putus=()=>sah()&&this.keluar(c); c.on('close',putus); c.on('error',putus); });
    p.on('disconnected',()=>{ if(sah()&&!p.destroyed) setTimeout(()=>{ try{ sah()&&p.reconnect(); }catch{} },2000); });
    p.on('error',e=>{ if(!sah()) return; if(e.type==='unavailable-id'&&this.st!=='tersambung') this.ulang(700); else if(this.st!=='tersambung'){ this.ganti('gagal'); this.ulang(5000); } }); }
  keluar(c){ const q=this.C.get(c); if(!q) return; this.C.delete(c); try{ c.close(); }catch{} this.P.delete(q.id); for(const k of this.C.values()) (k.x||(k.x=[])).push(q.id),delete k.q[q.id]; if(!this.C.size) this.siram(1); this.ubah(); }
  // simpan bidang yang dikenal saja, dengan batas ukuran
  catat(i,u){ if(!u||typeof u!=='object') return null; const p=this.P.get(i)||{},s={}; let n=0; for(const k of BID) if(u[k]!==undefined&&u[k]!==null&&typeof u[k]==='object'&&JSON.stringify(u[k]).length<(k==='a'?400:2600)){ s[k]=u[k]; n=1; } if(!n) return null; if(!this.P.has(i)&&this.P.size>=MAKS+2) return null; this.P.set(i,Object.assign({...p},s)); return s; }
  // pemain yang jauh cukup dikabarkan sekali per detik; makin ramai ruangnya, makin jarang kabar geraknya
  antre(q,i,s){ if(this.tuan&&q.hai0&&s.a&&!s.d&&!s.o&&!s.r){ const t=performance.now(),A=this.P.get(q.id)?.a,B=s.a,n=this.C.size,jeda=A&&Math.hypot(A[1]-B[1],A[3]-B[3])>JAUH?850:n<10?0:n<20?110:160,w=q.w||(q.w={}); if(t-(w[i]||0)<jeda) return; w[i]=t; } q.q[i]=Object.assign(q.q[i]||{},s); }
  siram(paksa){ const t=performance.now(); if(!paksa&&t-(this.ts||0)<45){ if(!this.tk) this.tk=setTimeout(()=>{ this.tk=0; this.siram(1); },50); return; } this.ts=t; for(const q of this.hub?[this.hub]:this.C.values()){ if(!q.b||q.c.open===false||(q.c.dataChannel?.bufferedAmount||0)>32768) continue; const U=Object.entries(q.q); if(!U.length&&!q.x&&!q.hai) continue; q.q={}; try{ // satu pesan per pemain bila membawa jati diri, supaya tidak melewati batas ukuran pesan
      const kecil={}; let k=0; for(const [i,s] of U) if(s.d||s.o||s.r) q.c.send({u:{[i]:s}}); else { kecil[i]=s; k=1; } if(k||q.x||q.hai) q.c.send({u:kecil,x:q.x}); q.x=null; q.hai=0; }catch{} } }
  kirim(p){ Object.assign(this.aku,p); if(this.hub) this.antre(this.hub,this.id,p); else for(const q of this.C.values()) this.antre(q,this.id,p); this.siram(); }
  jaga(){ const t=performance.now(); if(t-(this.tj||t)>2500){ if(this.hub) this.hub.t=t; for(const q of this.C.values()) q.t=Math.max(q.t,t); } this.tj=t; // perangkat ini sendiri yang tadi macet, jadi kabar yang antre belum sempat dibaca
    if(this.hub?.b&&t-this.hub.t>12000) return this.ulang(300); if(this.tuan){ for(const [c,q] of this.C) if(t-q.t>12000) this.keluar(c); // denyut supaya tamu tahu kamar masih hidup
      if(t-(this.dt||0)>2000){ this.dt=t; for(const q of this.C.values()) q.hai=1; this.siram(); } } }
  tutup(){ this.usai=1; clearInterval(this.iv); clearTimeout(this.tn); clearTimeout(this.tk); this.bersih(); }
}
