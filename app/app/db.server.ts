import { PrismaClient } from "@prisma/client";

declare global {
  // Prevent multiple instances during hot reload in development
  // eslint-disable-next-line no-var
  var prismaClient: PrismaClient | undefined;
}

const prisma: PrismaClient =
  global.prismaClient ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  global.prismaClient = prisma;
}

export default prisma;
