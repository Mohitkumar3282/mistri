import express from 'express';
import { protect } from '../middlewares/authMiddleware.js';
import { myMilestoneProgress } from '../controllers/milestoneController.js';

const router = express.Router();
router.use(protect);
router.get('/me', myMilestoneProgress);
export default router;
