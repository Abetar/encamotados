import 'server-only';
import { Prisma } from '@/generated/prisma';
import type { TaskTiming } from './timing';
export function timingForDatabase(timing: TaskTiming | null) {
  return timing ? JSON.parse(JSON.stringify(timing)) as Prisma.InputJsonValue : Prisma.DbNull;
}
