# SisaRasa REST API (`0134_API_SisaRasa`)

Backend REST API untuk **SisaRasa: Platform Community Recipe dan Meal Planner Berbasis Pemanfaatan Bahan Makanan**.

- **Nama:** Muhammad Lutfi Sirajul Huda
- **NIM:** 20240140134
- **Institusi:** Universitas Muhammadiyah Yogyakarta (UMY)
- **Aplikasi Android:** https://github.com/Muhammad-Lutfi-RGB/0134_SisaRasa

## Teknologi
- Node.js + Express + CORS
- MySQL (XAMPP port `3307`) via `mysql2/promise`
- Autentikasi JWT (`accessToken` + `refreshToken`) & `bcryptjs`

## Cara Menjalankan Lokal
1. Aktifkan MySQL di XAMPP (port `3307`) dan import skema + data awal database.
2. Salin `.env.example` menjadi `.env`, sesuaikan `DB_PORT=3307`, kredensial MySQL, dan `JWT_SECRET`.
3. Install dependencies & seed password akun uji:
   ```bash
   npm install
   npm run seed:users

## Cara Cek Koneksi
GET http://localhost:3000/api/health
