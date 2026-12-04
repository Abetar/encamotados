import { interpretConversation } from './interpretation/conversation';

export type CaptureInput = { source: 'text' | 'dictation'; text: string; timezone: string; now?: Date };
// Additional sources can produce this text contract without duplicating interpretation.
export function runCapture(input: CaptureInput) {
  const result = interpretConversation(input.text, input.timezone, input.now);
  return { ...result, requiresReview: input.source === 'dictation' || result.requiresReview };
}
