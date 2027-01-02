# Simulator Mengemudi

Simulator mengemudi 3D di peramban dengan jalan asli Indonesia: Jakarta, Yogyakarta, Bandung, Puncak, dan Ubud. Ada 24 mobil dari delapan merek, bengkel modifikasi, lalu lintas, parkir, cuaca asli, dan HP sebagai setir.

![Bengkel modifikasi](galeri/bengkel.jpg)

## Menjalankan di komputer sendiri

Game ini tidak perlu proses build. Berkasnya hanya harus dibuka lewat server web, bukan dengan klik dua kali pada `index.html`.

```
python -m http.server 8000
```

Lalu buka `http://localhost:8000`.

## Menayangkan di GitHub Pages

1. Buka **Settings** repositori ini. Pada akun GitHub gratis, repositori harus publik: **General**, **Danger Zone**, **Change visibility**, **Public**.
2. Buka **Settings**, **Pages**. Pada **Source** pilih **Deploy from a branch**, pilih cabang `main` dan folder `/ (root)`, lalu **Save**.
3. Tunggu beberapa menit. Alamatnya `https://NAMA-AKUN.github.io/NAMA-REPOSITORI/`.

## Main bersama dan obrolan

Buka menu, tab **Mode**: pilih **Umum**, **Kamar privat**, atau **Sendiri**, lalu isi nama Anda.

- **Umum** (bawaan): tiap peta punya satu ruang, dan semua pemain di peta itu berkumpul di sana.
- **Kamar privat**: tekan "Salin tautan undangan" dan kirim ke teman. Hanya yang punya kodenya yang bisa masuk.
- **Sendiri**: tanpa pemain lain.
- Saat mengemudi, tekan **Enter** atau tombol obrolan untuk menulis pesan, melihat daftar pemain, menemui, atau membisukan pemain.

Tidak ada server permainan. Pemain pertama di sebuah peta menjadi tuan rumah dan meneruskan kabar pemain lain; bila ia keluar, pemain lain mengambil alih. Satu ruang menampung paling banyak 32 pemain. Server publik PeerJS (`0.peerjs.com`) mempertemukan perangkat, dan semua sambungan antar pemain dilewatkan server perantara (TURN) milik PeerJS. Alamatnya diatur di `JARINGAN` dalam `js/kamar.js`; bila pemainnya banyak, sebaiknya ganti dengan server TURN sendiri. Lampu merah memakai jam yang sama untuk semua pemain; mobil lalu lintas dan cuaca tetap dihitung di perangkat masing-masing.

## Kerusakan mobil

`js/rusak.js` mengubah energi benturan yang hilang menjadi kedalaman penyok dengan rumus Campbell (dasar program rekonstruksi kecelakaan CRASH3). Bagian yang penyok adalah bagian yang kena, dan akibatnya ikut ke cara mobil berjalan: lampu dan kaca pecah, radiator bocor lalu mesin panas, tenaga turun, roda bengkok sehingga setir menarik ke satu sisi. Kekakuan bagian depan memakai nilai rata-rata hasil uji tabrak; samping, belakang, dan atap adalah perkiraan. Pilihan **Kerusakan** di menu: Nyata, Tampilan saja, atau Mati. Tombol **Perbaiki mobil** muncul di menu bila mobil rusak.

## Bensin, SPBU, bengkel, dan angin ban

- `js/layanan-data.js`: letak 83 SPBU, 108 bengkel, dan 42 tambal ban dari OpenStreetMap dan Overture Maps, digeser ke tepi jalan terdekat. Dibuat dengan `peta-skrip/layanan.py`, `layanan.mjs`, dan `layanan-gabung.py`.
- `js/layanan.js`: harga BBM per 1 Januari 2027, tangki dan tekanan ban tiap mobil, denah tempat. Ubah harga di `MEREK`.
- `js/layanan3d.js`: bentuk SPBU, bengkel, dan kios tambal ban.
- `js/servis.js`: pemakaian bensin, kebocoran ban, pencarian tempat terdekat, pengisian, perbaikan, dan derek.

Tombol F mencari SPBU, K mencari bengkel, N mencari tempat isi angin, dan angka 1 sampai 9 memilih tombol di panel. Pemakaian bensin bawaan 10 kali lebih cepat daripada aslinya dan bisa diubah di menu. Biaya perbaikan, isi angin, tambal ban, susunan pompa, dan letak pengisi daya adalah perkiraan.

## HP sebagai setir

1. Buka game di komputer lewat alamat `https`. Alamat `localhost` tidak bisa dibuka dari HP, dan gyro hanya berjalan di `https`.
2. Di menu, buka **Setelan**, bagian **Kendali**, tekan **Hubungkan HP**, lalu pindai kode QR dengan kamera HP.
3. Di HP, tekan **Mulai menyetir** dan izinkan sensor gerak. Dua putaran membelokkan roda sampai penuh.

Server publik [PeerJS](https://peerjs.com) mempertemukan HP dan komputer. Setelah itu gerakan setir dikirim langsung lewat WebRTC. Beberapa jaringan kantor atau seluler memblokir sambungan langsung. Kalau gagal, pakai Wi-Fi yang sama.

## Mobil

| Merek | Mobil |
| --- | --- |
| Walet | Pipit, Rantau, Lincah, Wisata |
| Kirana | Cakra RS, Dara |
| Samudra | Bahari, Kelana, Klasik 1974 |
| Cendana | Arjuna, Mahkota, Pesona |
| Rimba | Komodo, Banteng, Badak, Kerbau |
| Setrum | Senyap, Kancil EV, Elang EV |
| Guntur | Kilat GT, Layang, Petir V10 |
| Karya | Gajah, Antar |

Semua merek, nama, logo, dan bentuk mobil di sini fiktif. Data teknis ada di `js/cars.js`, bentuk dan logo di `js/bentuk.js`.

## Peta per zona radius

Peta dibagi menjadi zona 300 m. Hanya zona di dalam radius sekitar mobil yang dibangun, sedikit demi sedikit saat mobil berjalan, lalu dibuang lagi saat tertinggal jauh. Gedung tinggi di luar radius tampil sebagai siluet ringan. Radius diatur lewat menu "Radius peta": Otomatis (300, 450, atau 620 m menurut kualitas), atau 300, 450, 650, dan 900 m.

## Rel, stasiun, dan kereta

Letak rel, peron, dan perlintasan berasal dari OpenStreetMap lewat Overture Maps. Jakarta punya jalur KRL, MRT, dan LRT dengan 14 stasiun, Bandung satu stasiun, dan Yogyakarta dua stasiun. Puncak dan Ubud tidak punya jalur kereta aktif. Palang pintu menutup saat kereta mendekat, lalu lintas berhenti, dan menerobos palang dicatat sebagai pelanggaran. Yang merupakan perkiraan: bentuk stasiun dan kereta, jadwal, tinggi jembatan rel, sambungan rel Jayakarta ke Jakarta Kota, dan ujung rel di Tanah Abang (data asli terputus di dua tempat itu).

## Suara

Suara mesin disintesis di peramban. Suasana kota, angin, hujan, air, burung, jangkrik, guruh, dan keramaian memakai rekaman asli di folder `suara/`; bila berkasnya tidak ada, game memakai suara sintetis. `js/bunyi-mesin.js` meletupkan tiap silinder menurut urutan nyalanya, lalu melewatkannya ke header, pipa, dan peredam. Tiap mobil punya karakter sendiri di daftar `WATAK`: jumlah dan susunan silinder, panjang pipa, dengung, ketukan diesel, siulan turbo, dan kedap kabin. Angkanya perkiraan menurut jenis mesin, bukan rekaman mobil tertentu.

Di bengkel, tab **Mesin** berisi delapan knalpot, header, letupan, katup buang turbo, dan suara mobil listrik. Tekan **Dengarkan suara mesin** untuk mencobanya.

Suasana di `js/suasana.js` mengikuti daerah, jam, cuaca, dan benda di sekitar mobil. Volume mesin dan suasana diatur terpisah di menu.

## Bengkel modifikasi

Pilih mobil, lalu tekan **Modifikasi mobil**. Pilihan disimpan untuk setiap mobil di peramban. Arahkan penunjuk ke satu bagian, atau ketuk judulnya, maka kamera mendekat dan bagian itu menyala kuning. Di tab **Mesin** kap mobil terbuka, dan pipa gas buang terlihat tembus bodi.

| Bagian | Isi |
| --- | --- |
| Cat | warna bebas, enam lapisan, 27 corak, kaca film, stiker kaca depan |
| Wajah | generasi lama, facelift, atau sport untuk setiap mobil, bumper depan, kap mesin |
| Velg dan ban | 16 model velg, ukuran, warna velg dan baut, lima jenis ban dengan alur sendiri, tulisan ban |
| Kaki-kaki | cakram beralur atau berlubang, kaliper, pegas dan peredam, tinggi, jejak roda, camber |
| Bodi | spoiler, samping, belakang, atap, bak, snorkel, talang air, kisi kaca, spion, ujung knalpot, nomor plat |
| Lampu | lampu depan, lampu siang hari, lampu kabut, mika belakang, lampu garis, neon dan polanya |
| Interior | dasbor, panel instrumen, setir, jok, trim, lampu suasana, tuas, pedal, karpet, plafon, rangka pelindung |
| Mesin | tiga tahap mesin, knalpot, rasio gigi, perpindahan gigi, bobot, klakson termasuk telolet |

Pilihan yang tampil mengikuti tipe mobil. Winch, snorkel, dan pijakan kaki hanya untuk SUV dan pikap, bak hanya untuk pikap, pengarah angin hanya untuk truk, dan sayap leher angsa hanya untuk sedan dan mobil sport. Bentuk tiap bagian dicari dari permukaan mobilnya sendiri, jadi pas di tiap mobil.

Mesin, ban, rem, suspensi, bobot, dan bagian aerodinamika mengubah cara mobil berjalan. Angka 0–100 dan kecepatan puncak dihitung dari fisika game.

- `js/modif.js`: daftar pilihan `MODIF`. Syarat tipe mobil ditulis di unsur keempat tiap pilihan.
- `js/kitbodi.js`: bagian bodi. `js/rodakit.js`: velg, ban, rem. `js/mesin.js`: ruang mesin dan kaki-kaki. `js/sorot.js`: sorotan.
- `js/kabin.js`: gaya ruang kemudi tiap mobil di daftar `RK`.
- `mobil/m_<mobil>.bin`: tiga wajah tambahan, baru diunduh saat dipilih.

## Corak, klakson, spion, dan wiper

- Corak bodi (`js/corak.js`): 27 pilihan di Bengkel, tab Cat, antara lain garis balap, api, tribal, batik kawung, parang, mega mendung, kamuflase, zebra, kristal, galaksi, karat, dan serat karbon. Warna kedua bisa diganti.
- Klakson: tekan H atau tombol klakson. Di Bengkel, tab Mesin, pakai **Coba klakson**. Suaranya tidak menunggu suara mesin dan tidak ikut volume suasana.
- Spion (`js/kaca.js`): kaca luar mengikuti bentuk rumah spion tiap mobil dan agak cembung, spion tengah membulat. Ketiganya memantulkan pandangan masing-masing, termasuk hujan dan butir air di kacanya.
- Wiper: tekan V (mati, pelan, cepat). Air dan debu hanya hilang di bagian yang dilewati bilah. Saat kaca kering, wiper menyemprotkan air pembersih dulu. Debu bertambah sesuai jarak, lebih cepat di jalan tanah.

## Atap, hujan, dan tampilan HP

- Hujan dan genangan tidak masuk ke bawah kanopi SPBU, bengkel, dan tambal ban (`atapDekat` di `js/layanan3d.js`).
- Di layar HP mendatar, panel SPBU dan bengkel punya tombol tutup, dan di kabin batas kecepatan serta penunjuk arah ada di bawah deretan tombol.

## Susunan berkas

- `index.html`, `style.css`, `js/`: game
- `js/menu.js`: tab menu awal (Mobil, Peta, Mode, Setelan, dan Laporan saat jeda). Foto kartu peta ada di `galeri/peta/`.
- `js/modif.js` dan `js/bengkel.js`: bengkel modifikasi. Tambah pilihan baru di daftar `MODIF`.
- `js/audio.js`, `js/bunyi-mesin.js`, `js/suasana.js`: suara mobil, perender mesin, dan suasana
- `suara/`: rekaman suasana (MP3), diolah ulang dari kumpulan suara Blanket
- `js/bayang.js`: bayangan matahari dua tingkat (dekat dan jauh)
- `js/motor.js`: model sepeda motor dan pengendara dengan ukuran asli
- `js/zona.js`: pembagian peta menjadi zona dan radius muat
- `js/rel.js`: rel, stasiun, palang pintu, dan kereta
- `js/detail.js`: detail gedung, rambu, penunjuk arah, dan perabot jalan
- `js/sambung.js` dan `js/hp.js`: HP sebagai setir
- `peta/`, `mobil/`, `pbr/`, `langit/`, `galeri/`: data peta, model, tekstur, langit, gambar
- `peta/<kota>_r.json`: bangunan kecil dari tepi jalan sampai bagian dalam blok; kualitas tinggi memuat semuanya, kualitas sedang 40% yang terdekat ke jalan
- `flora/`, `fasad/`: pohon, rumput, teh, dan fasad dari pindaian foto
- `js/flora.js` (tumbuhan, kebun teh, hutan), `js/tanah.js` (tanah, sawah, air, jembatan), `js/kota.js` (pipa, papan nama, genangan)
- `pustaka/`: three.js, PeerJS, qrcode-generator, dan huruf Overpass

## Flyover dan kawasan Dukuh Atas

- Benda di tanah (tiang jembatan, pohon, gedung rendah, mobil parkir) tidak lagi menabrak mobil yang berada di atas jalan layang. Tiang jembatan juga tidak lagi berdiri di dalam lajur.
- Pembatas yang terlihat dan pembatas yang menahan mobil kini memakai satu data yang sama (`dinding()` dan `pagar()` di `js/citymap.js`).
- `js/dukuhatas.js` membangun kawasan transit Sudirman Dukuh Atas: Stasiun Sudirman, Stasiun BNI City, terowongan dan pelataran Jalan Kendal, Jalan Blora, taman berundak di atas stasiun MRT, jembatan multiguna (JPM), dan atap stasiun LRT.
- Denahnya dari OpenStreetMap. Bentuk dan warna mengikuti foto Wikimedia Commons: "Sudirman railway station", "Stasiun BNI City Outside", "DJI 0420 - Jakarta", dan "Pemandangan Stasiun Sudirman dan Stasiun LRT Dukuh Atas". Foto itu hanya dilihat sebagai acuan dan tidak ikut dimuat di game.
- Yang masih perkiraan: gambar mural di terowongan Kendal, undakan taman, kanopi pintu MRT, tinggi jembatan JPM, dan bagian dalam stasiun.

## Pemuatan dan beban

- Berkas `mobil/*.bin` diringkas tanpa kehilangan data (78 MB menjadi 31 MB). `js/mobil3d.js` membukanya kembali ke isi yang sama persis; browser lama memakai `js/gunzip.js`. Berkas `.bin` lama masih terbaca. Mobil baru bisa diringkas dengan `ringkas.py <folder mobil>`.
- `js/mobil3d.js` dan isi folder `mobil/` harus diunggah bersama, karena versi lama `mobil3d.js` tidak bisa membaca berkas yang sudah diringkas.
- Peta, rumah tambahan, mobil, dan kode diunduh bersamaan. Gambar permukaan diunduh selagi kota dibangun. Semua bahan disiapkan sebelum tombol Mulai aktif.
- Urutan gambar: mobil, gedung, tanaman, jalan, tanah, lalu langit (`urutan()` di `js/sinema.js`). Yang tertutup tidak ikut dihitung.
- Gedung jauh digabung per petak 1,5 km (`cakrawala()` di `js/zona.js`).

## Cahaya, bahan, dan isi gang

- `js/pantul.js` memotret sekitar mobil pemain ke kubus kecil, satu sisi tiap beberapa bingkai, lalu memakainya sebagai pantulan di cat, kaca, dan velg. Kualitas Ringan tidak memakainya.
- Cuaca (`js/cuaca.js`): gerimis, hujan, hujan petir, kabut, dan angin dengan hembusan. Arah dan kuat angin menggerakkan pohon, daun kering, hujan, awan, suara, dan mendorong mobil. Guntur terdengar sesuai jarak kilat.
- Malam: cahaya hanya datang dari lampu jalan, lampu mobil, jendela, papan nama, pendar langit kota, dan bulan bila sedang terbit. Bulan, 3.232 bintang (`js/bintang-data.js`), dan lima planet dihitung menurut tanggal, jam, dan letak kota. Langit Jakarta menampakkan lebih sedikit bintang daripada Puncak atau Ubud. Pilihan Malam memakai langit malam ini pukul 21.00 waktu setempat.
- `js/rumah.js` menggambar muka rumah (pintu, rolling door, jendela berteralis, nako, roster) dengan relief dan kekasaran sendiri, plester yang mengelupas sampai bata, dan jendela yang menyala berbeda-beda di malam hari.
- `js/gang.js` mengisi gang: lampu dinding yang menerangi sekitarnya, kabel melintang, kanopi seng, meteran listrik, tabung gas, tong, pot, ember, bangku, dan tempat sampah. Letaknya karangan, bukan data nyata.
- Warna akhir memakai campuran dua pemetaan warna (ACES dan Neutral) supaya merah tetap merah.
- Gambar baru: `fasad/dinding*.webp` dan `pbr/semen*.jpg`, dibuat dengan `flora-skrip/dinding.py` dari Poly Haven (CC0).

- Warna akhir (`js/sinema.js`) mengikuti tinggi matahari: siang biru, hijau, dan cokelat; matahari rendah kuning dan oranye dengan berkas cahaya; malam hitam dengan lampu hangat dan dingin. Kualitas ringan memakai hitungan yang lebih sederhana.
- Bengkel: warna, lapisan, dan corak diganti langsung di bahan cat; pilihan lain menunggu program kartu grafis siap di latar sebelum mobil ditukar. `js/sinar.js` mencari permukaan bodi dengan petak supaya bagian tambahan cepat dipasang.
- Cat mobil (`js/mobil3d.js`): lapisan bening di atas serpih metalik, debu tipis di bagian bawah bodi, dan butir air saat hujan. Terang warna dasar cat dititipkan di kanal alfa supaya lampu kota di `js/sinema.js` tidak memutihkan pantulan.
- Rincian jalan (`pbr/rinci.webp`): butir batu, retak, dan noda yang dihitung dari nol (`flora-skrip/rinci.py`), dipasang menurut letak di dunia.

## Sumber dan lisensi

- Data peta © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright), lisensi ODbL, diolah [Overture Maps](https://overturemaps.org), dengan bangunan dari Google Open Buildings dan Microsoft. Atribusi ini wajib tetap ada, juga di dalam game.
- Letak tujuan, nama usaha, serta lebar gang dari ekspor OpenStreetMap lengkap oleh [HOT](https://data.humdata.org/dataset/hotosm_idn_buildings) (11 Oktober 2026, ODbL). Nama yang tidak ada di OpenStreetMap diambil dari Overture Places dan letaknya bisa meleset. Google Maps tidak dipakai karena [aturannya](https://developers.google.com/maps/documentation/tile/policies?hl=id) melarang data peta diekstrak atau dijiplak.
- Ketinggian dari [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).
- Langit HDRI dan tekstur dari [Poly Haven](https://polyhaven.com), CC0.
- Pohon, rumput, daun teh, noda, dan fasad dari [Poly Haven](https://polyhaven.com) dan [ambientCG](https://ambientcg.com), CC0.
- Katalog bintang XHIP/Hipparcos dari [d3-celestial](https://github.com/ofrohn/d3-celestial), BSD-3-Clause; teks lisensinya ada di `js/bintang-data.js`.
- Cuaca dari [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Layanan gratisnya untuk pemakaian nonkomersial.
- three.js, PeerJS, dan qrcode-generator berlisensi MIT. Huruf Overpass berlisensi SIL OFL. Teks lisensinya ada di `pustaka/`.
- Rekaman suasana di `suara/` dipotong dan diolah ulang dari kumpulan [Blanket](https://github.com/rafaelmardojai/blanket): kota oleh [gezortenplotz](https://freesound.org/people/gezortenplotz/sounds/44796/), hujan oleh [alex36917](https://freesound.org/people/alex36917/sounds/524605/), guruh oleh [Digifish music](https://freesound.org/people/digifishmusic/sounds/41739/) (CC BY); burung oleh kvgarlic, air oleh gluckose, angin oleh felix.blume (CC0); jangkrik oleh Lisa Redfern dan keramaian oleh stephan (domain publik).
- Sebagian besar fasad bangunan dan petak parkir adalah perkiraan.

## Kamera udara
Tekan tombol kamera (atau tombol C) sampai muncul **Kamera udara**. Seret untuk memutar, gulir roda tetikus atau cubit dengan dua jari untuk mengatur tinggi.

Sudut awalnya dipilih sendiri dari belakang mobil, di sisi yang cahayanya menyamping, dan kamera bergeser atau naik bila gedung menutupi pandangan. Di mutu Sedang dan Tinggi, tepi gambar tetap dihaluskan pada resolusi layar penuh walau perangkat sedang berat.
