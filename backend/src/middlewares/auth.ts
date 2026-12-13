// src/middlewares/auth.ts
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

import { env } from '../config/env';
import { prisma } from '../config/prisma';
import type { AuthUser, UserRole } from '../types/auth';

interface AccessTokenPayload {
  sub: number | string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

const AUTH_CACHE_TTL_MS = 10_000;
const AUTH_CACHE_MAX = 2_000;
const authUserCache = new Map<number, { user: { id: number; role: UserRole; isActive: boolean }; expiresAt: number }>();

function sendError(res: Response, status: number, message: string) {
  return res.status(status).json({ success: false, message });
}

export function authMiddleware() {
  return async (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return sendError(res, 401, 'Unauthorized');
    }

    const token = header.substring(7);
    try {
      const payload = jwt.verify(token, env.jwtAccessSecret) as AccessTokenPayload;
      const userId = typeof payload.sub === 'string' ? parseInt(payload.sub, 10) : payload.sub;
      const now = Date.now();
      const cached = authUserCache.get(userId);
      let user = cached && cached.expiresAt > now ? cached.user : null;

      if (!user) {
        const dbUser = await prisma.user.findUnique({
          where: { id: userId },
          select: { id: true, role: true, isActive: true }
        });
        if (!dbUser) return sendError(res, 401, 'User inactive or not found');
        user = dbUser;
        if (authUserCache.size >= AUTH_CACHE_MAX) {
          const oldestKey = authUserCache.keys().next().value;
          if (oldestKey !== undefined) authUserCache.delete(oldestKey);
        }
        authUserCache.set(userId, { user, expiresAt: now + AUTH_CACHE_TTL_MS });
      }

      if (!user.isActive) return sendError(res, 401, 'User inactive or not found');

      req.user = { id: user.id, role: user.role };
      return next();
    } catch {
      return sendError(res, 401, 'Invalid token');
    }
  };
}

export function restrictToAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'ADMIN') return sendError(res, 403, 'Admin only');
  return next();
}

/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
/* eslint-enable @typescript-eslint/no-namespace */

export default authMiddleware;
