import { Prisma } from '@prisma/client';

// Cannot reach, timed out, closed the connection, no free connection in time.
const OUTAGE_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024']);

export const DATABASE_RETRY_SECONDS = 10;

// P2028 also covers a transaction that ran too long, which is not an outage.
const cannotStartTransaction = (error: Prisma.PrismaClientKnownRequestError) =>
  error.code === 'P2028' &&
  error.message.includes('Unable to start a transaction');

export const isDatabaseOutage = (error: unknown) =>
  error instanceof Prisma.PrismaClientInitializationError ||
  (error instanceof Prisma.PrismaClientKnownRequestError &&
    (OUTAGE_CODES.has(error.code) || cannotStartTransaction(error)));
