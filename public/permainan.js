// Daftar permainan yang sudah bisa dimainkan, dengan pengaturannya. Dipakai server dan tampilan.
// Setiap pengaturan: key, judul, pilihan [nilai, label], dan nilai awal.
export const PERMAINAN = [
  {
    id: 'tebak', name: 'Tebak Gambar', about: 'Satu menggambar kata rahasia, satu menebak',
    title: 'Satu menggambar, satu menebak', hint: 'Penggambar dapat kata rahasia. Makin cepat tertebak, makin besar poinnya.',
    rules: 'Kalian bergantian menggambar dan menebak. Kalau tertebak, penebak dapat 5 sampai 10 poin dan penggambar dapat 5.',
    start: 'Mulai main',
    options: [
      { key: 'words', legend: 'Jumlah kata', values: [[4, '4'], [6, '6'], [10, '10']], def: 6 },
      { key: 'dur', legend: 'Waktu per kata', values: [[60, '1 menit'], [90, '1,5 menit'], [120, '2 menit']], def: 90 },
      { key: 'cat', legend: 'Isi kata', values: [['campur', 'Campur'], ['hewan', 'Hewan'], ['benda', 'Benda'], ['makanan', 'Makanan']], def: 'campur' },
    ],
  },
  {
    id: 'lanjut', name: 'Lanjut Gambar', about: 'Satu kertas, gantian meneruskan, gambar bebas',
    title: 'Satu kertas, gantian meneruskan', hint: 'Tidak ada perintah. Gambar apa saja, lalu lihat jadinya setelah diteruskan temanmu.',
    rules: 'Gambar bebas di satu kertas. Dalam satu ronde, kalian masing-masing dapat satu giliran untuk meneruskan gambar.',
    start: 'Mulai menggambar',
    options: [
      { key: 'rounds', legend: 'Jumlah ronde', values: [[2, '2'], [3, '3'], [5, '5'], [8, '8']], def: 3 },
      { key: 'dur', legend: 'Waktu per giliran', values: [[30, '30 detik'], [60, '1 menit'], [90, '1,5 menit']], def: 60 },
    ],
  },
  {
    id: 'ngeles', name: 'Pintu Ngeles', about: 'Teka-teki jebakan, rebutan menjawab duluan',
    title: 'Jawabanmu masuk akal? Berarti salah.', hint: 'Pintu ini punya alasan untuk semuanya. Kalian berebut menebak jawaban ngawurnya.',
    rules: 'Kalian dapat soal yang sama. Yang pertama benar dapat 5 sampai 10 poin. Hati-hati, jawaban yang paling masuk akal biasanya jebakan.',
    start: 'Ketuk pintunya',
    options: [
      { key: 'words', legend: 'Jumlah soal', values: [[5, '5'], [8, '8'], [12, '12']], def: 8 },
      { key: 'dur', legend: 'Waktu per soal', values: [[45, '45 detik'], [60, '1 menit'], [90, '1,5 menit']], def: 60 },
    ],
  },
  {
    id: 'gambar', name: 'Gambar Bareng', about: 'Prompt sama, dua kertas, tiga ronde',
    title: 'Satu prompt, dua gambar', hint: 'Gambar di waktu yang sama, lalu lihat siapa yang paling ngawur.',
    rules: '', start: 'Mulai menggambar',
    options: [
      { key: 'dur', legend: 'Waktu per ronde', values: [[60, '1 menit'], [120, '2 menit'], [180, '3 menit']], def: 120 },
      { key: 'cat', legend: 'Isi prompt', values: [['campur', 'Campur'], ['konyol', 'Konyol'], ['dia', 'Saling gambar']], def: 'campur' },
      { key: 'surprise', legend: 'Gambar lawan main', values: [[false, 'Terlihat live'], [true, 'Kejutan']], def: false },
    ],
  },
];
export const permainan = (id) => PERMAINAN.find((p) => p.id === id);
