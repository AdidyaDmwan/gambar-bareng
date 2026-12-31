// Soal Pintu Ngeles, semuanya tulisan sendiri. Silakan tambah.
// Satu baris: pertanyaan | jawaban yang terpikir duluan (jebakan) | jawaban benar | alasannya.
// Jebakan dan jawaban benar harus sama panjang dan punya minimal dua huruf yang sama di posisi yang sama,
// karena huruf yang dibuka di awal harus cocok untuk keduanya.
const BARIS = `
Lapar tengah malam, saya langsung pergi ke... | dapur | kasur | Malas masak. Tidur lagi saja, bangun-bangun sudah sarapan.
Hujan turun deras. Supaya tidak basah, Pak Udin cepat-cepat buka... | payung | warung | Warungnya beratap. Pak Udin kering, yang berteduh malah jajan.
Sebelum lari pagi, pastikan sudah mengikat... | sepatu | sepupu | Kalau tidak diikat, dia ikut lari lalu minta dibelikan jajan.
Besok ujian. Supaya tidurnya nyenyak, siapkan dulu... | bantal | mental | Bantalnya sudah empuk dari dulu. Yang belum siap itu kamu.
Di antara lampu merah dan lampu hijau, ada... | kuning | kucing | Dia menyeberang pelan-pelan. Makanya semua mobil berhenti.
Mangganya tinggi sekali. Untuk memetiknya, pakai... | galah | gajah | Belalainya panjang, dan yang punya pohon tidak berani menegur.
Mau naik ke atap? Paling gampang lewat... | tangga | mangga | Lewat pohon mangga. Tangganya dipinjam tetangga dan belum kembali.
Rapatnya tiga jam. Supaya aman dari kantuk, Budi menyiapkan... | kopi | topi | Budi tetap tidur, tetapi matanya tidak kelihatan bos.
Tangan kanan Nenek penuh tanah. Sekarang ia mencari... | sabun | kebun | Baru satu tangan yang kotor. Tanggung, sekalian mencangkul.
Jemuran cepat-cepat diangkat, soalnya di luar ada... | hujan | hutan | Rumahnya di tengah hutan. Telat sedikit, celananya dipakai monyet.
Tok, tok, tok! Tengah malam begini Kakek mengetuk... | pintu | hantu | Hantunya yang mulai duluan. Kakek cuma membalas.
Kamar mendadak gelap. Benda pertama yang saya cari adalah... | lampu | bambu | Buat menekan sakelar dari kasur. Malas berdiri.
Di luar dingin. Tunggu sebentar, saya mau ambil... | jaket | paket | Isinya jaket. Kurirnya masih di depan pagar.
Habis lewat jalan berlumpur, yang harus dicuci adalah yang... | motor | kotor | Yang bersih buat apa dicuci?
Nasi yang belum matang itu masih... | beras | keras | Sudah ditunggu dua jam. Ternyata kabelnya belum dicolok.
Menu sarapan paling cocok untuk hari Minggu adalah... | telur | tidur | Bangunnya jam dua belas, sekalian makan siang.
Hari Senin terasa berat karena harus bertemu lagi dengan... | kantor | mantan | Kantornya biasa saja. Mantannya duduk di meja sebelah.
Perut lapar, tudung saji dibuka, ternyata isinya cuma... | nasi | basi | Dimasak hari Kamis. Sekarang juga Kamis, tapi Kamis yang lain.
Malam ini terang sekali. Yang bersinar di atas atap itu... | bulan | bukan | Bukan bulan. Itu Kakek sedang membetulkan genteng pakai senter.
Halaman penuh rumput liar. Supaya bersih, Nenek mengeluarkan... | sapu | sapi | Rumputnya habis dimakan. Halamannya bersih, cuma ada oleh-olehnya.
Sambalnya hambar. Yang mengulek pasti kurang... | garam | geram | Kalau hatinya tenang, cabainya tidak hancur.
Teh di kafe itu tidak enak karena kebanyakan... | gula | gaya | Gelasnya setinggi vas bunga, tehnya dua sendok.
Motor Kakek maju, berhenti, maju lagi. Ini pasti gara-gara... | bensin | bersin | Setiap kali bersin, tangannya ikut menarik gas.
Sudah tiga kali diketuk, pintu rumahnya tetap tertutup. Rupanya saya masih... | dikunci | dibenci | Pintunya tidak dikunci. Orangnya yang belum memaafkan.
Baru jam sembilan pagi uangnya sudah habis. Dia pasti baru dari... | pasar | pacar | Kalau di pasar, harganya masih bisa ditawar.
Ke pantai paling enak pakai... | sandal | santai | Pakai santai saja. Sandalnya hanyut di menit pertama.
Liburan tahun ini kami sekeluarga rebahan di... | pantai | lantai | Dingin, gratis, dan tidak perlu macet-macetan.
Setelah sejam berdiri di kereta, Nenek akhirnya dapat... | kursi | puisi | Kursinya tetap tidak ada. Seorang penumpang menulis puisi tentang betisnya.
Semalam sebelum ujian, Budi menghabiskan sepuluh... | buku | kuku | Digigit karena panik. Bukunya masih disegel plastik.
Baru jam sebelas siang, tetapi perut saya sudah... | lapar | lebar | Laparnya sudah diurus dari jam delapan. Berkali-kali.
Kakek memanjat pohon sambil mengangkat HP. Dia sedang mencari... | sinyal | sandal | Sandalnya tersangkut di dahan. HP-nya buat senter.
Uang tinggal lima ribu. Cukupnya cuma buat... | pulsa | puasa | Dibelikan pulsa pun besok tidak makan. Hasilnya sama.
Setiap malam tahun baru, yang selalu naik adalah... | harga | warga | Naik ke atap, mau lihat kembang api.
Perjalanan pulang delapan jam itu melelahkan karena panjangnya... | kereta | cerita | Keretanya cuma dua gerbong. Penumpang di sebelah yang tidak berhenti bicara.
Tiba di hotel tengah malam, Nenek langsung menanyakan... | kamar | kabar | Resepsionisnya teman SD. Ngobrolnya sampai subuh.
Rak dapur itu roboh karena terlalu banyak... | piring | miring | Piringnya cuma satu. Itu pun ikut meluncur.
Rencana kemahnya sudah matang. Langkah pertama adalah... | tenda | tunda | Rencananya memang sudah matang, sejak tujuh tahun lalu.
Hidungnya merah, suaranya aneh, dan anak-anak menjauh. Itu karena dia... | badut | batuk | Sekalian pilek. Tolong pakai masker.
Setiap tanggal satu, seisi kantor menunggu... | gajian | tarian | Bosnya menari dulu, supaya orang lupa gajinya telat.
Kalau ditiup terus makin besar, lama-lama meletus. Itulah... | balon | calon | Calon ketua kelas yang kebanyakan dipuji.
Menjelang ulang tahun pacarnya, dia sibuk menunggu... | kado | kode | Pacarnya sudah tiga kali menghela napas di depan toko sepatu.
Nenek memotong bawang sambil menangis. Yang salah bukan bawangnya, tetapi... | pisau | risau | Bawangnya cuma alasan supaya tidak ditanya.
Listrik mati, rumah langsung terasa... | gelap | gerah | Kipasnya ikut mati. Gelapnya nanti, ini masih jam satu siang.
Kelelawar baru boleh keluar rumah kalau sudah... | malam | makan | Ibunya galak soal sarapan.
Dua puluh tahun jadi nelayan, yang paling banyak ia dapat adalah... | ikan | uban | Ikannya pintar-pintar. Yang bertambah cuma umur.
Modal utama penyanyi kafe itu adalah... | suara | suami | Suaminya yang punya kafe.
Baju yang sudah disetrika harus dibawa ke mana? | lemari | kemari | Mau saya pakai sekarang.
Tukang pos itu mengetuk pintu lalu meminta... | surat | sikat | Dia habis menginjak sesuatu di halaman rumahmu.
Anak itu berani naik panggung sendirian. Modalnya cuma... | gitar | getar | Lututnya. Ini panggung pertamanya.
Sudah dua jam kucing itu duduk diam menunggu... | tikus | tiket | Antreannya nomor 84. Keretanya berangkat jam tujuh.
Para pendaki itu tersesat karena lupa membawa... | kompas | kompor | Mereka lapar, lalu berjalan mengikuti bau mi instan orang lain.
Dari jendela kamarnya, Kakek melambai setiap kali ada yang lewat. Itu... | pesawat | perawat | Kamarnya di rumah sakit. Kakek sehat, cuma suka buburnya.
Pergi tidak bawa payung. Begitu sampai rumah, saya pasti... | basah | salah | Di rumah ada yang sudah menunggu untuk bilang, "Kan tadi sudah dibilangin."
Banteng itu mengamuk melihat kainnya, sebab kainnya... | merah | murah | Banteng juga punya selera.
Daripada bosan di rumah, lebih baik kita... | jalan | jajan | Jalannya cuma sampai gerobak depan.
Pakai topi lebar, bertelanjang kaki, berdiri di tengah sawah. Dia seorang... | petani | penari | Awalnya cuma berdiri. Lalu kakinya digigit lintah.
Setiap sore Kakek duduk di... | taman | teman | Temannya sebenarnya keberatan, tetapi tidak enak bilang.
Layangan itu tidak mau terbang karena tidak ada... | angin | ingin | Dia takut ketinggian. Jangan dipaksa.
Siang sepanas ini, yang paling saya butuhkan adalah... | kipas | napas | Kipas masih bisa dicicil.
"Pelayan! Kenapa ada ... di sup saya?" | lalat | salad | Pesanannya tertukar dengan meja sebelah.
Setelah hari Rabu, muncullah... | kamis | kumis | Cukurnya hari Senin. Dua hari sudah tumbuh lagi.
Yang membuat karyawan itu kuat sampai akhir pekan adalah... | jumat | jimat | Isinya foto kasur.
Burung-burung itu terbang ke selatan untuk mencari ... baru. | musim | musuh | Yang di utara sudah kalah semua.
Dinosaurus tidak pernah kelihatan lagi karena sudah... | punah | lunas | Dulu lari ke sana kemari dikejar penagih utang. Sekarang tenang di rumah.
Domba itu keluar dari tukang cukur tanpa... | bulu | malu | Dia malah minta difoto dari samping.
Setelah sebulan diet, Budi jadi makin... | kurus | lurus | Jalannya ke kulkas. Dulu masih pura-pura ambil minum.
Kapal itu karam di tengah laut karena... | badai | lalai | Kaptennya memancing lewat lubang di lantai, lalu lupa menutupnya lagi.
Badan pegal-pegal setelah angkat barang? Yang kamu butuhkan adalah... | obat | otot | Selama ini yang bekerja cuma tulang dan niat.
Setiap pagi, toko kue itu menghasilkan banyak... | roti | rugi | Yang jaga toko sarapannya di situ juga.
Beruang itu berdiri di depan sarang lebah. Dia mau... | madu | maju | Antreannya panjang. Di depannya masih ada tiga beruang lagi.
Ada yang berenang di kolam sambil mengomel. Itu pasti... | bebek | nenek | Sandalnya hanyut, dan yang disalahkan Kakek.
Jam lima pagi sudah berisik membangunkan orang serumah. Itu suara... | ayam | ayah | Ayamnya sendiri masih tidur.
Butuh tiga jam mendaki untuk sampai ke puncak... | gunung | gudang | Barangnya ditumpuk sejak Kakek masih bujangan.
Di pelabuhan, semua orang bertanya ... berangkat. | kapal | kapan | Kapalnya sudah kelihatan dari tadi. Jamnya yang belum.
Maling itu batal masuk rumah karena terhalang... | pagar | pasar | Ada pasar malam di ujung jalan. Dia jajan, kekenyangan, lalu pulang.
Di hari jadi mereka, dia datang ke rumah pacarnya membawa... | bunga | buaya | Katanya ingin beda dari yang lain. Ya, memang beda.
Kata dokter gigi, yang bermasalah itu bagian... | gigi | gaji | Giginya sehat semua. Yang bikin ngilu tagihannya.
Penjaga gawang itu gagal menangkap... | bola | bolu | Ibunya melempar bekal dari tribun. Padahal masih hangat.
Penyerang itu menangis tersedu-sedu di depan... | gawang | bawang | Pertandingannya sudah selesai. Dia sedang membantu ibunya di dapur.
Bus tua itu masih bisa berjalan karena ada... | sopir | sihir | Sopirnya turun beli gorengan dari tadi. Jangan tanya-tanya.
Terlalu lama berdiri di kebun bunga, akhirnya saya diserang... | lebah | lelah | Lebahnya ramah. Umur saya yang tidak.
Burung itu mengumpulkan ranting, jerami, dan sisa kain untuk membuat... | sarang | sarung | Sarangnya sudah jadi, tetapi anaknya kedinginan.
Pulang dari pantai, yang masih menempel di kaki saya adalah... | pasir | kasir | Es kelapanya belum saya bayar.
Berjalan di pantai malam-malam, kaki saya tersandung... | batu | bahu | Pemiliknya sedang tidur di pasir. Sekarang sudah bangun.
Ada keributan di sekolah. Rupanya ada yang pecah, yaitu... | gelas | kelas | Separuh mau belajar, separuh mau pulang.
Seharian di taman safari, semua pengunjung menunggu munculnya... | singa | senja | Singanya tidur terus. Akhirnya yang difoto matahari terbenam.
Mobil kami berhenti di tengah hutan karena di depan ada... | macan | macet | Macannya sudah lewat. Yang memotret belum selesai.
Di undangannya tertulis: datang jam tujuh, ada... | pesta | pasta | Cuma pasta. Setelah piringnya kosong, semua disuruh pulang.
Nenek menyapu rumah dan menyeduh teh, sebab sebentar lagi datang... | tamu | tahu | Masih panas, baru diangkat dari wajan. Tehnya buat teman makan.
Yang membuat penumpang tenang selama terbang adalah... | pilot | pijat | Pramugaranya dulu tukang urut.
Sampai di puncak gunung, saya tidak melihat apa-apa karena... | kabut | takut | Mata saya sudah tertutup sejak dari bawah.
Kakek tidak mau memanjat pohon lagi karena takut... | jatuh | jenuh | Hari ini saja sudah tujuh kali.
Pelari itu menang karena larinya paling... | cepat | tepat | Peserta lain lari ke arah yang salah.
Setelah makan ramai-ramai di restoran, tibalah saatnya semua orang... | bayar | bubar | Tinggal kamu yang masih duduk di meja. Selamat.
Teman lama tiba-tiba menelepon. Ujung-ujungnya pasti minta... | utang | ulang | Sinyalnya jelek. "Halo? Tadi bilang apa?"
Gajinya kecil, tetapi bisa punya tiga mobil. Orangnya pasti... | hemat | hebat | Tiga-tiganya belum lunas, dan penagihnya belum pernah berhasil menemukan dia.
Dari tadi Budi tidak mau berdiri dari kursinya karena... | malas | mulas | Bergerak sedikit saja, urusannya bisa panjang.
Baru sesuap sambal, Kakek langsung melompat dari kursi. Penyebabnya... | pedas | pegas | Pegas kursinya copot. Sambalnya biasa saja.
Semangka itu cuma saya cicipi sedikit. Ternyata sudah... | manis | habis | Sedikit-sedikit, tetapi dari jam dua siang.
Kakek selalu memakai topi karena kepalanya... | botak | kotak | Rambutnya lebat. Topinya harus dipesan khusus.
`;
export const SOAL = BARIS.trim().split('\n');
export const urai = (baris) => { const [q, trap, text, why] = baris.split('|').map((s) => s.trim()); return { q, trap, text, why }; };
/** Posisi huruf yang sama di jebakan dan jawaban benar. */
export const kembar = ({ trap, text }) => [...text].map((c, i) => i).filter((i) => trap[i] === text[i]);
