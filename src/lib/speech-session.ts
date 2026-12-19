import { accumulateSpeech, speechText, type Recognition, type RecognitionConstructor } from './speech';

type Callbacks = {
  baseText: string; continuous: boolean; onActive: (active: boolean) => void;
  onReady?: () => void; onStopping?: () => void;
  onRelease?: (instance: Recognition, reusable: boolean) => void;
  onText: (text: string) => void; onEnd: (text: string, review: boolean) => void; onError: (code: string) => void;
};
/** Results/timers belong to one session; only naturally ended engines can be reused. */
export function createSpeechSession(Constructor: RecognitionConstructor, callbacks: Callbacks, reusable?: Recognition) {
  const instance = reusable ?? new Constructor();
  let closed = false, started = false, cancelled = false, stopping = false, failed = false, abortRequested = false;
  let results = new Map<number, { text: string; final: boolean }>();
  let limit: ReturnType<typeof setTimeout> | undefined, idle: ReturnType<typeof setTimeout> | undefined, fallback: ReturnType<typeof setTimeout> | undefined;
  const joined = () => [callbacks.baseText.trim(), speechText(results)].filter(Boolean).join(' ');
  function cleanup() {
    closed = true; clearTimeout(limit); clearTimeout(idle); clearTimeout(fallback);
    instance.onstart = instance.onend = instance.onerror = instance.onresult = null;
  }
  function abort() { if (!abortRequested) { abortRequested = true; try { instance.abort(); } catch {} } }
  function finish(ended: boolean) {
    if (closed) return;
    const hasText = Boolean(speechText(results)), text = joined();
    cleanup();
    // onend already means the browser released recognition. Calling abort here
    // can poison the next WebKit session; reserve it for missing end/cancellation.
    if (!ended) abort();
    callbacks.onRelease?.(instance, ended && hasText && !failed && !cancelled && !abortRequested);
    callbacks.onActive(false);
    if (hasText) callbacks.onEnd(text, !cancelled);
  }
  function stop(cancel = false) {
    if (closed) return;
    cancelled ||= cancel;
    if (stopping) { if (cancel) abort(); return; }
    stopping = true; clearTimeout(idle); clearTimeout(limit); callbacks.onStopping?.();
    try { if (cancel) abort(); else instance.stop(); } catch { abort(); }
    // Keep the UI/session busy until end; a missing end invalidates this engine.
    if (!closed) fallback = setTimeout(() => finish(false), 1200);
  }
  function armIdle() {
    if (stopping) return;
    clearTimeout(idle);
    idle = setTimeout(() => { if (!closed) {
      failed = true; callbacks.onError(speechText(results) ? 'no-speech' : 'no-transcript'); stop();
    } }, speechText(results) ? 15_000 : 8_000);
  }
  instance.lang = 'es-MX'; instance.continuous = callbacks.continuous; instance.interimResults = true;
  instance.onstart = () => { if (!closed && !stopping) { callbacks.onReady?.(); armIdle(); } };
  instance.onresult = event => {
    if (closed) return;
    results = accumulateSpeech(results, event);
    if (!speechText(results)) return;
    callbacks.onReady?.(); callbacks.onText(joined()); armIdle();
  };
  instance.onerror = event => { if (!closed) {
    failed = true; if (!(event.error === 'aborted' && cancelled)) callbacks.onError(event.error);
    stop(cancelled);
  } };
  instance.onend = () => { if (!closed) {
    if (!speechText(results) && !cancelled && !failed) callbacks.onError('no-speech');
    finish(true);
  } };
  return {
    start() {
      if (started || closed) return;
      started = true; callbacks.onActive(true); armIdle();
      try { instance.start(); if (!closed && !stopping) limit = setTimeout(() => stop(), 60_000); }
      catch { failed = true; callbacks.onError('start-failed'); stop(true); }
    },
    stop,
    suspend() {
      if (closed) return;
      cleanup(); abort(); callbacks.onRelease?.(instance, false);
      callbacks.onActive(false); callbacks.onError('background');
    },
    dispose() { if (!closed) { cleanup(); abort(); callbacks.onRelease?.(instance, false); } },
  };
}

export function bindSpeechLifecycle(suspend: () => void, page: EventTarget = document, surface: EventTarget = window) {
  page.addEventListener('visibilitychange', suspend);
  const restore = (event: Event) => { if ((event as PageTransitionEvent).persisted) suspend(); };
  surface.addEventListener('pagehide', suspend); surface.addEventListener('pageshow', restore);
  return () => { page.removeEventListener('visibilitychange', suspend); surface.removeEventListener('pagehide', suspend); surface.removeEventListener('pageshow', restore); };
}
