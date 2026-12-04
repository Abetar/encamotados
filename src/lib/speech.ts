export type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
export type SpeechEvent = { resultIndex: number; results: { length: number; [index: number]: SpeechResult } };
export interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onstart: (() => void) | null; onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: SpeechEvent) => void) | null;
  start(): void; stop(): void; abort(): void;
}
export type RecognitionConstructor = new () => Recognition;

// Recognition result indices identify replacements, not append-only fragments.
export function accumulateSpeech(previous: Map<number, { text: string; final: boolean }>, event: SpeechEvent) {
  const next = new Map(previous);
  for (let index = event.resultIndex; index < event.results.length; index++) {
    next.set(index, { text: event.results[index][0].transcript.trim(), final: event.results[index].isFinal });
  }
  for (const index of next.keys()) if (index >= event.results.length) next.delete(index);
  return next;
}
export function speechText(results: Map<number, { text: string; final: boolean }>, finalOnly = false) {
  return [...results.entries()].sort(([a], [b]) => a - b).filter(([, result]) => !finalOnly || result.final).map(([, result]) => result.text).filter(Boolean).join(' ');
}
