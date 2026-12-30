const express = require('express');
const router = express.Router();
const { getAllResepAdmin, moderateResep, getStats } = require('../controllers/adminController.js');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

router.use(verifyToken, isAdmin);
router.get('/stats', getStats);
router.get('/resep', getAllResepAdmin);
router.patch('/resep/:id/moderasi', moderateResep);

module.exports = router;