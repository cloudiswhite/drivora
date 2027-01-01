// menu awal: tab Mobil, Peta, Mode, dan Setelan. Tiap tab menampilkan pilihan yang sedang dipakai, jadi pemain bisa langsung mulai
const $=id=>document.getElementById(id);
const ikon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const MODE={umum:'Umum',teman:'Privat',sendiri:'Sendiri'};
export class Menu{
  static mode=[['umum',ikon('<circle cx="12" cy="12" r="8.5"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/>')+'<b>Umum</b><span>Bertemu semua pemain di peta yang sama</span>'],['teman',ikon('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')+'<b>Kamar privat</b><span>Hanya teman yang punya kode kamar Anda</span>'],['sendiri',ikon('<circle cx="12" cy="8" r="3.600"/><path d="M5 20c.6-5 3-6.500 7-6.500s6.400 1.500 7 6.500"/>')+'<b>Sendiri</b><span>Tanpa pemain lain, tanpa obrolan</span>']];
  constructor(o){ this.o=o; this.tab='mobil'; const T=$('tabs');
    T.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) this.buka(b.dataset.k); });
    T.addEventListener('keydown',e=>{ const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key]; if(!d) return; e.preventDefault(); e.stopPropagation(); const L=[...T.children].filter(b=>!b.hidden),b=L[(L.findIndex(b=>b.dataset.k===this.tab)+d+L.length)%L.length]; this.buka(b.dataset.k); b.focus(); });
    for(const S of document.querySelectorAll('.sub')) S.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) this.bagian(S,b.dataset.g); });
    if(/^#main=/.test(location.hash)) this.buka('mode');
  }
  buka(k){ this.tab=k; for(const b of $('tabs').children){ const on=b.dataset.k===k; b.setAttribute('aria-selected',on); b.tabIndex=on?0:-1; $('p-'+b.dataset.k).hidden=!on; } if(k==='mobil'||k==='peta') document.querySelector(`#p-${k} .snap [aria-checked=true], #p-${k} .petak [aria-checked=true]`)?.scrollIntoView({block:'nearest',inline:'center'}); }
  bagian(S,g){ const P=S.parentNode; for(const x of S.children) x.setAttribute('aria-pressed',x.dataset.g===g); for(const x of P.querySelectorAll('.grup')) x.hidden=x.dataset.g!==g; P.scrollTop=0; S.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'center'}); }
  // titik mulai dan tujuan hanya ada di kota, jenis parkir hanya di lahan latihan
  peta(){ const S=$('p-peta').querySelector('.sub'),h={mulai:$('s-place').hidden,tujuan:$('s-dest').hidden,parkir:$('s-ptype').hidden}; for(const b of S.children){ b.hidden=!!h[b.dataset.g]; if(b.hidden&&b.getAttribute('aria-pressed')==='true') this.bagian(S,b.dataset.g==='parkir'?'kota':'latihan'); } }
  // saat jeda: tab Perjalanan muncul bila ada yang dilaporkan
  jalan(){ const ada=!$('trip').hidden||!$('s-rsk').hidden; $('tab-jalan').hidden=!ada; if(ada){ $('p-jalan').scrollTop=0; this.buka('jalan'); } else if(this.tab==='jalan') this.buka('mobil'); }
  nilai(){ const {cfg,mobil,peta,waktu,cuaca}=this.o,t=(k,v)=>{ const e=$('tab-'+k).lastElementChild; if(e.textContent!==v) e.textContent=v; };
    t('mobil',mobil(cfg.car)); t('peta',peta(cfg.route)); t('mode',MODE[cfg.mp]||''); t('setelan',cfg.time==='asli'?cuaca(cfg.weather):`${waktu(cfg.time)}, ${cuaca(cfg.weather).toLowerCase()}`);
    if($('trip').hidden&&$('s-rsk').hidden&&this.tab==='jalan'){ $('tab-jalan').hidden=true; this.buka('mobil'); } }
}
