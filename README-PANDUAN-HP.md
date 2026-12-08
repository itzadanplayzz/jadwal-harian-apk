# Jadwal Harian — Panduan Build APK dari HP (Tanpa Laptop)

> **Yang kamu dapatkan di sini:** proyek Capacitor lengkap + workflow GitHub Actions yang otomatis membuat APK.
> **Yang TIDAK kamu dapatkan di sini:** file APK yang sudah jadi. APK dibuat di server GitHub (cloud), bukan di HP ini — karena HP tidak bisa menjalankan Android Studio. Ikuti langkah di bawah, semua bisa dilakukan dari browser HP.

---

## 0. Yang perlu disiapkan di HP

- HP Android dengan Chrome (atau browser lain).
- Akun Google / email untuk daftar GitHub (gratis).
- Koneksi internet yang stabil dan ruang kosong minimal 500 MB untuk download APK.
- File ZIP proyek ini: `jadwal-harian-apk.zip` (sudah disiapkan).

---

## 1. Download ZIP proyek

1. Download `jadwal-harian-apk.zip` ke HP.
2. Buka aplikasi **File / Files** di HP, cari file ZIP itu, tap lalu pilih **Ekstrak / Extract** (kalau tidak ada tombol ekstrak, install aplikasi gratis **RAR** atau **ZArchiver** dari Play Store).
3. Hasilnya adalah folder `jadwal-harian-apk/` berisi:
   - `www/` — aplikasi webnya (`index.html`, `app.js`, `style.css`)
   - `package.json` dan `capacitor.config.json` — identitas aplikasi (`com.akun.jadwalharian`)
   - `scripts/patch-manifest.js` — penambah izin notifikasi & alarm
   - `.github/workflows/build-apk.yml` — perintah build otomatis di GitHub
   - File ini (`README-PANDUAN-HP.md`)

---

## 2. Buat akun GitHub dari HP

1. Buka Chrome, pergi ke **github.com**.
2. Tap **Sign up**, isi email, password, dan username. Ikuti verifikasi.
3. Kalau sudah punya akun, langsung **Sign in** saja.
4. Verifikasi email kalau diminta (cek inbox).

> GitHub gratis. Tidak perlu kartu kredit untuk build APK ini.

---

## 3. Buat repository baru

1. Di github.com, tap tombol **+** (pojok kanan atas) → **New repository**.
2. Isi:
   - **Repository name:** `jadwal-harian-apk`
   - Pilih **Public** (paling mudah; Private juga bisa, tapi pastikan Actions tetap aktif).
   - **Jangan** centang “Add a README file” — biarkan kosong supaya upload nanti tidak bentrok.
3. Tap **Create repository**.
4. Kamu akan masuk ke halaman repo kosong dengan petunjuk upload.

---

## 4. Upload isi proyek ke GitHub (dari HP)

GitHub di browser HP **tidak bisa upload folder ZIP langsung sebagai repo** — isinya harus di-upload sebagai file. Ada 2 cara, pilih yang paling mudah:

### Cara A — Upload ZIP lalu ekstrak lewat web (paling mudah di HP)

Cara ini butuh trik kecil karena GitHub web tidak mengekstrak ZIP otomatis:

1. Sebenarnya yang paling andal di HP adalah **Cara B** di bawah. Kalau Cara A gagal, langsung pakai Cara B.

### Cara B — Upload file satu per satu lewat browser (andalan)

1. Di halaman repo kosong, tap **“uploading an existing file”**.
2. Tap **choose your files**, lalu pilih file-file ini dari folder hasil ekstrak, satu per satu (ulangi sampai lengkap):
   - `package.json`
   - `capacitor.config.json`
   - `.gitignore`
   - `README-PANDUAN-HP.md`
   - `www/index.html`, `www/app.js`, `www/style.css`
   - `scripts/patch-manifest.js`
   - `.github/workflows/build-apk.yml`
3. **Penting — file tersembunyi:** file/folder yang diawali titik (`.github`, `.gitignore`) kadang tidak terlihat di pemilih file HP. Solusinya:
   - Di pemilih file, tap menu titik tiga → centang **“Show hidden files / Tampilkan file tersembunyi”** (nama menunya beda-beda per HP).
   - Kalau tetap tidak bisa, upload dulu file yang terlihat, lalu untuk `.github/workflows/build-apk.yml`, buat manual di GitHub: di repo, tap **Add file → Create new file**, ketik path `.github/workflows/build-apk.yml`, lalu salin-tempel isi file itu dari ZIP (buka file YML-nya di HP dengan aplikasi teks, salin semua, tempel di GitHub).
4. Setiap selesai memilih file, tap **Commit changes** (tulis pesan commit bebas, misal “Upload proyek Jadwal Harian”).

> **Tips:** kalau upload via browser HP terasa ribet, install aplikasi **GitHub Mobile** dari Play Store — alurnya sama, tapi pemilih filenya lebih enak. Atau minta bantuan aplikasi **Termux** + `git` (opsional, untuk pengguna lanjut).

**Cek akhir:** di halaman utama repo, kamu harus melihat folder `www/`, `.github/workflows/build-apk.yml`, `package.json`, dan `capacitor.config.json`. Kalau salah satu tidak ada, build akan gagal — upload dulu yang kurang.

---

## 5. Jalankan build APK

1. Di repo GitHub, tap tab **Actions** (di atas, geser tab kalau tidak kelihatan).
2. Kalau muncul peringatan “Workflows aren’t being run on this forked repository” atau tombol **“I understand my workflows, go ahead and enable them”**, tap tombol itu dulu.
3. Di daftar workflow sebelah kiri, tap **Build APK**.
4. Tap tombol **Run workflow** (pojok kanan) → pilih branch **main** → **Run workflow**.
5. Tunggu. Build pertama biasanya **3–8 menit**. Halaman Actions akan menampilkan lingkaran kuning (berjalan) → centang hijau (berhasil) atau silang merah (gagal).
   - Sambil menunggu, jangan tutup tab — tapi boleh berpindah aplikasi, build tetap jalan di server.
6. Kalau gagal (silang merah): tap job yang gagal, baca baris merah paling bawah, dan periksa yang paling sering jadi penyebab:
   - `package-lock.json` tidak ada → pastikan file itu ikut ter-upload (workflow memakai `npm ci`, yang butuh file ini).
   - File `.github/workflows/build-apk.yml` tidak ada / salah letak → harus tepat di path itu.
   - Perbaiki file yang salah di GitHub (tap file → ikon pensil → edit → Commit), lalu jalankan ulang workflow.

---

## 6. Download dan install APK di HP

1. Kalau build berhasil (centang hijau), buka halaman run itu, scroll ke bawah ke bagian **Artifacts**.
2. Tap **jadwal-harian-apk** untuk download file ZIP artifact.
3. Buka aplikasi **File**, cari ZIP artifact, ekstrak — di dalamnya ada `app-debug.apk`.
4. Tap `app-debug.apk` → **Install**.
5. Kalau HP menampilkan “Install dari sumber tak dikenal diblokir”:
   - Tap **Settings / Setelan** di pop-up itu → aktifkan **“Izinkan dari sumber ini”** untuk Chrome / aplikasi File yang kamu pakai → kembali dan tap Install lagi.
6. Setelah ter-install, buka aplikasi **Jadwal Harian** dari layar utama.

---

## 7. Beri izin agar notifikasi background jalan

Ini langkah paling penting — kalau dilewati, pengingat tidak akan muncul saat aplikasi ditutup.

1. **Izin notifikasi:** saat pertama dibuka, tap **Izinkan** saat aplikasi meminta izin notifikasi. Kalau tidak muncul, buka **Setelan HP → Aplikasi → Jadwal Harian → Notifikasi** → aktifkan.
2. **Alarm tepat waktu (Android 12+):** buka **Setelan → Aplikasi → Jadwal Harian → Alarm & pengingat** (atau “Alarms & reminders”) → aktifkan. Tanpa ini, pengingat bisa terlambat.
3. **Matikan optimasi baterai:** **Setelan → Aplikasi → Jadwal Harian → Baterai** → pilih **Tidak dioptimasi / Unrestricted**. Ini mencegah sistem mematikan penjadwal saat HP masuk mode hemat baterai.
4. **HP Xiaomi / Oppo / Vivo / Realme:** buka **Setelan → Aplikasi → Jadwal Harian** → aktifkan **Autostart / Mulai otomatis**, dan kunci aplikasi di Recent Apps (tap ikon aplikasi di Recent → **Kunci / Lock**) supaya tidak dibersihkan sistem.
5. Di dalam aplikasi, buka **Pengaturan** → pastikan **Notifikasi aktif** menyala → tap **🔔 Tes Pengingat**, lalu **tutup aplikasi sepenuhnya** dan tunggu 5 detik. Notifikasi tes harus tetap muncul.

---

## 8. Tes pengingat seperti pemakaian nyata

1. Di aplikasi, buat tugas tes: judul `Tes`, jam **2 menit dari sekarang**, kategori apa saja.
2. Tutup aplikasi sepenuhnya (swipe dari Recent Apps).
3. Kunci layar, tunggu sampai jamnya tiba.
4. Notifikasi harus muncul di bilah status.
5. Kalau tidak muncul: ulangi langkah 7, lalu cek apakah jam HP benar dan mode **Jangan Ganggu (DND)** tidak aktif.

---

## 9. Cara pakai sehari-hari

- **Hari Ini:** centang tugas yang selesai. Progres dan streak dihitung otomatis.
- **Rekap:** lihat mingguan (7 hari), bulanan (kalender), dan tahunan (per bulan).
- **Pengaturan:** ubah jam pengingat harian, tes pengingat, isi contoh tugas, atau ekspor backup data (JSON).
- Data tersimpan lokal di HP. Menghapus aplikasi = menghapus data. Ekspor backup secara berkala kalau datamu penting.

---

## 10. Mengubah aplikasi lalu build ulang

1. Edit file di `www/` (misal ubah teks, warna, atau jam) — bisa diedit langsung di GitHub lewat tombol pensil, dari HP.
2. Commit perubahan itu.
3. Workflow jalan otomatis setiap push ke `main` (atau jalankan manual dari tab Actions).
4. Download artifact baru, install menimpa APK lama (data lama biasanya tetap ada selama `appId` tidak berubah).

---

## Batasan — dibaca jujur sebelum berharap lebih

- **Ini APK debug (unsigned), bukan APK rilis Play Store.** Aman untuk dipakai sendiri, tapi tidak bisa di-upload ke Play Store tanpa proses signing rilis (butuh keystore).
- **Notifikasi background bergantung pada plugin + setelan HP.** Plugin `@capacitor/local-notifications` menjadwalkan alarm ke sistem Android, jadi secara teori tetap bunyi saat aplikasi ditutup. Tapi di praktiknya, HP dengan manajemen baterai agresif (terutama Xiaomi/Oppo/Vivo) masih bisa menunda atau mematikan alarm kalau langkah 7 tidak dilakukan.
- **Setelah HP restart, buka aplikasi sekali.** Alarm yang dijadwalkan plugin bisa hilang setelah restart, tergantung versi plugin dan HP. Membuka aplikasi sekali setelah restart akan mendaftarkan ulang semua jadwal (kode aplikasi memanggil `rescheduleAllNotifications()` saat dibuka). Ini batasan yang sudah disebutkan di muka — bukan bug yang bisa diperbaiki hanya dari kode web.
- **Pengingat tidak 100% tepat detik.** Android sengaja memberi toleransi beberapa menit pada alarm di mode Doze. Untuk tugas harian, selisih ini biasanya tidak terasa.
- **Build di GitHub gratis ada batasnya** (menit Actions bulanan), tapi untuk proyek sekecil ini sangat cukup.
- **Versi web di Muse vs APK ini:** isinya sama, tapi APK ini adalah aplikasi mandiri yang datanya tersimpan di HP dan tidak bergantung pada Muse/browser.
