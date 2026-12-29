import express from 'express';
import { protect } from '../middlewares/authMiddleware.js';
import { validatePartnerCode } from '../controllers/partnerCodeController.js';

const router = express.Router();
router.use(protect);
router.get('/validate', validatePartnerCode);
export default router;
