// src/routes/admin/auth.routes.ts
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';

import { AdminAuthController } from '../../controllers/auth/adminAuth.controller';
import { authMiddleware } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/requireRole';

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts, please try again later.' },
});

router.post('/login', loginLimiter, AdminAuthController.login);
router.post('/logout', AdminAuthController.logout);

router.use(authMiddleware());
router.use(requireRole(['ADMIN']));

router.get('/profile', AdminAuthController.getProfile);

export default router;
