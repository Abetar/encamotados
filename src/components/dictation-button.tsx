'use client';
import { useEffect, useRef, useState } from 'react';
import { Mic, Square, X } from 'lucide-react';
import type { Recognition, RecognitionConstructor } from '@/lib/speech';
import { bindSpeechLifecycle, createSpeechSession } from '@/lib/speech-session';

const errors: Record<string, string> = {
  'not-allowed': 'El navegador bloqueó la entrada de voz (not-allowed). Revisa el permiso de este sitio y el acceso al micrófono en el sistema. Puedes seguir escribiendo.',
  'service-not-allowed': 'El navegador no permitió el servicio de dictado (service-not-allowed). Puedes escribir o usar el dictado del teclado.',
  'audio-capture': 'No se pudo capturar audio (audio-capture). Revisa el micrófono y su acceso en el sistema.',
  network: 'No se pudo conectar con el servicio de dictado. Revisa tu conexión. Tu texto sigue aquí.',
  'language-not-supported': 'El servicio de dictado no admite español de México en este navegador. Puedes usar el dictado del teclado.',
  'no-transcript': 'El servicio de voz no devolvió texto. Liberamos el micrófono: toca de nuevo para reintentar, sin cerrar la app. También puedes usar el dictado del teclado.',
  'no-speech': 'No recibimos más voz. Conservamos tu texto; puedes volver a dictar.',
  aborted: 'El dictado se interrumpió. Conservamos el texto para que lo revises.',
  'start-failed': 'No se pudo iniciar el dictado. Puedes volver a intentarlo o continuar escribiendo.',
  background: 'Pausamos el dictado al salir de la app. Tu texto sigue aquí; toca el micrófono para empezar de nuevo.',
};
export function DictationButton({ disabled, baseText, onComplete, onText, onActiveChange }: { disabled: boolean; baseText: string; onComplete: (text: string, review: boolean) => void; onText?: (text: string) => void; onActiveChange: (active: boolean) => void }) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [active, setActive] = useState(false), [preview, setPreview] = useState(''), [message, setMessage] = useState('');
  const [ready, setReady] = useState(false), [closing, setClosing] = useState(false);
  const reusable = useRef<Recognition | null>(null);
  const session = useRef<ReturnType<typeof createSpeechSession> | null>(null);
  const constructor = useRef<RecognitionConstructor | null>(null);
  const callbacks = useRef({ onComplete, onText, onActiveChange });
  callbacks.current = { onComplete, onText, onActiveChange };
  useEffect(() => {
    const browser = window as Window & { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
    constructor.current = browser.SpeechRecognition ?? browser.webkitSpeechRecognition ?? null;
    setSupported(Boolean(constructor.current));
    const unbind = bindSpeechLifecycle(() => {
      session.current?.suspend(); session.current = null; reusable.current = null;
      setActive(false); setReady(false); setClosing(false); setPreview(''); callbacks.current.onActiveChange(false);
    });
    return () => { unbind(); session.current?.dispose(); session.current = null; reusable.current = null; };
  }, []);
  function start() {
    if (!constructor.current || session.current || disabled) return;
    setMessage(''); setPreview(''); setReady(false); setClosing(false);
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    try {
      session.current = createSpeechSession(constructor.current, {
        baseText, continuous: !ios,
        onReady: () => setReady(true),
        onStopping: () => setClosing(true),
        onRelease: (instance, canReuse) => { reusable.current = canReuse ? instance : null; },
        onActive: value => { if (!value) { session.current = null; setClosing(false); } setActive(value); callbacks.current.onActiveChange(value); },
        onText: text => { setPreview(text); callbacks.current.onText?.(text); },
        onEnd: (text, review) => { setPreview(''); callbacks.current.onComplete(text, review); },
        onError: code => { setMessage(errors[code] ?? 'El dictado se interrumpió. Conservamos el texto para que lo revises.'); },
      }, reusable.current ?? undefined);
      session.current.start();
    } catch { session.current?.dispose(); session.current = null; setActive(false); callbacks.current.onActiveChange(false); setMessage(errors['start-failed']); }
  }
  return <div className="dictation-controls">
    <button type="button" className={`icon-button ${active ? 'dictation-active' : ''}`} disabled={disabled || supported !== true || closing} aria-label={active ? (ready ? 'Terminar dictado' : 'Cancelar inicio del dictado') : 'Dictar pendiente (beta)'} aria-pressed={active} aria-describedby="dictation-privacy dictation-beta-note" title="Beta: seguimos mejorando la interpretación de los pendientes" onClick={event => { if (active) session.current?.stop(!ready); else { event.currentTarget.closest('form')?.querySelector('textarea')?.blur(); start(); } }}>{active ? <Square size={19}/> : <Mic size={21}/>}<span className="dictation-beta" aria-hidden="true">Beta</span></button>
    {active && <button type="button" className="icon-button" aria-label="Cancelar dictado" onClick={() => session.current?.stop(true)}><X size={18}/></button>}
    <small id="dictation-privacy">{supported === false ? 'Sin dictado en este navegador. Puedes usar el micrófono de tu teclado.' : 'El dictado del navegador puede usar servicios remotos. No guardamos audio.'}</small>
    <small id="dictation-beta-note" className="dictation-beta-note">Interpretación de pendientes en beta. Seguimos mejorándola.</small>
    {active && <p role="status" className="dictation-preview">{closing ? 'Cerrando micrófono…' : preview ? 'Transcribiendo…' : ready ? 'Micrófono activo; esperando texto…' : 'Iniciando micrófono…'} {preview || (ready ? 'Habla con calma. Puedes detenerlo cuando quieras.' : 'Espera a que el navegador confirme el inicio.')}</p>}
    {message && <p role="status" className="interpretation-hint">{message}</p>}
  </div>;
}
