// Daftar pintu di lobi. Dipakai server dan tampilan. Kalau sebuah kegiatan sudah jadi, beri `open: true`
// dan sambungkan layarnya di src/room.js (tryEnter) dan public/app.js.
export const PINTU = [
  { id: 'gambar', name: 'Gambar Bareng', about: 'Prompt sama, dua kertas, tiga ronde', color: '#e8574a', open: true },
  { id: 'kenal', name: 'Seberapa Kenal Kamu', about: 'Tebak jawaban satu sama lain', color: '#7b4bb3' },
  { id: 'foto', name: 'Photobooth', about: 'Foto berdua di detik yang sama', color: '#3f9fb0' },
  { id: 'tantangan', name: 'Truth or Dare', about: 'Jujur atau terima tantangan', color: '#d8407f' },
  { id: 'kenangan', name: 'Buku Kenangan', about: 'Semua gambar dan foto kalian', color: '#7aa52f' },
  { id: 'kerjasama', name: 'Kerja Sama', about: 'Lewati rintangan berdua', color: '#d98a2b' },
];
