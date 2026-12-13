// src/config/prisma.ts
import fs from "fs";
import path from "path";
import type { PrismaClient as PrismaClientType } from "../../prisma/generated/client";

function resolvePrismaClientPath(): string {
  const candidates = [
    path.join(process.cwd(), "prisma/generated/client"),
    path.resolve(__dirname, "../../../prisma/generated/client"),
    path.resolve(__dirname, "../../prisma/generated/client"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return candidates[0];
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { PrismaClient } = require(resolvePrismaClientPath()) as {
  PrismaClient: new (...args: ConstructorParameters<typeof PrismaClientType>) => PrismaClientType;
};

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClientType;
};

function buildDatasourceUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  if (raw.includes("connection_limit=")) return raw;
  const separator = raw.includes("?") ? "&" : "?";
  const limit = process.env.PRISMA_CONNECTION_LIMIT || "10";
  const timeout = process.env.PRISMA_POOL_TIMEOUT || "10";
  return `${raw}${separator}connection_limit=${limit}&pool_timeout=${timeout}`;
}

function createPrismaClient() {
  const url = buildDatasourceUrl();
  return new PrismaClient({
    ...(url ? { datasources: { db: { url } } } : {}),
    errorFormat: process.env.NODE_ENV === "production" ? "minimal" : "pretty",
  });
}

// Reuse existing client in dev to avoid exhausting DB connections
export const prisma = globalForPrisma.prisma ?? createPrismaClient();

// Graceful shutdown handling (recommended for production)
if (process.env.NODE_ENV === "production") {
  process.on("beforeExit", async () => {
    await prisma.$disconnect();
  });
}

// Store client globally in development
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
