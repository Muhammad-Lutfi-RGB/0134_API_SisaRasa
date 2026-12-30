const pool = require('../config/db');
const { getBahanMap } = require('./resepController');

const getKoleksi = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT k.id, k.user_id, k.resep_id, k.catatan_pribadi, k.created_at,
              r.judul, r.deskripsi, r.porsi, r.waktu_masak_menit, r.status_publikasi,
              u.nama AS penulis
       FROM KoleksiPribadi k
       JOIN Resep r ON k.resep_id = r.id
       JOIN Users u ON r.user_id = u.id
       WHERE k.user_id = ?
       ORDER BY k.created_at DESC`,
      [req.user.id]
    );

    const bahanMap = await getBahanMap(rows.map((r) => r.resep_id));
    const data = rows.map((row) => ({
      ...row,
      bahan: bahanMap.get(row.resep_id) || [],
    }));

    return res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('getKoleksi error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const addKoleksi = async (req, res) => {
  try {
    const resepId = Number(req.body.resep_id);
    const catatan = req.body.catatan_pribadi ? req.body.catatan_pribadi.trim() : null;

    if (!Number.isInteger(resepId) || resepId <= 0) {
      return res.status(400).json({ success: false, message: 'resep_id tidak valid.' });
    }

    const [resepRows] = await pool.query(
      'SELECT id, user_id, status_publikasi FROM Resep WHERE id = ?',
      [resepId]
    );
    if (resepRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Resep tidak ditemukan.' });
    }
    const resep = resepRows[0];
    if (resep.status_publikasi !== 'APPROVED' && resep.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Resep tidak dapat disimpan ke koleksi.' });
    }

    const [result] = await pool.query(
      'INSERT INTO KoleksiPribadi (user_id, resep_id, catatan_pribadi) VALUES (?, ?, ?)',
      [req.user.id, resepId, catatan]
    );

    return res.status(201).json({
      success: true,
      message: 'Resep berhasil disimpan ke koleksi.',
      data: {
        id: result.insertId,
        user_id: req.user.id,
        resep_id: resepId,
        catatan_pribadi: catatan,
      },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Resep sudah ada di koleksi pribadimu.',
      });
    }
    console.error('addKoleksi error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const updateKoleksi = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'ID koleksi tidak valid.' });
    }

    const [rows] = await pool.query('SELECT id, user_id FROM KoleksiPribadi WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Item koleksi tidak ditemukan.' });
    }
    if (rows[0].user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Kamu tidak berhak mengubah koleksi ini.' });
    }

    const catatan = req.body.catatan_pribadi ? req.body.catatan_pribadi.trim() : null;
    await pool.query('UPDATE KoleksiPribadi SET catatan_pribadi = ? WHERE id = ?', [catatan, id]);

    return res.status(200).json({
      success: true,
      message: 'Catatan koleksi berhasil diperbarui.',
      data: { id, catatan_pribadi: catatan },
    });
  } catch (err) {
    console.error('updateKoleksi error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const deleteKoleksi = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'ID koleksi tidak valid.' });
    }

    const [rows] = await pool.query('SELECT id, user_id FROM KoleksiPribadi WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Item koleksi tidak ditemukan.' });
    }
    if (rows[0].user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Kamu tidak berhak menghapus koleksi ini.' });
    }

    await pool.query('DELETE FROM KoleksiPribadi WHERE id = ?', [id]);
    return res.status(200).json({ success: true, message: 'Resep dihapus dari koleksi.' });
  } catch (err) {
    console.error('deleteKoleksi error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const deleteKoleksiByResep = async (req, res) => {
  try {
    const resepId = Number(req.params.resepId);
    if (!Number.isInteger(resepId) || resepId <= 0) {
      return res.status(400).json({ success: false, message: 'resepId tidak valid.' });
    }

    const [result] = await pool.query(
      'DELETE FROM KoleksiPribadi WHERE user_id = ? AND resep_id = ?',
      [req.user.id, resepId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Resep tidak ada di koleksimu.' });
    }
    return res.status(200).json({ success: true, message: 'Resep dihapus dari koleksi.' });
  } catch (err) {
    console.error('deleteKoleksiByResep error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

module.exports = {
  getKoleksi,
  addKoleksi,
  updateKoleksi,
  deleteKoleksi,
  deleteKoleksiByResep,
};