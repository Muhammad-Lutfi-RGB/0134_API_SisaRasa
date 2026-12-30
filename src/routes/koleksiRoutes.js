const express = require('express');
const router = express.Router();
const {
  getKoleksi,
  addKoleksi,
  updateKoleksi,
  deleteKoleksi,
  deleteKoleksiByResep,
} = require('../controllers/koleksiController');
const { verifyToken } = require('../middleware/authMiddleware');

router.use(verifyToken);
router.get('/', getKoleksi);
router.post('/', addKoleksi);
router.delete('/resep/:resepId', deleteKoleksiByResep);
router.put('/:id', updateKoleksi);
router.delete('/:id', deleteKoleksi);

module.exports = router;