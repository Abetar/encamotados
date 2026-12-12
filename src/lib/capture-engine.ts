import type { WorkSchedule } from './interpretation/times';
import { interpretConversation } from './interpretation/conversation';

export type CaptureInput = { source: 'text' | 'dictation'; text: string; timezone: string; now?: Date; workSchedule?: WorkSchedule };
// Additional sources can produce this text contract without duplicating interpretation.
export function runCapture(input: CaptureInput) {
  const result = interpretConversation(input.text, input.timezone, input.now, input.workSchedule);
  return { ...result, requiresReview: input.source === 'dictation' || result.requiresReview };
}
