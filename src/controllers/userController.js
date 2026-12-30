const pool = require('../config/db');

const getMe = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, nama, email, role, bio, created_at FROM Users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }
    return res.status(200).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('getMe error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const updateMe = async (req, res) => {
  try {
    const { nama, bio } = req.body;
    if (!nama || !nama.trim()) {
      return res.status(400).json({ success: false, message: 'Nama wajib diisi.' });
    }

    await pool.query(
      'UPDATE Users SET nama = ?, bio = ? WHERE id = ?',
      [nama.trim(), bio ? bio.trim() : null, req.user.id]
    );

    const [rows] = await pool.query(
      'SELECT id, nama, email, role, bio, created_at FROM Users WHERE id = ?',
      [req.user.id]
    );
    return res.status(200).json({
      success: true,
      message: 'Profil berhasil diperbarui.',
      data: rows[0],
    });
  } catch (err) {
    console.error('updateMe error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, nama, email, role, bio, created_at FROM Users ORDER BY created_at DESC'
    );
    return res.status(200).json({ success: true, data: rows });
  } catch (err) {
    console.error('getAllUsers error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const getUserById = async (req, res) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ success: false, message: 'ID user tidak valid.' });
    }

    const isSelfOrAdmin = req.user.id === userId || req.user.role === 'admin';
    const fields = isSelfOrAdmin
      ? 'id, nama, email, role, bio, created_at'
      : 'id, nama, role, bio, created_at';

    const [rows] = await pool.query(`SELECT ${fields} FROM Users WHERE id = ?`, [userId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }
    return res.status(200).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('getUserById error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

module.exports = { getMe, updateMe, getAllUsers, getUserById };