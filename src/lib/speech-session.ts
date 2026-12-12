import { accumulateSpeech, speechText, type RecognitionConstructor } from './speech';

type Callbacks = { baseText: string; continuous: boolean; onActive: (active: boolean) => void; onReady?: () => void; onText: (text: string) => void; onEnd: (text: string, review: boolean) => void; onError: (code: string) => void };
/** A session owns its results, handlers and timers. Late events cannot enter the next session. */
export function createSpeechSession(Constructor: RecognitionConstructor, callbacks: Callbacks) {
  const instance = new Constructor();
  let closed = false, started = false, cancelled = false;
  let results = new Map<number, { text: string; final: boolean }>();
  let limit: ReturnType<typeof setTimeout> | undefined, idle: ReturnType<typeof setTimeout> | undefined, fallback: ReturnType<typeof setTimeout> | undefined;
  const joined = () => [callbacks.baseText.trim(), speechText(results)].filter(Boolean).join(' ');
  function cleanup() {
    closed = true; clearTimeout(limit); clearTimeout(idle); clearTimeout(fallback);
    instance.onstart = instance.onend = instance.onerror = instance.onresult = null;
  }
  function finish() {
    if (closed) return;
    const hasText = Boolean(speechText(results)), text = joined();
    cleanup();
    try { instance.abort(); } catch {}
    callbacks.onActive(false);
    if (hasText) callbacks.onEnd(text, !cancelled);
  }
  function stop(cancel = false) {
    if (closed) return;
    cancelled ||= cancel;
    try { if (cancel) instance.abort(); else instance.stop(); } catch { finish(); }
    // Some mobile implementations omit end after stop/abort.
    if (!closed) { clearTimeout(fallback); fallback = setTimeout(finish, 1200); }
  }
  function armIdle() {
    clearTimeout(idle);
    idle = setTimeout(() => { if (!closed) { callbacks.onError('no-speech'); stop(); } }, 15_000);
  }
  instance.lang = 'es-MX'; instance.continuous = callbacks.continuous; instance.interimResults = true;
  instance.onstart = () => { if (!closed) { callbacks.onReady?.(); armIdle(); } };
  instance.onresult = event => {
    if (closed) return;
    callbacks.onReady?.(); results = accumulateSpeech(results, event); callbacks.onText(joined()); armIdle();
  };
  instance.onerror = event => { if (!closed) { if (!(event.error === 'aborted' && cancelled)) callbacks.onError(event.error); finish(); } };
  instance.onend = () => { if (!closed) { if (!speechText(results) && !cancelled) callbacks.onError('no-speech'); finish(); } };
  return {
    start() {
      if (started || closed) return;
      started = true; callbacks.onActive(true); armIdle();
      try { instance.start(); if (!closed) limit = setTimeout(() => stop(), 60_000); }
      catch { callbacks.onError('start-failed'); finish(); }
    },
    stop,
    suspend() {
      if (closed) return;
      cleanup(); try { instance.abort(); } catch {}
      callbacks.onActive(false); callbacks.onError('background');
    },
    dispose() { if (!closed) { cleanup(); try { instance.abort(); } catch {} } },
  };
}

export function bindSpeechLifecycle(suspend: () => void, page: EventTarget = document, surface: EventTarget = window) {
  // PWA suspension/BFCache does not necessarily unmount React or deliver onend.
  page.addEventListener('visibilitychange', suspend);
  const restore = (event: Event) => { if ((event as PageTransitionEvent).persisted) suspend(); };
  surface.addEventListener('pagehide', suspend); surface.addEventListener('pageshow', restore);
  return () => { page.removeEventListener('visibilitychange', suspend); surface.removeEventListener('pagehide', suspend); surface.removeEventListener('pageshow', restore); };
}
