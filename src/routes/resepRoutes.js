const express = require('express');
const router = express.Router();
const {
  getPublicResep,
  getMyResep,
  getResepById,
  createResep,
  updateResep,
  submitResep,
  deleteResep,
} = require('../controllers/resepController');
const { verifyToken, optionalAuth } = require('../middleware/authMiddleware');

router.get('/', optionalAuth, getPublicResep);
router.get('/mine', verifyToken, getMyResep);
router.get('/:id', optionalAuth, getResepById);
router.post('/', verifyToken, createResep);
router.put('/:id', verifyToken, updateResep);
router.patch('/:id/submit', verifyToken, submitResep);
router.delete('/:id', verifyToken, deleteResep);

module.exports = router;