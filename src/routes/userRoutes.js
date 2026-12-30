const express = require('express');
const router = express.Router();
const { getMe, updateMe, getAllUsers, getUserById } = require('../controllers/userController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

router.use(verifyToken);
router.get('/me', getMe);
router.put('/me', updateMe);
router.get('/', isAdmin, getAllUsers);
router.get('/:id', getUserById);

module.exports = router;