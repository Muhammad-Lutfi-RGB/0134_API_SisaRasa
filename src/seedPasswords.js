require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./config/db');

async function seedUsers() {
  const accounts = [
    {
      nama: 'Admin SisaRasa',
      email: 'admin@sisarasa.local',
      password: 'admin123',
      role: 'admin',
      bio: 'Kurator dan moderator resep komunitas SisaRasa',
    },
    {
      nama: 'Budi Anak Kos',
      email: 'budi@sisarasa.local',
      password: 'budi123',
      role: 'user',
      bio: 'Mengolah sisa bahan dapur kos jadi menu harian',
    },
  ];

  for (const acc of accounts) {
    const hash = await bcrypt.hash(acc.password, 10);
    await pool.query(
      `INSERT INTO Users (nama, email, password_hash, role, bio)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         password_hash = VALUES(password_hash),
         role = VALUES(role)`,
      [acc.nama, acc.email, hash, acc.role, acc.bio]
    );
    console.log(`OK: ${acc.email} (password: ${acc.password}, role: ${acc.role})`);
  }

  await pool.end();
}

seedUsers().catch((err) => {
  console.error('Gagal seed users:', err);
  process.exit(1);
});