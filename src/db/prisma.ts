import { PrismaClient } from "@prisma/client";

/**
 * Prevent multiple PrismaClient instances in development
 * (caused by ts-node / nodemon / hot reload)
 */
// const globalForPrisma = global as unknown as {
//   prisma?: PrismaClient;
// };

// export const prisma =
//   globalForPrisma.prisma ??
//   new PrismaClient({
//     log: ["query", "error", "warn"],
//   });

// if (process.env.NODE_ENV !== "production") {
//   globalForPrisma.prisma = prisma;
// }
export const prisma = new PrismaClient();
