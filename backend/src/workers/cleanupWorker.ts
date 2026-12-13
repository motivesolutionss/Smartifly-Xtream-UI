import { prisma } from '../config/prisma';

const CLEANUP_INTERVAL_MS = 6 * 60 * 60 * 1000; // Every 6 hours
const INITIAL_DELAY_MS = 30 * 1000;

async function runExpiredTokenCleanup(): Promise<void> {
  const now = new Date();
  try {
    await Promise.all([
      prisma.session.deleteMany({ where: { expiresAt: { lt: now } } }),
      prisma.deviceToken.deleteMany({ where: { expiresAt: { lt: now } } }),
    ]);
  } catch (err) {
    console.warn('[CleanupWorker] Failed to prune expired sessions/tokens:', err);
  }
}

export function startMaintenanceCleanup(): () => void {
  const startupTimer = setTimeout(() => {
    void runExpiredTokenCleanup();
  }, INITIAL_DELAY_MS);
  startupTimer.unref();

  const intervalTimer = setInterval(() => {
    void runExpiredTokenCleanup();
  }, CLEANUP_INTERVAL_MS);
  intervalTimer.unref();

  return () => {
    clearTimeout(startupTimer);
    clearInterval(intervalTimer);
  };
}
