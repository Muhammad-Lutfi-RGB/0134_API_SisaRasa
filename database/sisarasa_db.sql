-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3307
-- Generation Time: Dec 30, 2026 at 09:18 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `sisarasa_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `bahanresep`
--

CREATE TABLE `bahanresep` (
  `id` int(11) NOT NULL,
  `resep_id` int(11) NOT NULL,
  `nama_bahan` varchar(100) NOT NULL,
  `jumlah` varchar(50) NOT NULL,
  `satuan` varchar(50) NOT NULL,
  `is_bahan_utama` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `bahanresep`
--

INSERT INTO `bahanresep` (`id`, `resep_id`, `nama_bahan`, `jumlah`, `satuan`, `is_bahan_utama`) VALUES
(1, 1, 'Nasi putih sisa', '1', 'piring', 1),
(2, 1, 'Bawang bombay', '0.5', 'buah', 1),
(3, 1, 'Telur ayam', '1', 'butir', 0),
(4, 1, 'Kecap manis', '1', 'sdm', 0),
(5, 2, 'Ayam goreng sisa', '150', 'gram', 1),
(6, 2, 'Bawang putih', '2', 'siung', 0),
(7, 2, 'Kecap manis', '2', 'sdm', 0),
(8, 2, 'Air matang', '50', 'ml', 0),
(9, 3, 'Tahu putih', '2', 'potong', 1),
(10, 3, 'Wortel sisa', '0.5', 'batang', 1),
(11, 3, 'Garam', '0.5', 'sdt', 0),
(12, 4, 'Mie instan', '1', 'bungkus', 1);

-- --------------------------------------------------------

--
-- Table structure for table `koleksipribadi`
--

CREATE TABLE `koleksipribadi` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `resep_id` int(11) NOT NULL,
  `catatan_pribadi` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `koleksipribadi`
--

INSERT INTO `koleksipribadi` (`id`, `user_id`, `resep_id`, `catatan_pribadi`, `created_at`) VALUES
(1, 2, 1, 'Tambahkan irisan cabai rawit agar lebih pedas', '2026-12-30 08:06:14');

-- --------------------------------------------------------

--
-- Table structure for table `mealplan`
--

CREATE TABLE `mealplan` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `resep_id` int(11) NOT NULL,
  `tanggal_masak` date NOT NULL,
  `waktu_makan` enum('Pagi','Siang','Malam') NOT NULL,
  `catatan` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `mealplan`
--

INSERT INTO `mealplan` (`id`, `user_id`, `resep_id`, `tanggal_masak`, `waktu_makan`, `catatan`) VALUES
(1, 2, 1, '2026-12-30', 'Malam', 'Pakai sisa nasi dari makan siang'),
(2, 2, 3, '2026-12-31', 'Pagi', 'Sarapan cepat sebelum kelas');

-- --------------------------------------------------------

--
-- Table structure for table `resep`
--

CREATE TABLE `resep` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `judul` varchar(150) NOT NULL,
  `deskripsi` text NOT NULL,
  `porsi` int(11) NOT NULL DEFAULT 1,
  `waktu_masak_menit` int(11) NOT NULL,
  `langkah_masak` text NOT NULL,
  `status_publikasi` enum('PRIVATE','PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PRIVATE',
  `catatan_moderasi` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `resep`
--

INSERT INTO `resep` (`id`, `user_id`, `judul`, `deskripsi`, `porsi`, `waktu_masak_menit`, `langkah_masak`, `status_publikasi`, `catatan_moderasi`, `created_at`) VALUES
(1, 2, 'Nasi Goreng Bawang Bombay', 'Olahan nasi sisa semalam dengan tumisan bawang bombay dan telur.', 1, 15, '1. Iris bawang bombay dan bawang putih.\n2. Tumis hingga harum, masukkan telur dan orak-arik.\n3. Masukkan nasi dingin, kecap manis, garam, dan merica lalu aduk rata.', 'APPROVED', 'Resep jelas dan cocok untuk komunitas.', '2026-12-30 08:06:14'),
(2, 2, 'Tumis Ayam Kecap Sisa', 'Memanfaatkan potongan ayam goreng sisa agar kembali lembut dengan saus kecap.', 2, 12, '1. Suwir atau potong dadu ayam sisa.\n2. Tumis bawang putih dan cabai.\n3. Masukkan ayam, kecap manis, lada, dan sedikit air hingga bumbu meresap.', 'PENDING', NULL, '2026-12-30 08:06:14'),
(3, 2, 'Orak-Arik Tahu Sayur', 'Menu cepat dari sisa tahu putih dan wortel di kulkas.', 1, 10, '1. Hancurkan tahu putih secara kasar.\n2. Tumis bumbu dasar dan wortel iris tipis.\n3. Masukkan tahu, beri garam dan kaldu bubuk.', 'PRIVATE', NULL, '2026-12-30 08:06:14'),
(4, 2, 'Mie Instan Eksperimen', 'Resep uji coba tanpa takaran lengkap.', 1, 5, 'Rebus mie seperti biasa.', 'REJECTED', 'Langkah dan rincian bahan belum cukup detail untuk dibagikan ke publik.', '2026-12-30 08:06:14');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `nama` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','user') NOT NULL DEFAULT 'user',
  `bio` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `nama`, `email`, `password_hash`, `role`, `bio`, `created_at`) VALUES
(1, 'Admin SisaRasa', 'admin@sisarasa.local', 'PLACEHOLDER_BCRYPT_BACKEND', 'admin', 'Kurator dan moderator resep komunitas SisaRasa', '2026-12-30 08:06:14'),
(2, 'Budi Anak Kos', 'budi@sisarasa.local', 'PLACEHOLDER_BCRYPT_BACKEND', 'user', 'Mengolah sisa bahan dapur kos jadi menu harian', '2026-12-30 08:06:14');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `bahanresep`
--
ALTER TABLE `bahanresep`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_bahan_nama` (`nama_bahan`),
  ADD KEY `fk_bahan_resep` (`resep_id`);

--
-- Indexes for table `koleksipribadi`
--
ALTER TABLE `koleksipribadi`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_koleksi_user_resep` (`user_id`,`resep_id`),
  ADD KEY `fk_koleksi_resep` (`resep_id`);

--
-- Indexes for table `mealplan`
--
ALTER TABLE `mealplan`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_mealplan_tanggal` (`tanggal_masak`),
  ADD KEY `fk_mealplan_user` (`user_id`),
  ADD KEY `fk_mealplan_resep` (`resep_id`);

--
-- Indexes for table `resep`
--
ALTER TABLE `resep`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_resep_user` (`user_id`),
  ADD KEY `idx_resep_status` (`status_publikasi`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `bahanresep`
--
ALTER TABLE `bahanresep`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `koleksipribadi`
--
ALTER TABLE `koleksipribadi`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `mealplan`
--
ALTER TABLE `mealplan`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `resep`
--
ALTER TABLE `resep`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `bahanresep`
--
ALTER TABLE `bahanresep`
  ADD CONSTRAINT `fk_bahan_resep` FOREIGN KEY (`resep_id`) REFERENCES `resep` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `koleksipribadi`
--
ALTER TABLE `koleksipribadi`
  ADD CONSTRAINT `fk_koleksi_resep` FOREIGN KEY (`resep_id`) REFERENCES `resep` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_koleksi_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `mealplan`
--
ALTER TABLE `mealplan`
  ADD CONSTRAINT `fk_mealplan_resep` FOREIGN KEY (`resep_id`) REFERENCES `resep` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mealplan_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `resep`
--
ALTER TABLE `resep`
  ADD CONSTRAINT `fk_resep_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
