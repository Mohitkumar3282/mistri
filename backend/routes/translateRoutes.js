import express from 'express';
import { translateTexts } from '../controllers/translateController.js';

const router = express.Router();

router.post('/', translateTexts);

export default router;
