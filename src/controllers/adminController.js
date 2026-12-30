const pool = require('../config/db');
const { getBahanMap } = require('./resepController');

const getAllResepAdmin = async (req, res) => {
  try {
    const status = (req.query.status || '').trim().toUpperCase();
    const q = (req.query.q || '').trim();
    const validStatuses = ['PRIVATE', 'PENDING', 'APPROVED', 'REJECTED'];

    const conditions = [];
    const params = [];

    if (status && validStatuses.includes(status)) {
      conditions.push('r.status_publikasi = ?');
      params.push(status);
    }
    if (q) {
      conditions.push('(r.judul LIKE ? OR u.nama LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }

    let sql = `
      SELECT r.id, r.user_id, u.nama AS penulis, u.email AS email_penulis,
             r.judul, r.deskripsi, r.porsi, r.waktu_masak_menit, r.langkah_masak,
             r.status_publikasi, r.catatan_moderasi, r.created_at
      FROM Resep r
      JOIN Users u ON r.user_id = u.id
    `;
    if (conditions.length > 0) sql += ' WHERE ' + conditions.join(' AND ');
    sql += " ORDER BY FIELD(r.status_publikasi, 'PENDING', 'REJECTED', 'APPROVED', 'PRIVATE'), r.created_at DESC";

    const [rows] = await pool.query(sql, params);
    const bahanMap = await getBahanMap(rows.map((r) => r.id));

    const data = rows.map((r) => ({
      ...r,
      bahan: bahanMap.get(r.id) || [],
    }));

    return res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('getAllResepAdmin error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const moderateResep = async (req, res) => {
  try {
    const resepId = Number(req.params.id);
    if (!Number.isInteger(resepId) || resepId <= 0) {
      return res.status(400).json({ success: false, message: 'ID resep tidak valid.' });
    }

    const statusPublikasi = (req.body.status_publikasi || '').trim().toUpperCase();
    const catatan = req.body.catatan_moderasi ? req.body.catatan_moderasi.trim() : '';

    if (!['APPROVED', 'REJECTED'].includes(statusPublikasi)) {
      return res.status(400).json({
        success: false,
        message: 'status_publikasi wajib APPROVED atau REJECTED.',
      });
    }
    if (statusPublikasi === 'REJECTED' && !catatan) {
      return res.status(400).json({
        success: false,
        message: 'catatan_moderasi wajib diisi saat menolak resep.',
      });
    }

    const [rows] = await pool.query('SELECT id FROM Resep WHERE id = ?', [resepId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Resep tidak ditemukan.' });
    }

    await pool.query(
      'UPDATE Resep SET status_publikasi = ?, catatan_moderasi = ? WHERE id = ?',
      [statusPublikasi, catatan || null, resepId]
    );

    return res.status(200).json({
      success: true,
      message: `Resep berhasil diubah menjadi ${statusPublikasi}.`,
      data: {
        id: resepId,
        status_publikasi: statusPublikasi,
        catatan_moderasi: catatan || null,
      },
    });
  } catch (err) {
    console.error('moderateResep error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const getStats = async (req, res) => {
  try {
    const [[{ total_users }]] = await pool.query('SELECT COUNT(*) AS total_users FROM Users');
    const [statusRows] = await pool.query(
      'SELECT status_publikasi, COUNT(*) AS total FROM Resep GROUP BY status_publikasi'
    );

    const resepStats = { PRIVATE: 0, PENDING: 0, APPROVED: 0, REJECTED: 0 };
    for (const row of statusRows) {
      resepStats[row.status_publikasi] = Number(row.total);
    }

    return res.status(200).json({
      success: true,
      data: {
        total_users: Number(total_users),
        resep: resepStats,
      },
    });
  } catch (err) {
    console.error('getStats error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

module.exports = { getAllResepAdmin, moderateResep, getStats };