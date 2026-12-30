const pool = require('../config/db');

const VALID_WAKTU = ['Pagi', 'Siang', 'Malam'];
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const getMealPlans = async (req, res) => {
  try {
    const { start, end, tanggal } = req.query;
    const conditions = ['mp.user_id = ?'];
    const params = [req.user.id];

    if (tanggal) {
      if (!DATE_REGEX.test(tanggal)) {
        return res.status(400).json({ success: false, message: 'Format tanggal harus YYYY-MM-DD.' });
      }
      conditions.push('mp.tanggal_masak = ?');
      params.push(tanggal);
    } else {
      if (start) {
        if (!DATE_REGEX.test(start)) {
          return res.status(400).json({ success: false, message: 'Format start harus YYYY-MM-DD.' });
        }
        conditions.push('mp.tanggal_masak >= ?');
        params.push(start);
      }
      if (end) {
        if (!DATE_REGEX.test(end)) {
          return res.status(400).json({ success: false, message: 'Format end harus YYYY-MM-DD.' });
        }
        conditions.push('mp.tanggal_masak <= ?');
        params.push(end);
      }
    }

    const [rows] = await pool.query(
      `SELECT mp.id, mp.user_id, mp.resep_id,
              DATE_FORMAT(mp.tanggal_masak, '%Y-%m-%d') AS tanggal_masak,
              mp.waktu_makan, mp.catatan,
              r.judul AS judul_resep, r.porsi, r.waktu_masak_menit, r.status_publikasi
       FROM MealPlan mp
       JOIN Resep r ON mp.resep_id = r.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY mp.tanggal_masak ASC, FIELD(mp.waktu_makan, 'Pagi', 'Siang', 'Malam')`,
      params
    );

    return res.status(200).json({ success: true, data: rows });
  } catch (err) {
    console.error('getMealPlans error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const exportGroceryList = async (req, res) => {
  try {
    const { start, end, format } = req.query;
    const conditions = ['mp.user_id = ?'];
    const params = [req.user.id];

    if (start) {
      if (!DATE_REGEX.test(start)) {
        return res.status(400).json({ success: false, message: 'Format start harus YYYY-MM-DD.' });
      }
      conditions.push('mp.tanggal_masak >= ?');
      params.push(start);
    }
    if (end) {
      if (!DATE_REGEX.test(end)) {
        return res.status(400).json({ success: false, message: 'Format end harus YYYY-MM-DD.' });
      }
      conditions.push('mp.tanggal_masak <= ?');
      params.push(end);
    }

    const [rows] = await pool.query(
      `SELECT mp.id AS mealplan_id,
              DATE_FORMAT(mp.tanggal_masak, '%Y-%m-%d') AS tanggal_masak,
              mp.waktu_makan,
              r.judul AS judul_resep,
              b.nama_bahan, b.jumlah, b.satuan
       FROM MealPlan mp
       JOIN Resep r ON mp.resep_id = r.id
       JOIN BahanResep b ON r.id = b.resep_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY b.nama_bahan ASC`,
      params
    );

    const [[{ total_jadwal }]] = await pool.query(
      `SELECT COUNT(*) AS total_jadwal FROM MealPlan mp WHERE ${conditions.join(' AND ')}`,
      params
    );

    // Agregasi bahan berdasarkan nama + satuan
    const grouped = new Map();
    for (const row of rows) {
      const nama = row.nama_bahan.trim();
      const satuan = row.satuan.trim();
      const key = `${nama.toLowerCase()}__${satuan.toLowerCase()}`;
      const rawJumlah = row.jumlah.toString().trim().replace(',', '.');
      const isNumeric = /^\d+(\.\d+)?$/.test(rawJumlah);

      if (!grouped.has(key)) {
        grouped.set(key, {
          nama_bahan: nama,
          satuan,
          numeric_sum: isNumeric ? parseFloat(rawJumlah) : null,
          non_numeric_parts: isNumeric ? [] : [row.jumlah.toString().trim()],
          digunakan_di: new Set([row.judul_resep]),
        });
      } else {
        const entry = grouped.get(key);
        entry.digunakan_di.add(row.judul_resep);
        if (isNumeric && entry.numeric_sum !== null && entry.non_numeric_parts.length === 0) {
          entry.numeric_sum += parseFloat(rawJumlah);
        } else {
          if (entry.numeric_sum !== null) {
            entry.non_numeric_parts.push(Number(entry.numeric_sum.toFixed(2)).toString());
            entry.numeric_sum = null;
          }
          entry.non_numeric_parts.push(row.jumlah.toString().trim());
        }
      }
    }

    const daftarBelanja = Array.from(grouped.values())
      .map((item) => ({
        nama_bahan: item.nama_bahan,
        total_jumlah:
          item.numeric_sum !== null
            ? Number(item.numeric_sum.toFixed(2)).toString()
            : item.non_numeric_parts.join(' + '),
        satuan: item.satuan,
        digunakan_di: Array.from(item.digunakan_di),
      }))
      .sort((a, b) => a.nama_bahan.localeCompare(b.nama_bahan));

    const rentang = start || end ? `${start || 'awal'} s/d ${end || 'akhir'}` : 'Semua jadwal';
    const lines = [
      'DAFTAR BELANJA - SISARASA',
      `Periode: ${rentang}`,
      `Total Jadwal Masak: ${Number(total_jadwal)} resep`,
      '====================================',
    ];

    if (daftarBelanja.length === 0) {
      lines.push('(Belum ada bahan untuk periode ini)');
    } else {
      for (const item of daftarBelanja) {
        lines.push(`[ ] ${item.nama_bahan}: ${item.total_jumlah} ${item.satuan}`);
      }
    }

    const textContent = lines.join('\n');

    if ((format || '').toLowerCase() === 'txt') {
      res.set('Content-Type', 'text/plain; charset=utf-8');
      res.set('Content-Disposition', 'attachment; filename="grocery-list-sisarasa.txt"');
      return res.status(200).send(textContent);
    }

    return res.status(200).json({
      success: true,
      data: {
        rentang,
        total_jadwal: Number(total_jadwal),
        total_item_bahan: daftarBelanja.length,
        daftar_belanja: daftarBelanja,
        text_content: textContent,
      },
    });
  } catch (err) {
    console.error('exportGroceryList error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const createMealPlan = async (req, res) => {
  try {
    const { resep_id, tanggal_masak, waktu_makan, catatan } = req.body;
    const resepId = Number(resep_id);

    if (!Number.isInteger(resepId) || resepId <= 0) {
      return res.status(400).json({ success: false, message: 'resep_id tidak valid.' });
    }
    if (!tanggal_masak || !DATE_REGEX.test(tanggal_masak)) {
      return res.status(400).json({ success: false, message: 'tanggal_masak wajib format YYYY-MM-DD.' });
    }
    if (!VALID_WAKTU.includes(waktu_makan)) {
      return res.status(400).json({ success: false, message: 'waktu_makan wajib Pagi, Siang, atau Malam.' });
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
      return res.status(403).json({ success: false, message: 'Resep belum dipublikasikan dan bukan milikmu.' });
    }

    const [result] = await pool.query(
      'INSERT INTO MealPlan (user_id, resep_id, tanggal_masak, waktu_makan, catatan) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, resepId, tanggal_masak, waktu_makan, catatan ? catatan.trim() : null]
    );

    const [created] = await pool.query(
      `SELECT mp.id, mp.user_id, mp.resep_id,
              DATE_FORMAT(mp.tanggal_masak, '%Y-%m-%d') AS tanggal_masak,
              mp.waktu_makan, mp.catatan,
              r.judul AS judul_resep, r.porsi, r.waktu_masak_menit, r.status_publikasi
       FROM MealPlan mp
       JOIN Resep r ON mp.resep_id = r.id
       WHERE mp.id = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Jadwal makan berhasil ditambahkan.',
      data: created[0],
    });
  } catch (err) {
    console.error('createMealPlan error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const updateMealPlan = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'ID meal plan tidak valid.' });
    }

    const [rows] = await pool.query(
      `SELECT id, user_id, resep_id, DATE_FORMAT(tanggal_masak, '%Y-%m-%d') AS tanggal_masak, waktu_makan, catatan
       FROM MealPlan WHERE id = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Jadwal makan tidak ditemukan.' });
    }
    const existing = rows[0];
    if (existing.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Kamu tidak berhak mengubah jadwal ini.' });
    }

    const resepId = req.body.resep_id !== undefined ? Number(req.body.resep_id) : existing.resep_id;
    const tanggal = req.body.tanggal_masak !== undefined ? req.body.tanggal_masak : existing.tanggal_masak;
    const waktu = req.body.waktu_makan !== undefined ? req.body.waktu_makan : existing.waktu_makan;
    const catatan = req.body.catatan !== undefined ? (req.body.catatan ? req.body.catatan.trim() : null) : existing.catatan;

    if (!Number.isInteger(resepId) || resepId <= 0) {
      return res.status(400).json({ success: false, message: 'resep_id tidak valid.' });
    }
    if (!DATE_REGEX.test(tanggal)) {
      return res.status(400).json({ success: false, message: 'tanggal_masak wajib format YYYY-MM-DD.' });
    }
    if (!VALID_WAKTU.includes(waktu)) {
      return res.status(400).json({ success: false, message: 'waktu_makan wajib Pagi, Siang, atau Malam.' });
    }

    await pool.query(
      'UPDATE MealPlan SET resep_id = ?, tanggal_masak = ?, waktu_makan = ?, catatan = ? WHERE id = ?',
      [resepId, tanggal, waktu, catatan, id]
    );

    const [updated] = await pool.query(
      `SELECT mp.id, mp.user_id, mp.resep_id,
              DATE_FORMAT(mp.tanggal_masak, '%Y-%m-%d') AS tanggal_masak,
              mp.waktu_makan, mp.catatan,
              r.judul AS judul_resep, r.porsi, r.waktu_masak_menit, r.status_publikasi
       FROM MealPlan mp
       JOIN Resep r ON mp.resep_id = r.id
       WHERE mp.id = ?`,
      [id]
    );

    return res.status(200).json({
      success: true,
      message: 'Jadwal makan berhasil diperbarui.',
      data: updated[0],
    });
  } catch (err) {
    console.error('updateMealPlan error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

const deleteMealPlan = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'ID meal plan tidak valid.' });
    }

    const [rows] = await pool.query('SELECT id, user_id FROM MealPlan WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Jadwal makan tidak ditemukan.' });
    }
    if (rows[0].user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Kamu tidak berhak menghapus jadwal ini.' });
    }

    await pool.query('DELETE FROM MealPlan WHERE id = ?', [id]);
    return res.status(200).json({ success: true, message: 'Jadwal makan berhasil dihapus.' });
  } catch (err) {
    console.error('deleteMealPlan error:', err);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server.' });
  }
};

module.exports = {
  getMealPlans,
  exportGroceryList,
  createMealPlan,
  updateMealPlan,
  deleteMealPlan,
};