// src/routes/public/auth.routes.ts
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';

import { UserAuthController } from '../../controllers/auth/userAuth.controller';
import { authMiddleware } from '../../middlewares/auth';

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts, please try again later.' },
});

router.post('/login', loginLimiter, UserAuthController.login);
router.post('/logout', UserAuthController.logout);
router.get('/profile', authMiddleware(), UserAuthController.getProfile);

export default router;
