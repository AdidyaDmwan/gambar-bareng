# Yuzui

Tempat main jarak jauh untuk dua orang, lewat browser di HP atau laptop. Nama, karakter, dan gambarnya orisinal.

Satu orang membuka rumah dan membagikan kode 4 huruf. Di lobi, satu orang memilih permainan dan yang lain menekan "Ikut main". Setelah selesai main, keduanya bisa kembali ke lobi tanpa kode baru.

Selama berada di rumah yang sama, tombol obrolan membuka chat teks dan voice note (maksimal 1 menit) di semua permainan.

Permainan yang sudah ada:

- **Tebak Gambar**: satu pemain menggambar kata rahasia, yang lain mengetik tebakan, lalu gantian. Kata rahasia tidak pernah dikirim ke browser penebak sebelum gilirannya selesai.
- **Lanjut Gambar**: satu kertas tanpa prompt. Pemain bergantian meneruskan gambar selama jumlah ronde yang dipilih.
- **Pintu Ngeles**: teka-teki jebakan. Keduanya dapat soal yang sama dan berebut menjawab duluan. Jawaban yang masuk akal biasanya jebakan, dan alasan kocaknya muncul setelah soal selesai. Jawaban tidak pernah dikirim ke browser sebelum itu.
- **Gambar Bareng**: prompt yang sama, dua kertas, 3 ronde.

## Meng-online-kan (gratis)

Perlu akun [Cloudflare](https://dash.cloudflare.com/sign-up) dan [Node.js](https://nodejs.org) 22 atau lebih baru. Di folder ini:

```bash
npm install
npx wrangler login
npx wrangler deploy
npx wrangler secret put SITE_PASSWORD
```

Perintah terakhir meminta kata sandi website. Buat yang panjang, dan jangan pakai kata sandi akun lain. Sebelum diisi, website menolak semua orang. Alamatnya muncul setelah `deploy`, berakhiran `.workers.dev`.

Setiap `deploy` punya nomor versi sendiri. Halaman yang masih terbuka memuat ulang dirinya setelah tersambung ke versi baru, jadi tidak perlu Ctrl+F5.

Mengganti kata sandi dengan perintah yang sama akan mengeluarkan semua perangkat yang sudah masuk.

## Mencoba di laptop sendiri

```bash
cp .dev.vars.example .dev.vars
npm run dev
```

Buka http://localhost:8787 dengan kata sandi `coba-lokal`. Untuk bermain sendirian, buka jendela kedua dalam mode samaran.

`npm test` menjalankan delapan tes sekaligus, masing-masing dengan dua browser. Isi `CHROME` dengan lokasi Chrome, dan biarkan `npm run dev` tetap berjalan.

## Isi folder

- `src/words.js`: kata rahasia Tebak Gambar dan pemeriksa tebakan, silakan tambah
- `src/soal.js`: soal, jebakan, jawaban, dan alasan Pintu Ngeles, silakan tambah
- `src/prompts.js`: daftar prompt Gambar Bareng, silakan tambah
- `public/permainan.js`: daftar permainan di lobi dan pilihan pengaturannya
- `src/room.js`: aturan permainan, waktu, dan sinkronisasi
- `src/worker.js`, `src/auth.js`: kunci kata sandi dan alamat halaman
- `public/art.js`: tokoh, sampul, dan stiker
- `public/tokoh/`: gambar tokoh hasil render dan letak matanya
- `seni/tokoh.py`: bentuk ketiga tokoh, dirender dengan Blender. `pip install bpy pillow`, lalu `python3 seni/tokoh.py hasil` dan `python3 seni/pasang.py hasil`
- `public/board.js`: kanvas, kuas, ember warna, dan undo
- `public/chat.js`: chat dan voice note
- `public/gerak.js`: animasi dan umpan balik sentuhan, mati otomatis kalau perangkat meminta gerak dikurangi
- `public/app.js`, `public/style.css`: tampilan

Lewat tombol profil di lobi, setiap pemain bisa memakai gambar dari perangkatnya sebagai karakter. Gambar itu tersimpan di browser pemain dan di room, tidak pernah di repo ini.

Di Tebak Gambar, pesan penggambar yang memuat kata rahasia ditolak server. Voice note penggambar menunggu di browsernya dan baru terkirim setelah kata itu selesai, karena isi suara tidak bisa diperiksa.

Di Pintu Ngeles, pesan yang memuat jawaban benar ditolak selama soal berjalan. Voice note tetap boleh, karena belum ada pemain yang tahu jawabannya.

Room menyimpan 100 pesan dan 30 voice note terakhir. Server menyimpan gambar dan obrolan sementara, lalu menghapusnya setelah room tidak dipakai sekitar 24 jam. Font Bangers, Nunito, dan VT323 memakai lisensi OFL (`public/fonts/OFL.txt`).
