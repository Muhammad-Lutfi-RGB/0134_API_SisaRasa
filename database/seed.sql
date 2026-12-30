USE sisarasa_db;

-- 1. Data Users sementara (password_hash akan diganti hash bcrypt asli saat setup backend Node.js)
INSERT INTO Users (id, nama, email, password_hash, role, bio) VALUES
(1, 'Admin SisaRasa', 'admin@sisarasa.local', 'PLACEHOLDER_BCRYPT_BACKEND', 'admin', 'Kurator dan moderator resep komunitas SisaRasa'),
(2, 'Budi Anak Kos', 'budi@sisarasa.local', 'PLACEHOLDER_BCRYPT_BACKEND', 'user', 'Mengolah sisa bahan dapur kos jadi menu harian');

-- 2. Data Resep (mencakup 4 status publikasi untuk uji user & moderasi admin)
INSERT INTO Resep (id, user_id, judul, deskripsi, porsi, waktu_masak_menit, langkah_masak, status_publikasi, catatan_moderasi) VALUES
(1, 2, 'Nasi Goreng Bawang Bombay', 'Olahan nasi sisa semalam dengan tumisan bawang bombay dan telur.', 1, 15, '1. Iris bawang bombay dan bawang putih.\n2. Tumis hingga harum, masukkan telur dan orak-arik.\n3. Masukkan nasi dingin, kecap manis, garam, dan merica lalu aduk rata.', 'APPROVED', 'Resep jelas dan cocok untuk komunitas.'),
(2, 2, 'Tumis Ayam Kecap Sisa', 'Memanfaatkan potongan ayam goreng sisa agar kembali lembut dengan saus kecap.', 2, 12, '1. Suwir atau potong dadu ayam sisa.\n2. Tumis bawang putih dan cabai.\n3. Masukkan ayam, kecap manis, lada, dan sedikit air hingga bumbu meresap.', 'PENDING', NULL),
(3, 2, 'Orak-Arik Tahu Sayur', 'Menu cepat dari sisa tahu putih dan wortel di kulkas.', 1, 10, '1. Hancurkan tahu putih secara kasar.\n2. Tumis bumbu dasar dan wortel iris tipis.\n3. Masukkan tahu, beri garam dan kaldu bubuk.', 'PRIVATE', NULL),
(4, 2, 'Mie Instan Eksperimen', 'Resep uji coba tanpa takaran lengkap.', 1, 5, 'Rebus mie seperti biasa.', 'REJECTED', 'Langkah dan rincian bahan belum cukup detail untuk dibagikan ke publik.');

-- 3. Data BahanResep (bahan dinamis)
INSERT INTO BahanResep (resep_id, nama_bahan, jumlah, satuan, is_bahan_utama) VALUES
(1, 'Nasi putih sisa', '1', 'piring', TRUE),
(1, 'Bawang bombay', '0.5', 'buah', TRUE),
(1, 'Telur ayam', '1', 'butir', FALSE),
(1, 'Kecap manis', '1', 'sdm', FALSE),
(2, 'Ayam goreng sisa', '150', 'gram', TRUE),
(2, 'Bawang putih', '2', 'siung', FALSE),
(2, 'Kecap manis', '2', 'sdm', FALSE),
(2, 'Air matang', '50', 'ml', FALSE),
(3, 'Tahu putih', '2', 'potong', TRUE),
(3, 'Wortel sisa', '0.5', 'batang', TRUE),
(3, 'Garam', '0.5', 'sdt', FALSE),
(4, 'Mie instan', '1', 'bungkus', TRUE);

-- 4. Data MealPlan
INSERT INTO MealPlan (user_id, resep_id, tanggal_masak, waktu_makan, catatan) VALUES
(2, 1, '2026-12-30', 'Malam', 'Pakai sisa nasi dari makan siang'),
(2, 3, '2026-12-31', 'Pagi', 'Sarapan cepat sebelum kelas');

-- 5. Data KoleksiPribadi (bookmark)
INSERT INTO KoleksiPribadi (user_id, resep_id, catatan_pribadi) VALUES
(2, 1, 'Tambahkan irisan cabai rawit agar lebih pedas');