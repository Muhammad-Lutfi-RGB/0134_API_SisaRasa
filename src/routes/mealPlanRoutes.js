const express = require('express');
const router = express.Router();
const {
  getMealPlans,
  exportGroceryList,
  createMealPlan,
  updateMealPlan,
  deleteMealPlan,
} = require('../controllers/mealPlanController');
const { verifyToken } = require('../middleware/authMiddleware');

router.use(verifyToken);
router.get('/', getMealPlans);
router.get('/export', exportGroceryList);
router.post('/', createMealPlan);
router.put('/:id', updateMealPlan);
router.delete('/:id', deleteMealPlan);

module.exports = router;