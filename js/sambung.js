// Sambungan HP ke komputer saat game berjalan di situs sendiri (bukan di claude.ai).
// Memakai WebRTC: setelah tersambung, gerakan setir dikirim langsung dari HP ke komputer. Server PeerJS hanya mempertemukan keduanya.
// Bentuknya sama dengan saluran `room` claude.ai, jadi hp.js tidak perlu tahu bedanya. Kode acak di QR menjadi kuncinya.
export const muat=()=>window.Peer?Promise.resolve():new Promise((y,n)=>{ const s=document.createElement('script'); s.src='pustaka/peerjs.min.js'; s.onload=y; s.onerror=()=>n(Error('pustaka')); document.head.append(s); });
const acak=()=>'sm-'+[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('');
export const kodeHp=()=>/^#hp=(sm-[0-9a-f]{24})$/.exec(location.hash)?.[1]||null;
export class RuangWeb{
  constructor(){ this.web=true; this.cepat=true; this.kode=kodeHp(); this.id=acak(); this.aku={}; this.C=new Map(); this.h=[]; this.k=[]; this.st='diam'; }
  peers(){ const o=[{peer:this.id,isMe:true,sameTab:true,kind:'viewer',presence:this.aku}]; for(const [c,q] of this.C) if(q.p) o.push({peer:c.peer,isMe:true,sameTab:false,kind:'viewer',presence:q.p}); return o; }
  onPeers(f){ this.h.push(f); } onConnection(f){ this.k.push(f); }
  kabar(){ const c={peers:this.peers()}; for(const f of this.h) f(c); } ganti(s){ this.st=s; for(const f of this.k) f(s==='tersambung'); }
  async presence(p){ for(const k in p) p[k]===null?delete this.aku[k]:this.aku[k]=p[k]; this.kirim(); }
  kirim(){ const m={n:this.n=(this.n||0)+1,p:this.aku}; for(const c of this.C.keys()) if(c.open&&(c.dataChannel?.bufferedAmount||0)<4096) try{ c.send(m); }catch{} }
  async buka(){ if(this.peer&&!this.peer.destroyed) return; this.ganti('menyiapkan'); try{ await muat(); }catch{ return this.ganti('gagal'); } const p=this.peer=new window.Peer(this.id,{debug:0}); p.on('open',()=>{ if(this.kode) this.panggil(); else if(!this.C.size) this.ganti('siap'); }); p.on('connection',c=>{ if(!this.kode) this.pasang(c); }); p.on('disconnected',()=>{ if(!p.destroyed) setTimeout(()=>{ try{ p.reconnect(); }catch{} },1500); }); p.on('error',e=>{ if(e.type==='peer-unavailable'){ this.ganti('tidak-ada'); this.ulang(); } else if(!this.C.size) this.ganti('gagal'); });
    clearInterval(this.iv); this.iv=setInterval(()=>{ const t=performance.now(); this.kirim(); for(const [c,q] of this.C) if(t-q.t>5000) this.putus(c); },400); }
  panggil(){ if(!this.peer||this.peer.destroyed||[...this.C.keys()].some(c=>c.open)) return; for(const c of this.C.keys()) c.close(); this.C.clear(); this.ganti('menyiapkan'); this.pasang(this.peer.connect(this.kode,{reliable:false,serialization:'json'})); }
  ulang(){ if(!this.kode) return; clearTimeout(this.tu); this.tu=setTimeout(()=>this.panggil(),2500); }
  pasang(c){ const q={t:performance.now()+8000,n:0,p:null}; this.C.set(c,q); c.on('open',()=>{ q.t=performance.now(); this.ganti('tersambung'); this.kirim(); }); c.on('data',m=>{ if(!m||typeof m.n!=='number'||m.n<=q.n||!m.p||typeof m.p!=='object') return; q.n=m.n; q.t=performance.now(); q.p=m.p; this.kabar(); }); c.on('close',()=>this.putus(c)); c.on('error',()=>this.putus(c)); }
  putus(c){ if(!this.C.delete(c)) return; try{ c.close(); }catch{} this.kabar(); if(!this.C.size) this.ganti(this.kode?'menyiapkan':'siap'); this.ulang(); }
  alamat(){ const u=new URL(location.href); u.hash='hp='+this.id; u.search=''; return u.href; }
  async qr(){ const {default:q}=await import('../pustaka/qrcode.js'),k=q(0,'M'); k.addData(this.alamat()); k.make(); return k.createSvgTag({cellSize:4,margin:12,scalable:true}); }
}
