// Kata rahasia untuk Tebak Gambar, silakan tambah. Jawaban lain yang juga benar ditulis setelah tanda |.
const list = (s) => s.split(',').map((w) => w.trim()).filter(Boolean);
export const KATA = {
  hewan: list(`kucing, anjing, gajah, jerapah, kelinci, kura-kura|penyu, ular, buaya, singa, harimau|macan, zebra, monyet|kera, kuda, sapi, kambing,
    babi, ayam, bebek, burung hantu, penguin|pinguin, merak, elang, ikan hiu|hiu, ikan paus|paus, lumba-lumba, gurita, kepiting, udang, bintang laut, ubur-ubur,
    kupu-kupu, lebah|tawon, semut, laba-laba, nyamuk, siput|bekicot|keong, katak|kodok, cicak, bunglon, landak, tupai|bajing, kelelawar, beruang, panda, koala,
    kanguru, unta, badak, kuda nil, rusa, serigala, tikus, dinosaurus, kecoa|kecoak, belalang, ulat`),
  benda: list(`payung, kacamata, sepatu, sandal, topi, tas, jam tangan, jam dinding, kursi, meja, lemari, kasur|ranjang|tempat tidur, bantal, lampu, lilin, kipas angin|kipas, televisi|tv,
    kulkas, setrika, gunting, pensil, penghapus, buku, gitar, piano, drum, kamera, laptop, telepon|hp|ponsel|handphone, kunci, gembok, palu, gergaji, paku,
    tangga, ember, sapu, sikat gigi, sabun, handuk, sisir, cermin|kaca, sendok, garpu, pisau, panci, teko, gelas, botol, balon, layang-layang, bola, raket,
    sepeda, sepeda motor|motor, mobil, bus|bis, kereta api|kereta, pesawat|pesawat terbang, helikopter, kapal|perahu|kapal laut, roket, traktor, jangkar, teropong, mikroskop, magnet, dompet, cincin, mahkota, pedang, bendera,
    amplop, kado|hadiah, tenda, tongkat, robot`),
  makanan: list(`pisang, apel, semangka, nanas, jeruk, anggur, stroberi, mangga, durian, kelapa, alpukat, ceri, wortel, jagung, cabai|cabe, tomat, terong, brokoli, bawang, jamur,
    kentang goreng, telur|telur ceplok, ayam goreng, sate, bakso, nasi goreng, mi|mie, burger|hamburger, pizza, hot dog, donat, roti, kue ulang tahun|kue tart|kue, es krim, permen, permen lolipop|lolipop, cokelat|coklat,
    kopi, teh, susu, jus jeruk, keju, sushi, sosis, popcorn, kerupuk, biskuit`),
  lain: list(`matahari, bulan, bintang, pelangi, awan, hujan, petir|kilat, gunung, pantai, pulau, air terjun, gunung berapi|gunung meletus, pohon, bunga, kaktus, api, salju, manusia salju, ombak,
    rumah, sekolah, rumah sakit, jembatan, menara, kastel|istana, mercusuar, kolam renang, pemadam kebakaran, dokter, polisi, guru, petani, nelayan, koki, astronot|astronaut, badut, bajak laut,
    penyihir, hantu, vampir, putri duyung, naga, unicorn, alien, raja, bayi, kakek, nenek, gigi, mata, hidung, telinga, tangan, kaki, tengkorak, berenang, memancing, tidur, menangis, menari, sepak bola,
    bulu tangkis|badminton, bola basket|basket, kincir angin, komidi putar, lampu lalu lintas|lampu merah, api unggun, ayunan`),
};
const plain = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}
/** Benar kalau pesan memuat jawabannya sebagai kata utuh. "rapi" tidak dianggap memuat "api". */
export function memuat(message, answers) {
  const words = String(message).toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').split(/[^a-z0-9]+/).filter(Boolean), right = answers.map(plain), whole = words.join('');
  if (right.some((a) => a.length > 4 && whole.includes(a))) return true;
  return words.some((_, i) => { let run = ''; return words.slice(i).some((w) => right.includes((run += w))); });
}
/** 'benar', 'hampir', atau 'salah'. Spasi, tanda hubung, dan huruf besar tidak berpengaruh. */
export function periksa(guess, answers) {
  const g = plain(guess), right = answers.map(plain);
  if (right.includes(g)) return 'benar';
  return right.some((a) => a.length > 3 && distance(g, a) <= (a.length > 7 ? 2 : 1)) ? 'hampir' : 'salah';
}
