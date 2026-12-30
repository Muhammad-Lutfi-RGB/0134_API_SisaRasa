const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user.id, nama: user.nama, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES || '1h' }
  );

  const refreshToken = jwt.sign(
    { id: user.id, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
  );

  return { accessToken, refreshToken };
};

const register = async (req, res) => {
  try {
    const { nama, email, password, bio } = req.body;

    if (!nama || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nama, email, dan password wajib diisi.',
      });
    }
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password minimal 6 karakter.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const [existing] = await pool.query('SELECT id FROM Users WHERE email = ?', [normalizedEmail]);
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO Users (nama, email, password_hash, role, bio) VALUES (?, ?, ?, ?, ?)',
      [nama.trim(), normalizedEmail, passwordHash, 'user', bio || null]
    );

    const newUser = {
      id: result.insertId,
      nama: nama.trim(),
      email: normalizedEmail,
      role: 'user',
      bio: bio || null,
    };

    const tokens = generateTokens(newUser);
    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil.',
      data: { user: newUser, ...tokens },
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email dan password wajib diisi.',
      });
    }

    const [rows] = await pool.query(
      'SELECT id, nama, email, password_hash, role, bio, created_at FROM Users WHERE email = ?',
      [email.trim().toLowerCase()]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah.',
      });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah.',
      });
    }

    const safeUser = {
      id: user.id,
      nama: user.nama,
      email: user.email,
      role: user.role,
      bio: user.bio,
      created_at: user.created_at,
    };

    const tokens = generateTokens(safeUser);
    return res.status(200).json({
      success: true,
      message: 'Login berhasil.',
      data: { user: safeUser, ...tokens },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const refresh = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'refreshToken wajib dikirim.',
      });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    if (decoded.type !== 'refresh') {
      return res.status(401).json({
        success: false,
        message: 'Tipe token tidak valid.',
      });
    }

    const [rows] = await pool.query(
      'SELECT id, nama, email, role FROM Users WHERE id = ?',
      [decoded.id]
    );
    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Akun pengguna tidak ditemukan.',
      });
    }

    const tokens = generateTokens(rows[0]);
    return res.status(200).json({
      success: true,
      message: 'Token berhasil diperbarui.',
      data: tokens,
    });
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Refresh token tidak valid atau sudah kedaluwarsa.',
    });
  }
};

const me = async (req, res) => {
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
    console.error('Me error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

module.exports = { register, login, refresh, me };