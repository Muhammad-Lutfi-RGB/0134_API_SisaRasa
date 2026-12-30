# 0134_API_SisaRasa

Backend REST API untuk **SisaRasa: Platform Community Recipe dan Meal Planner Berbasis Pemanfaatan Bahan Makanan**. API ini melayani aplikasi Android Jetpack Compose pada repositori [0134_SisaRasa](https://github.com/Muhammad-Lutfi-RGB/0134_SisaRasa) dengan autentikasi JWT, otorisasi peran (`user` dan `admin`), manajemen resep dengan bahan dinamis, moderasi admin, koleksi pribadi, perencanaan makan (*meal plan*), dan agregasi daftar belanja siap ekspor ke `.txt`.

## Identitas Proyek

- **Nama:** Muhammad Lutfi Sirajul Huda
- **NIM:** 20240140134
- **Institusi:** Universitas Muhammadiyah Yogyakarta (UMY)
- **Mata Kuliah:** Pengembangan Aplikasi Mobile (Project Akhir)
- **Repositori Android:** https://github.com/Muhammad-Lutfi-RGB/0134_SisaRasa

## Teknologi

- **Runtime & Framework:** Node.js & Express.js
- **Database:** MySQL (XAMPP, port `3307`)
- **Autentikasi:** JWT (`accessToken` dan `refreshToken`)
- **Format Data:** REST API (JSON)

## Fitur Utama

- Registrasi, login, dan pembaruan token otomatis (*refresh token*).
- Pemisahan hak akses berdasarkan peran pengguna (`user` dan `admin`).
- CRUD resep pribadi lengkap dengan daftar bahan dinamis dan penanda bahan utama.
- Pencarian resep komunitas berdasarkan judul atau bahan.
- Alur moderasi resep oleh admin (`PRIVATE` -> `PENDING` -> `APPROVED` / `REJECTED`) beserta catatan moderasi.
- Koleksi pribadi (*bookmark*) dengan dukungan catatan pribadi per resep.
- Pengaturan jadwal makan (*meal plan*) dengan filter rentang tanggal.
- Ekspor agregasi daftar belanja dalam format JSON sekaligus teks siap simpan (`text_content`) untuk file `.txt` di aplikasi Android.
- Ringkasan statistik moderasi dan daftar pengguna terdaftar khusus admin.

## Prasyarat

- Node.js (teruji pada v24.15.0)
- XAMPP dengan layanan MySQL aktif pada port `3307`
- Postman atau `curl` (opsional, untuk pengujian endpoint)

## Cara Menjalankan Secara Lokal

1. **Jalankan MySQL & siapkan database**
   - Buka XAMPP Control Panel dan jalankan **MySQL** pada port `3307`.
   - Buat database MySQL dan impor file skema serta data awal (`seed.sql`) melalui phpMyAdmin atau MySQL CLI.

2. **Install dependensi**
   ```bash
   npm install
   ```

3. **Konfigurasi file `.env`**
   Buat file `.env` di root proyek dan sesuaikan nilainya dengan konfigurasi lokalmu:
   ```env
   PORT=3000
   DB_HOST=127.0.0.1
   DB_PORT=3307
   DB_USER=root
   DB_PASS=
   DB_NAME=sisarasa
   JWT_SECRET=ganti_dengan_secret_key_lokal
   JWT_REFRESH_SECRET=ganti_dengan_refresh_secret_lokal
   ```

4. **Jalankan server development**
   ```bash
   npm run dev
   ```

5. **Verifikasi koneksi server & database**
   ```powershell
   curl.exe http://localhost:3000/api/health
   ```
   Respons berhasil:
   ```json
   {
     "success": true,
     "message": "Server & Database MySQL terhubung"
   }
   ```

## Akun Uji Coba (Seeder)

| Peran | Email | Password |
| --- | --- | --- |
| Admin | `admin@sisarasa.local` | `admin123` |
| User | `budi@sisarasa.local` | `budi123` |

## Koneksi dari Emulator Android

- **Emulator standar:** atur `BASE_URL` di `ContainerApp.kt` menjadi `"http://10.0.2.2:3000/api/"`.
- **Emulator dengan `adb reverse`:** jika koneksi ke `10.0.2.2` mengalami *timeout*, aktifkan port forwarding:
  ```powershell
  adb reverse tcp:3000 tcp:3000
  ```
  *(Jika `adb` belum ada di `PATH` Windows, jalankan `& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse tcp:3000 tcp:3000`.)*
  Kemudian arahkan `BASE_URL` di `ContainerApp.kt` ke `"http://127.0.0.1:3000/api/"`.

## Daftar Endpoint REST API

### Umum & Autentikasi

| Method | Endpoint | Akses | Deskripsi |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Publik | Cek status server dan koneksi MySQL |
| `POST` | `/api/auth/register` | Publik | Registrasi akun user baru |
| `POST` | `/api/auth/login` | Publik | Login dan memperoleh pasangan `accessToken` & `refreshToken` |
| `POST` | `/api/auth/refresh` | Publik | Memperbarui `accessToken` menggunakan `refreshToken` |

### Profil & Pengguna

| Method | Endpoint | Akses | Deskripsi |
| --- | --- | --- | --- |
| `GET` | `/api/users/me` | Login | Mengambil profil pengguna yang sedang login |
| `PUT` | `/api/users/me` | Login | Memperbarui nama dan bio profil |
| `GET` | `/api/users` | Admin | Mengambil daftar seluruh pengguna terdaftar |

### Resep

| Method | Endpoint | Akses | Deskripsi |
| --- | --- | --- | --- |
| `GET` | `/api/resep?q=` | Login | Daftar & pencarian resep komunitas |
| `GET` | `/api/resep/mine` | Login | Daftar resep milik pengguna saat ini |
| `GET` | `/api/resep/:id` | Login | Detail resep beserta daftar bahan |
| `POST` | `/api/resep` | Login | Membuat resep baru beserta bahan dinamis |
| `PUT` | `/api/resep/:id` | Pemilik / Admin | Mengubah data dan bahan resep |
| `PATCH` | `/api/resep/:id/submit` | Pemilik | Mengajukan resep (`PRIVATE`/`REJECTED`) ke status `PENDING` |
| `DELETE` | `/api/resep/:id` | Pemilik / Admin | Menghapus resep beserta seluruh bahannya |

### Koleksi Pribadi

| Method | Endpoint | Akses | Deskripsi |
| --- | --- | --- | --- |
| `GET` | `/api/koleksi` | Login | Daftar resep yang disimpan pengguna |
| `POST` | `/api/koleksi` | Login | Menambahkan resep ke koleksi pribadi |
| `PUT` | `/api/koleksi/:id` | Login | Mengubah catatan pribadi pada koleksi |
| `DELETE` | `/api/koleksi/:id` | Login | Menghapus item koleksi berdasarkan ID koleksi |
| `DELETE` | `/api/koleksi/resep/:resepId` | Login | Menghapus bookmark berdasarkan ID resep |

### Meal Plan & Ekspor Daftar Belanja

| Method | Endpoint | Akses | Deskripsi |
| --- | --- | --- | --- |
| `GET` | `/api/mealplan` | Login | Daftar jadwal makan (mendukung filter tanggal) |
| `GET` | `/api/mealplan/export?start=&end=` | Login | Agregasi daftar belanja dan teks `.txt` (`text_content`) |
| `POST` | `/api/mealplan` | Login | Menambahkan jadwal masak baru |
| `PUT` | `/api/mealplan/:id` | Login | Memperbarui jadwal masak |
| `DELETE` | `/api/mealplan/:id` | Login | Menghapus jadwal masak |

### Moderasi Admin

| Method | Endpoint | Akses | Deskripsi |
| --- | --- | --- | --- |
| `GET` | `/api/admin/stats` | Admin | Ringkasan total user dan jumlah resep per status |
| `GET` | `/api/admin/resep` | Admin | Daftar antrean resep untuk moderasi (dengan filter & pencarian) |
| `PATCH` | `/api/admin/resep/:id/moderasi` | Admin | Menyetujui (`APPROVED`) atau menolak (`REJECTED`) resep dengan catatan |

## Alur Status Moderasi Resep

1. `PRIVATE` — Draft pribadi milik pengguna (belum tampil di beranda komunitas).
2. `PENDING` — Diajukan untuk ditinjau admin.
3. `APPROVED` — Disetujui admin dan tampil pada daftar resep komunitas.
4. `REJECTED` — Ditolak dengan alasan moderasi wajib sehingga pemilik dapat merevisi dan mengajukan ulang.