// src/server.ts
import "dotenv/config";
import http from "http";

import { createApp } from "./app";
import { prisma } from "./config/prisma";
import { setupSwagger } from "./config/swagger";
import { initSocket } from "./socket";
import { assertProviderHealthSchemaReady } from "./startup/providerHealthSchemaCheck";
import { startMaintenanceCleanup } from "./workers/cleanupWorker";


const PORT = process.env.PORT || 4000;

async function bootstrap(): Promise<void> {
  await assertProviderHealthSchemaReady();

  const app = createApp();

  // ---------------------------
  // 🌐 Swagger / OpenAPI Setup (disabled in production unless explicitly enabled)
  // ---------------------------
  if (process.env.NODE_ENV !== "production" || process.env.ENABLE_SWAGGER === "true") {
    setupSwagger(app);
  }

  // ---------------------------
  // HTTP + Socket.io Integration
  // ---------------------------
  const server = http.createServer(app);
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 70_000;

  // Socket.io
  const io = initSocket(server);

  // ---------------------------
  // 🧹 Periodic Expired Session/Token Cleanup
  // ---------------------------
  const stopCleanup = startMaintenanceCleanup();

  // ---------------------------
  // 🚀 Start HTTP Server
  // ---------------------------
  server.listen(PORT, () => {
    console.log(`===========================================`);
    console.log(`✅ Godfather backend running on: http://localhost:${PORT}`);
    if (process.env.NODE_ENV !== "production" || process.env.ENABLE_SWAGGER === "true") {
      console.log(`📘 Swagger Docs available at:  http://localhost:${PORT}/docs`);
    }
    console.log(`💬 Socket.io live on: ws://localhost:${PORT}`);
    console.log(`===========================================`);
  });

  // -------------------------------------------------
  // 🧹 Graceful Shutdown (Docker / PM2 / cPanel safe)
  // -------------------------------------------------
  let isShuttingDown = false;
  const shutdown = () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log("🔻 Received shutdown signal, cleaning up...");
    stopCleanup();

    const forceTimer = setTimeout(() => {
      console.error("⚠️ Graceful shutdown timed out, forcing exit.");
      process.exit(1);
    }, 10_000);
    forceTimer.unref();

    // Close WebSocket server
    io.close(() => console.log("💬 Socket server closed."));

    // Close HTTP server and Prisma pool
    server.close(async () => {
      console.log("🛑 HTTP server closed.");
      try {
        await prisma.$disconnect();
      } finally {
        clearTimeout(forceTimer);
        process.exit(0);
      }
    });
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

// ---------------------------
// Bootstrap App
// ---------------------------
bootstrap().catch((err) => {
  console.error("❌ Failed to bootstrap server:", err);
  process.exit(1);
});
