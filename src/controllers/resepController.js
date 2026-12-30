const pool = require('../config/db');

const ALLOWED_USER_STATUS = ['PRIVATE', 'PENDING'];

async function getBahanMap(resepIds) {
  const map = new Map();
  if (!resepIds || resepIds.length === 0) return map;

  const [rows] = await pool.query(
    'SELECT id, resep_id, nama_bahan, jumlah, satuan, is_bahan_utama FROM BahanResep WHERE resep_id IN (?) ORDER BY id ASC',
    [resepIds]
  );

  for (const row of rows) {
    if (!map.has(row.resep_id)) map.set(row.resep_id, []);
    map.get(row.resep_id).push({
      id: row.id,
      resep_id: row.resep_id,
      nama_bahan: row.nama_bahan,
      jumlah: row.jumlah,
      satuan: row.satuan,
      is_bahan_utama: Boolean(row.is_bahan_utama),
    });
  }
  return map;
}

async function getBookmarkSet(userId, resepIds) {
  const set = new Set();
  if (!userId || !resepIds || resepIds.length === 0) return set;

  const [rows] = await pool.query(
    'SELECT resep_id FROM KoleksiPribadi WHERE user_id = ? AND resep_id IN (?)',
    [userId, resepIds]
  );
  for (const row of rows) set.add(row.resep_id);
  return set;
}

function validateBahanList(bahan) {
  if (!Array.isArray(bahan) || bahan.length === 0) {
    return 'Minimal 1 bahan wajib ditambahkan.';
  }
  for (let i = 0; i < bahan.length; i++) {
    const item = bahan[i];
    if (!item || !item.nama_bahan?.trim() || !item.jumlah?.toString().trim() || !item.satuan?.trim()) {
      return `Data bahan ke-${i + 1} belum lengkap (nama_bahan, jumlah, satuan wajib diisi).`;
    }
  }
  return null;
}

const getPublicResep = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const params = [];
    let sql = `
      SELECT r.id, r.user_id, u.nama AS penulis, r.judul, r.deskripsi, r.porsi,
             r.waktu_masak_menit, r.langkah_masak, r.status_publikasi,
             r.catatan_moderasi, r.created_at
      FROM Resep r
      JOIN Users u ON r.user_id = u.id
      WHERE r.status_publikasi = 'APPROVED'
    `;

    if (q) {
      const like = `%${q}%`;
      sql += `
        AND (
          r.judul LIKE ?
          OR r.deskripsi LIKE ?
          OR EXISTS (
            SELECT 1 FROM BahanResep b
            WHERE b.resep_id = r.id AND b.nama_bahan LIKE ?
          )
        )
      `;
      params.push(like, like, like);
    }

    sql += ' ORDER BY r.created_at DESC';
    const [rows] = await pool.query(sql, params);
    const ids = rows.map((r) => r.id);
    const [bahanMap, bookmarkSet] = await Promise.all([
      getBahanMap(ids),
      getBookmarkSet(req.user?.id, ids),
    ]);

    const data = rows.map((r) => ({
      ...r,
      is_bookmarked: bookmarkSet.has(r.id),
      bahan: bahanMap.get(r.id) || [],
    }));

    return res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('getPublicResep error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const getMyResep = async (req, res) => {
  try {
    const status = (req.query.status || '').trim().toUpperCase();
    const validStatuses = ['PRIVATE', 'PENDING', 'APPROVED', 'REJECTED'];
    const params = [req.user.id];

    let sql = `
      SELECT r.id, r.user_id, u.nama AS penulis, r.judul, r.deskripsi, r.porsi,
             r.waktu_masak_menit, r.langkah_masak, r.status_publikasi,
             r.catatan_moderasi, r.created_at
      FROM Resep r
      JOIN Users u ON r.user_id = u.id
      WHERE r.user_id = ?
    `;

    if (status && validStatuses.includes(status)) {
      sql += ' AND r.status_publikasi = ?';
      params.push(status);
    }

    sql += ' ORDER BY r.created_at DESC';
    const [rows] = await pool.query(sql, params);
    const ids = rows.map((r) => r.id);
    const [bahanMap, bookmarkSet] = await Promise.all([
      getBahanMap(ids),
      getBookmarkSet(req.user.id, ids),
    ]);

    const data = rows.map((r) => ({
      ...r,
      is_bookmarked: bookmarkSet.has(r.id),
      bahan: bahanMap.get(r.id) || [],
    }));

    return res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('getMyResep error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const getResepById = async (req, res) => {
  try {
    const resepId = Number(req.params.id);
    if (!Number.isInteger(resepId) || resepId <= 0) {
      return res.status(400).json({ success: false, message: 'ID resep tidak valid.' });
    }

    const [rows] = await pool.query(
      `SELECT r.id, r.user_id, u.nama AS penulis, r.judul, r.deskripsi, r.porsi,
              r.waktu_masak_menit, r.langkah_masak, r.status_publikasi,
              r.catatan_moderasi, r.created_at
       FROM Resep r
       JOIN Users u ON r.user_id = u.id
       WHERE r.id = ?`,
      [resepId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Resep tidak ditemukan.' });
    }

    const resep = rows[0];
    const canView =
      resep.status_publikasi === 'APPROVED' ||
      (req.user && (req.user.id === resep.user_id || req.user.role === 'admin'));

    if (!canView) {
      return res.status(403).json({ success: false, message: 'Kamu tidak memiliki akses ke resep ini.' });
    }

    const [bahanMap, bookmarkSet] = await Promise.all([
      getBahanMap([resep.id]),
      getBookmarkSet(req.user?.id, [resep.id]),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...resep,
        is_bookmarked: bookmarkSet.has(resep.id),
        bahan: bahanMap.get(resep.id) || [],
      },
    });
  } catch (err) {
    console.error('getResepById error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const createResep = async (req, res) => {
  const { judul, deskripsi, porsi, waktu_masak_menit, langkah_masak, status_publikasi, bahan } = req.body;

  if (!judul?.trim() || !deskripsi?.trim() || !langkah_masak?.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Judul, deskripsi, dan langkah_masak wajib diisi.',
    });
  }

  const parsedPorsi = Number(porsi);
  const parsedWaktu = Number(waktu_masak_menit);
  if (!Number.isInteger(parsedPorsi) || parsedPorsi <= 0) {
    return res.status(400).json({ success: false, message: 'Porsi harus berupa angka bulat > 0.' });
  }
  if (!Number.isInteger(parsedWaktu) || parsedWaktu <= 0) {
    return res.status(400).json({ success: false, message: 'waktu_masak_menit harus angka bulat > 0.' });
  }

  const bahanError = validateBahanList(bahan);
  if (bahanError) {
    return res.status(400).json({ success: false, message: bahanError });
  }

  const requestedStatus = status_publikasi ? status_publikasi.toUpperCase() : 'PRIVATE';
  if (!ALLOWED_USER_STATUS.includes(requestedStatus)) {
    return res.status(400).json({
      success: false,
      message: 'Status awal hanya boleh PRIVATE atau PENDING.',
    });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [insertResep] = await conn.query(
      `INSERT INTO Resep (user_id, judul, deskripsi, porsi, waktu_masak_menit, langkah_masak, status_publikasi)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, judul.trim(), deskripsi.trim(), parsedPorsi, parsedWaktu, langkah_masak.trim(), requestedStatus]
    );
    const resepId = insertResep.insertId;

    const bahanValues = bahan.map((b) => [
      resepId,
      b.nama_bahan.trim(),
      b.jumlah.toString().trim(),
      b.satuan.trim(),
      Boolean(b.is_bahan_utama),
    ]);

    await conn.query(
      'INSERT INTO BahanResep (resep_id, nama_bahan, jumlah, satuan, is_bahan_utama) VALUES ?',
      [bahanValues]
    );

    await conn.commit();

    const [createdRows] = await pool.query(
      `SELECT r.id, r.user_id, u.nama AS penulis, r.judul, r.deskripsi, r.porsi,
              r.waktu_masak_menit, r.langkah_masak, r.status_publikasi,
              r.catatan_moderasi, r.created_at
       FROM Resep r
       JOIN Users u ON r.user_id = u.id
       WHERE r.id = ?`,
      [resepId]
    );
    const bahanMap = await getBahanMap([resepId]);

    return res.status(201).json({
      success: true,
      message: 'Resep berhasil dibuat.',
      data: {
        ...createdRows[0],
        is_bookmarked: false,
        bahan: bahanMap.get(resepId) || [],
      },
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error('createResep error:', err);
    return res.status(500).json({ success: false, message: 'Gagal menyimpan resep.' });
  } finally {
    if (conn) conn.release();
  }
};

const updateResep = async (req, res) => {
  const resepId = Number(req.params.id);
  if (!Number.isInteger(resepId) || resepId <= 0) {
    return res.status(400).json({ success: false, message: 'ID resep tidak valid.' });
  }

  let existing;
  try {
    const [rows] = await pool.query('SELECT * FROM Resep WHERE id = ?', [resepId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Resep tidak ditemukan.' });
    }
    existing = rows[0];
  } catch (err) {
    console.error('updateResep check error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }

  if (existing.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Kamu tidak berhak mengubah resep ini.' });
  }

  const judul = req.body.judul !== undefined ? req.body.judul.trim() : existing.judul;
  const deskripsi = req.body.deskripsi !== undefined ? req.body.deskripsi.trim() : existing.deskripsi;
  const langkahMasak = req.body.langkah_masak !== undefined ? req.body.langkah_masak.trim() : existing.langkah_masak;
  const porsi = req.body.porsi !== undefined ? Number(req.body.porsi) : existing.porsi;
  const waktu = req.body.waktu_masak_menit !== undefined ? Number(req.body.waktu_masak_menit) : existing.waktu_masak_menit;
  const bahan = req.body.bahan;

  if (!judul || !deskripsi || !langkahMasak) {
    return res.status(400).json({ success: false, message: 'Judul, deskripsi, dan langkah_masak tidak boleh kosong.' });
  }
  if (!Number.isInteger(porsi) || porsi <= 0 || !Number.isInteger(waktu) || waktu <= 0) {
    return res.status(400).json({ success: false, message: 'Porsi dan waktu_masak_menit harus angka bulat > 0.' });
  }

  if (bahan !== undefined) {
    const bahanError = validateBahanList(bahan);
    if (bahanError) {
      return res.status(400).json({ success: false, message: bahanError });
    }
  }

  let nextStatus = existing.status_publikasi;
  let nextCatatan = existing.catatan_moderasi;

  if (req.user.role !== 'admin') {
    if (req.body.status_publikasi !== undefined) {
      const requested = req.body.status_publikasi.toUpperCase();
      if (!ALLOWED_USER_STATUS.includes(requested)) {
        return res.status(400).json({
          success: false,
          message: 'Pengguna hanya dapat mengubah status ke PRIVATE atau PENDING.',
        });
      }
      nextStatus = requested;
      if (requested === 'PENDING') nextCatatan = null;
    } else if (existing.status_publikasi === 'APPROVED' || existing.status_publikasi === 'REJECTED') {
      // Edit pada resep yang sudah dimoderasi mengembalikannya ke PRIVATE agar direview ulang saat diajukan
      nextStatus = 'PRIVATE';
      nextCatatan = null;
    }
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();

    await conn.query(
      `UPDATE Resep
       SET judul = ?, deskripsi = ?, porsi = ?, waktu_masak_menit = ?,
           langkah_masak = ?, status_publikasi = ?, catatan_moderasi = ?
       WHERE id = ?`,
      [judul, deskripsi, porsi, waktu, langkahMasak, nextStatus, nextCatatan, resepId]
    );

    if (bahan !== undefined) {
      await conn.query('DELETE FROM BahanResep WHERE resep_id = ?', [resepId]);
      const bahanValues = bahan.map((b) => [
        resepId,
        b.nama_bahan.trim(),
        b.jumlah.toString().trim(),
        b.satuan.trim(),
        Boolean(b.is_bahan_utama),
      ]);
      await conn.query(
        'INSERT INTO BahanResep (resep_id, nama_bahan, jumlah, satuan, is_bahan_utama) VALUES ?',
        [bahanValues]
      );
    }

    await conn.commit();

    const [updatedRows] = await pool.query(
      `SELECT r.id, r.user_id, u.nama AS penulis, r.judul, r.deskripsi, r.porsi,
              r.waktu_masak_menit, r.langkah_masak, r.status_publikasi,
              r.catatan_moderasi, r.created_at
       FROM Resep r
       JOIN Users u ON r.user_id = u.id
       WHERE r.id = ?`,
      [resepId]
    );
    const [bahanMap, bookmarkSet] = await Promise.all([
      getBahanMap([resepId]),
      getBookmarkSet(req.user.id, [resepId]),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Resep berhasil diperbarui.',
      data: {
        ...updatedRows[0],
        is_bookmarked: bookmarkSet.has(resepId),
        bahan: bahanMap.get(resepId) || [],
      },
    });
  } catch (err) {
    if (conn) await conn.rollback();
    console.error('updateResep error:', err);
    return res.status(500).json({ success: false, message: 'Gagal memperbarui resep.' });
  } finally {
    if (conn) conn.release();
  }
};

const submitResep = async (req, res) => {
  try {
    const resepId = Number(req.params.id);
    if (!Number.isInteger(resepId) || resepId <= 0) {
      return res.status(400).json({ success: false, message: 'ID resep tidak valid.' });
    }

    const [rows] = await pool.query('SELECT id, user_id, status_publikasi FROM Resep WHERE id = ?', [resepId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Resep tidak ditemukan.' });
    }
    if (rows[0].user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Hanya pemilik resep yang dapat mengajukan publikasi.' });
    }

    await pool.query(
      "UPDATE Resep SET status_publikasi = 'PENDING', catatan_moderasi = NULL WHERE id = ?",
      [resepId]
    );

    return res.status(200).json({
      success: true,
      message: 'Resep berhasil diajukan untuk moderasi admin (PENDING).',
      data: { id: resepId, status_publikasi: 'PENDING' },
    });
  } catch (err) {
    console.error('submitResep error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const deleteResep = async (req, res) => {
  try {
    const resepId = Number(req.params.id);
    if (!Number.isInteger(resepId) || resepId <= 0) {
      return res.status(400).json({ success: false, message: 'ID resep tidak valid.' });
    }

    const [rows] = await pool.query('SELECT id, user_id FROM Resep WHERE id = ?', [resepId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Resep tidak ditemukan.' });
    }
    if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Kamu tidak berhak menghapus resep ini.' });
    }

    await pool.query('DELETE FROM Resep WHERE id = ?', [resepId]);
    return res.status(200).json({ success: true, message: 'Resep berhasil dihapus.' });
  } catch (err) {
    console.error('deleteResep error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

module.exports = {
  getBahanMap,
  getPublicResep,
  getMyResep,
  getResepById,
  createResep,
  updateResep,
  submitResep,
  deleteResep,
};