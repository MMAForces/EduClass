/* =====================================================================
 * EduClass — logika/skema.js  (= Logika_Skema.gs)
 * Skema database Google Sheets (PRD §4.1 + modul tambahan).
 * Kolom pertama setiap tab = kunci unik. Semua sel diformat teks (@)
 * agar nomor HP, periode "2026-12", dan kode tidak diubah Sheets.
 * Tambah kolom baru di AKHIR daftar → jalankan migrasiSkema() (aman diulang).
 * ===================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {}; CC.def = CC.def || function (n, o) { CC.A[n] = o; }; CC.SEMUA = CC.SEMUA || ['admin', 'tutor', 'siswa', 'ortu']; CC.STAF = CC.STAF || ['admin', 'tutor'];
CC.SKEMA = {
  Users: ['id_user', 'nama', 'email', 'role', 'status', 'hp', 'dibuat', 'login_terakhir'],
  Kredensial: ['id_user', 'pass_hash', 'pass_salt', 'gagal', 'kunci_sampai'],
  Siswa: ['id_siswa', 'id_user', 'nama', 'jenjang', 'sekolah', 'hp', 'id_orang_tua', 'status', 'tanggal_daftar'],
  Tutor: ['id_tutor', 'id_user', 'nama', 'mapel', 'status'],
  Program: ['id_program', 'nama_paket', 'mapel', 'jenjang', 'durasi', 'biaya'],
  Kelas: ['id_kelas', 'id_program', 'id_tutor', 'nama_kelas', 'jadwal', 'kapasitas', 'status'],
  Pendaftaran: ['id_daftar', 'id_siswa', 'id_kelas', 'tanggal_mulai', 'status'],
  Playlist: ['id_playlist', 'judul', 'mapel', 'jenjang', 'kelas', 'deskripsi', 'dibuat_oleh', 'dibuat'],
  Materi: ['id_materi', 'id_playlist', 'mapel', 'jenjang', 'judul', 'tipe', 'link_video', 'id_video', 'episode', 'durasi_menit', 'id_file_drive', 'url_dokumen', 'deskripsi', 'dibuat_oleh', 'dibuat'],
  Progres: ['id_progres', 'id_siswa', 'id_materi', 'status', 'tanggal_selesai'],
  Soal: ['id_soal', 'mapel', 'tingkat', 'kesulitan', 'tipe', 'pertanyaan', 'opsi', 'kunci', 'pembahasan', 'dibuat_oleh', 'dibuat'],
  Ujian: ['id_ujian', 'id_kelas', 'judul', 'mapel', 'durasi', 'waktu_buka', 'waktu_tutup', 'status', 'soal', 'acak', 'kkm', 'dibuat_oleh', 'dibuat'],
  Hasil_Ujian: ['id_hasil', 'id_siswa', 'id_ujian', 'skor', 'benar', 'total', 'mulai', 'tanggal', 'status', 'detail_jawaban'],
  Peringkat: ['id_peringkat', 'id_siswa', 'id_kelas', 'periode', 'skor_rata', 'peringkat', 'dari', 'selisih_improvement', 'peringkat_improvement', 'jumlah_ujian', 'skor_terakhir', 'dihitung'],
  Tagihan: ['id_tagihan', 'id_siswa', 'jenis', 'periode', 'kode_tagihan', 'nama_tagihan', 'jumlah_asal', 'potongan', 'nominal', 'alasan_potongan', 'jatuh_tempo', 'status_bayar', 'tanggal_terbit', 'tanggal_lunas', 'diterbitkan_oleh', 'keterangan'],
  Pembayaran: ['id_bayar', 'id_tagihan', 'id_siswa', 'jumlah', 'metode', 'no_referensi', 'id_file_bukti', 'status', 'tanggal', 'diunggah_oleh', 'diverifikasi_oleh', 'diverifikasi_pada', 'catatan', 'grup_bayar', 'no_kwitansi'],
  Potongan: ['id_potongan', 'id_siswa', 'tipe', 'nilai', 'berlaku', 'mulai', 'sampai', 'alasan', 'aktif', 'dibuat_oleh', 'dibuat'],
  ReminderLog: ['id_reminder', 'jenis', 'id_siswa', 'id_tagihan', 'tanggal'],
  Pengumuman: ['id_info', 'judul', 'isi', 'target', 'tanggal', 'oleh', 'oleh_id'],
  Log_Aktivitas: ['id_log', 'waktu', 'id_user', 'nama', 'aksi', 'entitas', 'detail'],
  Pengaturan: ['kunci', 'nilai'],
  AntrianNotif: ['id_antrian', 'kanal', 'tujuan', 'nama', 'subjek', 'pesan', 'event', 'ref_id', 'blast_id', 'status', 'percobaan', 'respon', 'dibuat', 'dikirim'],
  BlastWA: ['id_blast', 'judul', 'pesan', 'sasaran', 'total', 'terkirim', 'gagal', 'ukuran_batch', 'jeda_detik', 'status', 'oleh', 'tanggal', 'selesai'],
  CRM_Kontak: ['id_kontak', 'nama', 'email', 'no_wa', 'segmen', 'sumber', 'ref_id', 'tag', 'status_wa', 'cek_wa', 'opt_out', 'catatan', 'jumlah_pesan', 'terakhir_dihubungi', 'info', 'dibuat', 'diperbarui'],
  CRM_Interaksi: ['id_interaksi', 'id_kontak', 'kanal', 'arah', 'ringkasan', 'ref_id', 'oleh', 'tanggal']
};
/* Tab yang hanya ditambah di akhir (tidak dimuat utuh saat menulis) */
CC.TAB_AKHIR = { Log_Aktivitas: 1 };
/* Tab yang dirapikan otomatis (baris lama selesai dihapus) */
CC.TAB_RAPIKAN = { AntrianNotif: { status: ['Terkirim', 'Batal', 'Gagal'], kolomTgl: 'dibuat', hari: 30 } };
