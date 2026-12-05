// Check if we're in a Node.js environment (server-side)
const isServer = typeof process !== 'undefined' && process.versions && process.versions.node;

// Only import Prisma on the server side
let prisma: any = null;

if (isServer) {
  try {
    const { PrismaClient } = require('@prisma/client');

    const globalForPrisma = globalThis as unknown as {
      prisma: any | undefined
    };

    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL must be configured on the server')
    }

    prisma = globalForPrisma.prisma ?? new PrismaClient();

    if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
  } catch (error) {
    console.error('Failed to initialize Prisma:', error);
  }
}

export { prisma };