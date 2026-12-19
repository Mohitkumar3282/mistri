import express from 'express';
import {
  registerUser,
  loginUser,
  getMe,
  updateFcmToken,
  getFcmTokenStatus,
  getAccountData,
  updateAccountData,
  firebaseLogin,
} from '../controllers/authController.js';
import { rateLimit } from 'express-rate-limit';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
// Throttle credential guessing: 20 attempts per IP per 15 minutes (per worker).
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Please try again later.' },
});

router.post('/login', loginLimiter, loginUser);
router.post('/firebase', firebaseLogin);
router.get('/me', protect, getMe);

// Saved addresses and wishlist for the signed-in account
router.route('/account').get(protect, getAccountData).put(protect, updateAccountData);

// Middleware to optionally authenticate if Bearer token is provided
const optionalProtect = (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    return protect(req, res, next);
  }
  next();
};

// FCM Token Endpoints (supports GET for inspection and POST for saving token)
router.route('/fcm-token')
  .get(getFcmTokenStatus)
  .post(optionalProtect, updateFcmToken);

router.route('/fcm-token/')
  .get(getFcmTokenStatus)
  .post(optionalProtect, updateFcmToken);

export default router;

