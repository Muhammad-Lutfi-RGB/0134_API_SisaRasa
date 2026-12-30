require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./src/config/db');

const authRoutes = require('./src/routes/authRoutes');
const userRoutes = require('./src/routes/userRoutes');
const resepRoutes = require('./src/routes/resepRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const mealPlanRoutes = require('./src/routes/mealPlanRoutes');
const koleksiRoutes = require('./src/routes/koleksiRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ success: true, message: 'SisaRasa API aktif' });
});

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ success: true, message: 'Server & Database MySQL terhubung' });
  } catch (err) {
    console.error('DB health check failed:', err.message);
    res.status(500).json({ success: false, message: 'Gagal terhubung ke MySQL' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/resep', resepRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/mealplan', mealPlanRoutes);
app.use('/api/koleksi', koleksiRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.' });
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Terjadi kesalahan internal server.' });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`SisaRasa API berjalan di http://localhost:${PORT}`);
});