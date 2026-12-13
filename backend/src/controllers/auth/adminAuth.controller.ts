// src/controllers/auth/adminAuth.controller.ts
import type { Request, Response } from 'express';

import { prisma } from '../../config/prisma';
import { AuthService } from '../../services/auth.service';

function error(res: Response, code: number, message: string) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  return res.status(code).json({ success: false, message });
}

function success(res: Response, data: unknown) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  return res.json({ success: true, ...(data as object) });
}

export const AdminAuthController = {
  login: async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) return error(res, 400, 'Email and password required');

      const result = await AuthService.login(email, password, { requiredRole: 'ADMIN' });
      return success(res, result);
    } catch (err: unknown) {
      const status = (err as { statusCode?: number })?.statusCode ?? 401;
      const message = err instanceof Error ? err.message : 'Login failed';
      return error(res, status, message);
    }
  },

  logout: async (req: Request, res: Response) => {
    try {
      const { refreshToken } = req.body;
      if (refreshToken) await AuthService.logout(refreshToken);
      return success(res, { message: 'Logged out' });
    } catch {
      return success(res, { message: 'Logged out' });
    }
  },

  getProfile: async (req: Request, res: Response) => {
    try {
      if (!req.user) return error(res, 401, 'Unauthorized');
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { id: true, name: true, email: true, role: true, createdAt: true }
      });
      return success(res, { user });
    } catch {
      return error(res, 500, 'Failed to get profile');
    }
  }
};

export default AdminAuthController;
