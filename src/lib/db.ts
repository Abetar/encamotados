import 'server-only';
import { PrismaClient } from '@/generated/prisma';
const globalDb = globalThis as unknown as { prisma?: PrismaClient };
// Development HMR can retain a client generated before the additive capture model.
export const db = globalDb.prisma?.reminder ? globalDb.prisma : new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalDb.prisma = db;
