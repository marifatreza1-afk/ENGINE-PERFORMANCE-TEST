# Proyek: Engine Performance Test (PWA) — by Reza Ma'rifat

## Tujuan
Mengisi form FM.TB.305 Engine Performance Test Record dari HP (offline), lalu mengunduh Word dengan tata letak asli.

## Alamat
- Aplikasi: https://marifatreza1-afk.github.io/ENGINE-PERFORMANCE-TEST/
- Unggah berkas: https://github.com/marifatreza1-afk/ENGINE-PERFORMANCE-TEST/upload/main

## Fitur (versi 11)
- Form Rev 02 tertanam (form.docx), tanpa kata sandi: ikut publik di repository (pilihan pemilik).
- Foto kamera disalin ke folder Download.
- Ganti revisi form: ganti form.docx lalu naikkan versi cache.
- Semua item tampil dalam satu halaman, tersimpan otomatis.
- Foto hanya sebagai lampiran (tanpa pembacaan); angka diketik sendiri.
- Pressure: satuan dipilih per item (bar, kg/cm², MPa). °C, V, Hz, A, kW otomatis.
- Kolom Standar disembunyikan di aplikasi, tetap ada di Word.
- Good/Fail: yang tidak dipilih dicoret. Foto masuk lampiran.
- Ikon lambang Fleet I, layar loading kapal 3 detik.

- Form: FM.TB.305 Rev 02. Tema cerah. Foto pada RPM, P-Max, pompa, exhaust, fuel rack, dll.

## Berkas
index.html (tampilan), app.js (logika), form.js (baca/isi Word), sw.js (offline),
manifest.webmanifest, jszip.min.js, logo-*.png

## Cara memperbarui
1. Ubah berkas. 2. Naikkan versi cache di sw.js (oli-v11 -> oli-v12). 3. Unggah ke GitHub.
4. Buka aplikasi saat online, tutup, buka lagi.

## Status dan ide berikutnya
- Diuji di browser komputer; hasil Word dan foto gauge asli perlu dicek di lapangan.
- Belum di Play Store.
