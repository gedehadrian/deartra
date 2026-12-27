// Isi Kebijakan Privasi dan Syarat & Ketentuan DeArtra.
// Setiap perubahan isi wajib menaikkan LEGAL_VERSION di lib/constants.js.
// Bagian: { id, title, body: [string | { list: string[] }] }
import { COMPANY, CONTACT } from '../lib/constants.js'

export const privacy = {
  title: 'Kebijakan Privasi',
  intro: `Kebijakan ini menjelaskan data pribadi apa yang dikumpulkan DeArtra, untuk apa, dengan siapa dibagikan, berapa lama disimpan, dan hak kamu atas data tersebut. DeArtra dikelola oleh ${COMPANY.name} (NIB ${COMPANY.nib}) sebagai pengendali data pribadi menurut UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.`,
  sections: [
    {
      id: 'data',
      title: '1. Data yang kami kumpulkan',
      body: [
        {
          list: [
            'Akun: nama tampilan, alamat email, dan kata sandi. Kata sandi disimpan dalam bentuk hash oleh layanan autentikasi; kami tidak bisa melihatnya.',
            'Profil artist: bio dan informasi jasa yang kamu tulis sendiri.',
            'Pesanan: brief, file karya, permintaan revisi, dan riwayat status pesanan.',
            'Pembayaran: nomor invoice, nominal, kanal pembayaran, dan status. Data kartu, rekening, atau dompet digital pembayar diproses oleh DOKU dan tidak kami simpan.',
            'Penarikan dana artist: nama bank, nomor rekening, dan nama pemilik rekening. Ini data keuangan pribadi yang termasuk data pribadi bersifat spesifik.',
            'Verifikasi identitas artist: status verifikasi dan nama sesuai e-KTP. Foto e-KTP, selfie, dan data perangkat saat verifikasi diproses oleh Didit; DeArtra tidak menyimpan foto tersebut.',
            'Pengaduan dan laporan yang kamu kirim lewat halaman Bantuan.',
            'Bukti persetujuan: versi Syarat & Ketentuan dan Kebijakan Privasi yang kamu setujui, serta waktu persetujuannya.',
            'Data teknis: alamat IP dan waktu akses yang dicatat penyedia infrastruktur kami untuk keamanan.',
          ],
        },
        'Sesi login disimpan di penyimpanan lokal browser kamu. Kami tidak memakai cookie iklan atau pelacak pihak ketiga.',
      ],
    },
    {
      id: 'tujuan',
      title: '2. Tujuan dan dasar pemrosesan',
      body: [
        'Kami memproses data hanya untuk tujuan berikut, dengan dasar pemrosesan menurut Pasal 20 UU 27/2022:',
        {
          list: [
            'Menjalankan akun, pesanan, penahanan dana, dan penarikan dana (pelaksanaan perjanjian dengan kamu).',
            'Mencegah penipuan, akun palsu, dan transaksi di luar platform, serta menjaga keamanan sistem (kepentingan yang sah).',
            'Menyimpan catatan transaksi dan menanggapi permintaan aparat berwenang (kewajiban hukum).',
            'Mencatat persetujuanmu saat mendaftar (persetujuan).',
          ],
        },
        'Kami tidak menjual data pribadi dan tidak memakainya untuk iklan.',
      ],
    },
    {
      id: 'berbagi',
      title: '3. Dengan siapa data dibagikan',
      body: [
        {
          list: [
            'Pihak lain dalam pesananmu: artist melihat nama tampilan dan brief klien; klien melihat nama tampilan, profil, dan karya artist.',
            'Supabase (basis data, autentikasi, penyimpanan file; server di Singapura).',
            'Vercel (hosting situs).',
            'DOKU / PT Nusa Satu Inti Artha (pemrosesan pembayaran, penyedia jasa pembayaran berizin Bank Indonesia).',
            'Hostinger (layanan email).',
            'Didit (verifikasi identitas artist: foto e-KTP, selfie, dan data perangkat; diproses di luar Indonesia).',
            'Aparat atau lembaga berwenang, hanya bila diwajibkan peraturan perundang-undangan.',
          ],
        },
        'Data kami disimpan di Singapura, dan verifikasi identitas artist diproses Didit di luar Indonesia. Kami hanya memakai penyedia yang menerapkan enkripsi dan kontrol akses yang memadai.',
      ],
    },
    {
      id: 'retensi',
      title: '4. Berapa lama data disimpan',
      body: [
        {
          list: [
            'Data dan informasi yang terkait transaksi keuangan disimpan paling singkat 10 tahun, sesuai PP No. 80 Tahun 2019.',
            'Data akun dan profil disimpan selama akunmu aktif.',
            'Setelah akun dihapus, data yang tidak wajib disimpan akan dihapus atau dianonimkan paling lambat 30 hari.',
          ],
        },
      ],
    },
    {
      id: 'keamanan',
      title: '5. Keamanan',
      body: [
        'Koneksi ke DeArtra dienkripsi dengan HTTPS. Akses data dibatasi per pengguna dan per peran di tingkat basis data. Kunci rahasia pembayaran disimpan terpisah dari kode, dan setiap notifikasi pembayaran diverifikasi tanda tangan digitalnya.',
        'Verifikasi dua langkah dengan aplikasi autentikator tersedia untuk semua akun dan wajib untuk admin serta untuk menarik dana. Email, nomor HP, dan nomor rekening disamarkan di log sistem.',
        'Bila terjadi kegagalan pelindungan data pribadi, kami memberi tahu pengguna yang terdampak dan lembaga pengawas secara tertulis paling lambat 3 × 24 jam, sesuai Pasal 46 UU 27/2022.',
      ],
    },
    {
      id: 'hak',
      title: '6. Hak kamu',
      body: [
        'Kamu berhak mengakses, memperbaiki, meminta salinan, dan meminta penghapusan data pribadimu, menarik persetujuan, serta mengajukan keberatan atas pemrosesannya.',
        'Nama dan profil bisa kamu ubah sendiri di halaman Pengaturan. Untuk permintaan lain, kirim lewat halaman Bantuan dengan kategori "Data pribadi" atau email ke ' +
          CONTACT.privacy +
          '. Kami menanggapi paling lambat 3 × 24 jam sejak permintaan diterima.',
        'Penghapusan akun tidak menghapus catatan transaksi yang wajib kami simpan menurut hukum.',
      ],
    },
    {
      id: 'anak',
      title: '7. Usia pengguna',
      body: [
        'DeArtra hanya untuk pengguna berusia minimal 18 tahun. Anak di bawah 18 tahun tidak boleh mendaftar atau memakai DeArtra, termasuk dengan izin orang tua atau wali.',
        'Bila kami mengetahui sebuah akun dimiliki oleh anak, akun akan ditutup dan datanya dihapus, kecuali catatan transaksi yang wajib kami simpan menurut hukum. Kamu bisa melaporkannya lewat halaman Bantuan atau email ke ' +
          CONTACT.privacy +
          '.',
      ],
    },
    {
      id: 'perubahan',
      title: '8. Perubahan kebijakan',
      body: [
        'Bila kebijakan ini berubah, kami mengumumkannya di situs dan meminta persetujuan ulang bila perubahannya menyangkut cara data kamu diproses.',
        `Kontak privasi: ${CONTACT.privacy}.`,
      ],
    },
  ],
}

export const terms = {
  title: 'Syarat & Ketentuan',
  intro: `Syarat ini mengatur penggunaan deartra.id, marketplace jasa komisi seni digital yang dikelola ${COMPANY.name} (NIB ${COMPANY.nib}). Dengan mendaftar, kamu menyetujui syarat ini.`,
  sections: [
    {
      id: 'peran',
      title: '1. Peran DeArtra',
      body: [
        'DeArtra mempertemukan klien dengan artist dan menahan pembayaran sampai karya disetujui. Perjanjian pembuatan karya terjadi antara klien dan artist; DeArtra bukan pembuat karya.',
        'Pembayaran diproses oleh DOKU (PT Nusa Satu Inti Artha), penyedia jasa pembayaran berizin Bank Indonesia.',
      ],
    },
    {
      id: 'akun',
      title: '2. Akun',
      body: [
        {
          list: [
            'Kamu wajib berusia minimal 18 tahun dan memberikan data yang benar.',
            'Satu akun untuk satu orang. Kamu bertanggung jawab atas aktivitas di akunmu dan wajib menjaga kerahasiaan kata sandi.',
            'DeArtra dapat meminta artist memverifikasi identitas sebelum jasanya tampil atau sebelum menarik dana.',
          ],
        },
      ],
    },
    {
      id: 'pesanan',
      title: '3. Jasa dan pesanan',
      body: [
        {
          list: [
            'Artist menentukan harga, lama pengerjaan, dan jumlah revisi pada setiap jasa.',
            'Klien menulis brief yang jelas. Pengerjaan dimulai setelah pembayaran terkonfirmasi.',
            'Revisi mengikuti jatah pada jasa dan brief awal. Perubahan di luar brief awal bukan kewajiban artist kecuali disepakati.',
            'Klien diharapkan menanggapi karya yang dikirim dalam 3 hari. Bila klien tidak menanggapi, artist dapat mengajukan peninjauan lewat halaman Bantuan.',
          ],
        },
      ],
    },
    {
      id: 'pembayaran',
      title: '4. Pembayaran, komisi, dan penarikan',
      body: [
        {
          list: [
            'Klien membayar harga yang tertera pada jasa. Biaya transfer dari bank atau aplikasi klien, bila ada, ditanggung klien.',
            'Dana ditahan sampai klien menyetujui karya. Setelah disetujui, 90% harga menjadi saldo artist dan 10% menjadi komisi DeArtra.',
            'Artist dapat menarik saldo ke rekening atas namanya sendiri. Penarikan diproses admin.',
            'Artist bertanggung jawab atas pajak penghasilannya sendiri.',
          ],
        },
      ],
    },
    {
      id: 'batal',
      title: '5. Pembatalan dan pengembalian dana',
      body: [
        {
          list: [
            'Pesanan yang belum dibayar dapat dibatalkan kapan saja oleh klien.',
            'Bila artist tidak mengirim karya sampai 2 hari setelah tenggat, klien berhak atas pengembalian dana penuh.',
            'Pembatalan setelah pembayaran diajukan lewat halaman Bantuan dan ditinjau berdasarkan brief, riwayat pesanan, dan bukti dari kedua pihak.',
            'Pengembalian dana diproses paling lambat 14 hari kerja setelah disetujui.',
          ],
        },
      ],
    },
    {
      id: 'hak-cipta',
      title: '6. Hak cipta dan penggunaan karya',
      body: [
        'Hak cipta atas karya tetap milik artist, kecuali disepakati lain secara tertulis. Setelah pembayaran diteruskan, klien mendapat izin memakai karya final untuk keperluan pribadi dan non-komersial, kecuali jasa menyebut izin komersial.',
        'Artist boleh menampilkan karya di portofolionya kecuali klien meminta sebaliknya sebelum pesanan dibuat. Karya yang belum disetujui tidak boleh dipakai klien.',
      ],
    },
    {
      id: 'konten',
      title: '7. Kebijakan konten',
      body: [
        'Jasa, brief, karya, dan pesan di DeArtra dibuat oleh pengguna. Konten berikut dilarang:',
        {
          list: [
            'Konten seksual yang melibatkan anak dalam bentuk apa pun.',
            'Pornografi dan konten seksual eksplisit.',
            'Kekerasan ekstrem, terorisme, dan ujaran kebencian berbasis SARA.',
            'Perjudian dan konten yang melanggar hukum Indonesia.',
            'Menjiplak karya orang lain, menjual karya yang bukan milik sendiri, atau melanggar hak cipta dan merek.',
            'Menyamar sebagai orang atau artist lain.',
            'Menyebarkan data pribadi orang lain tanpa izin.',
            'Mengajak bertransaksi di luar DeArtra, misalnya meminta transfer langsung atau kontak pribadi untuk menghindari escrow.',
          ],
        },
        'Fanart karakter milik pihak lain menjadi tanggung jawab artist dan klien, dan akan diturunkan bila pemilik hak mengajukan keberatan yang sah.',
      ],
    },
    {
      id: 'laporan',
      title: '8. Pelaporan dan penurunan konten',
      body: [
        'Siapa pun dapat melaporkan jasa atau konten lewat tombol "Laporkan jasa" atau halaman Bantuan. Konten yang terbukti dilarang diturunkan paling lambat 1 × 24 jam sejak laporan diterima, atau 4 jam untuk konten mendesak seperti eksploitasi seksual anak dan terorisme.',
        'Pelanggaran dapat berujung pada penangguhan atau penutupan akun. Dana dari transaksi yang terbukti penipuan dapat dikembalikan kepada pihak yang dirugikan.',
      ],
    },
    {
      id: 'sengketa',
      title: '9. Sengketa',
      body: [
        'Sengketa antara klien dan artist diajukan lewat halaman Bantuan. DeArtra menengahi berdasarkan brief, riwayat pesanan, dan bukti dari kedua pihak, lalu memutuskan apakah dana diteruskan ke artist atau dikembalikan ke klien.',
        'Ketentuan ini tidak menghapus hak kamu menempuh penyelesaian sengketa konsumen atau jalur hukum sesuai peraturan yang berlaku.',
      ],
    },
    {
      id: 'tanggung-jawab',
      title: '10. Batas tanggung jawab',
      body: [
        'Sejauh diizinkan hukum, DeArtra tidak bertanggung jawab atas kualitas artistik di luar brief yang disepakati, dan tidak bertanggung jawab atas transaksi yang dilakukan di luar platform.',
      ],
    },
    {
      id: 'lain',
      title: '11. Lain-lain',
      body: [
        'Syarat ini tunduk pada hukum Republik Indonesia. Bila syarat berubah, kami mengumumkannya di situs sebelum berlaku.',
        `Kontak: ${CONTACT.support}.`,
      ],
    },
  ],
}

// Kebijakan Pengembalian Dana: merinci Syarat & Ketentuan poin 4, 5, 8, dan 9. Detail operasional baru di bagian 5
// (rekening tujuan dan besar pengembalian). Kalau poin-poin S&K itu berubah, halaman ini ikut diubah.
export const refund = {
  title: 'Kebijakan Pengembalian Dana',
  intro: `Kebijakan ini menjelaskan kapan klien berhak atas pengembalian dana, cara mengajukannya, dan berapa lama prosesnya. Kebijakan ini merupakan bagian dari Syarat & Ketentuan deartra.id yang dikelola ${COMPANY.name} (NIB ${COMPANY.nib}).`,
  sections: [
    {
      id: 'dasar',
      title: '1. Dana ditahan sampai karya disetujui',
      body: [
        'Pembayaran klien tidak langsung diteruskan ke artist. Dana ditahan sampai klien menyetujui karya, sehingga selama pesanan berjalan dana masih bisa dikembalikan bila syarat di bawah terpenuhi.',
      ],
    },
    {
      id: 'kapan',
      title: '2. Kapan dana dikembalikan',
      body: [
        {
          list: [
            'Sebelum membayar: pesanan dapat dibatalkan kapan saja tanpa biaya.',
            'Artist tidak mengirim karya sampai 2 hari setelah tenggat: klien berhak atas pengembalian dana penuh.',
            'Pembatalan atau sengketa setelah pembayaran: diajukan lewat halaman Bantuan, lalu ditinjau berdasarkan brief, riwayat pesanan, dan bukti dari kedua pihak. DeArtra memutuskan apakah dana diteruskan ke artist atau dikembalikan ke klien.',
            'Setelah klien menyetujui karya, dana sudah diteruskan ke artist. Pengembalian hanya dapat dilakukan bila transaksi terbukti penipuan.',
          ],
        },
      ],
    },
    {
      id: 'tidak',
      title: '3. Yang tidak termasuk',
      body: [
        {
          list: [
            'Perubahan permintaan di luar brief awal yang tidak disepakati artist.',
            'Ketidakpuasan selera setelah jatah revisi pada jasa terpakai sesuai brief.',
            'Transaksi yang dilakukan di luar DeArtra.',
          ],
        },
      ],
    },
    {
      id: 'cara',
      title: '4. Cara mengajukan',
      body: [
        `Masuk ke akunmu, buka halaman Bantuan, pilih kategori "Masalah pesanan atau pembayaran", lalu sertakan kode pesanan dan alasannya. Kamu juga dapat mengirim email ke ${CONTACT.support}. Pengaduan ditanggapi paling lambat 1 × 24 jam.`,
      ],
    },
    {
      id: 'proses',
      title: '5. Waktu dan besar pengembalian',
      body: [
        {
          list: [
            'Pengembalian dana diproses paling lambat 14 hari kerja setelah disetujui.',
            'Dana dikembalikan ke rekening atas nama klien yang dicantumkan saat pengajuan.',
            'Besar pengembalian adalah harga pesanan. Biaya transfer dari bank atau aplikasi klien saat membayar tidak termasuk.',
          ],
        },
      ],
    },
  ],
}
