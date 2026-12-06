'use client';

import { useEffect, useRef, useState } from 'react';
import { Mic, Square, X } from 'lucide-react';
import { accumulateSpeech, speechText, type Recognition, type RecognitionConstructor } from '@/lib/speech';

export function DictationButton({ disabled, baseText, onComplete, onActiveChange }: { disabled: boolean; baseText: string; onComplete: (text: string, review: boolean) => void; onActiveChange: (active: boolean) => void }) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [active, setActive] = useState(false);
  const [preview, setPreview] = useState('');
  const [message, setMessage] = useState('');
  const recognition = useRef<Recognition | null>(null);
  const constructor = useRef<RecognitionConstructor | null>(null);
  const results = useRef(new Map<number, { text: string; final: boolean }>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelled = useRef(false);
  const mounted = useRef(true);
  const finish = useRef(onComplete);
  finish.current = onComplete;
  useEffect(() => {
    mounted.current = true;
    const browser = window as Window & { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
    constructor.current = browser.SpeechRecognition ?? browser.webkitSpeechRecognition ?? null;
    setSupported(Boolean(constructor.current));
    return () => { mounted.current = false; if (timer.current) clearTimeout(timer.current); recognition.current?.abort(); };
  }, []);
  function stop(cancel: boolean) {
    cancelled.current = cancel;
    if (cancel) recognition.current?.abort(); else recognition.current?.stop();
  }
  function start() {
    if (!constructor.current || active || recognition.current) return;
    const instance = new constructor.current();
    recognition.current = instance;
    results.current.clear(); cancelled.current = false; setMessage(''); setPreview('');
    instance.lang = 'es-MX'; instance.continuous = true; instance.interimResults = true;
    instance.onstart = () => { if (mounted.current) { setActive(true); onActiveChange(true); } };
    instance.onresult = event => {
      results.current = accumulateSpeech(results.current, event);
      if (mounted.current) setPreview(speechText(results.current));
    };
    instance.onerror = event => {
      if (!mounted.current) return;
      const errors: Record<string, string> = {
        'not-allowed': 'El navegador bloqueó la entrada de voz (not-allowed). Revisa el permiso de este sitio y el acceso al micrófono en el sistema. Puedes seguir escribiendo.',
        'service-not-allowed': 'El navegador no permitió el servicio de dictado (service-not-allowed). Esto puede ocurrir aunque el micrófono tenga permiso. Puedes escribir o usar el dictado del teclado.',
        'audio-capture': 'No se pudo capturar audio (audio-capture). Revisa el micrófono seleccionado en el navegador y su acceso en el sistema.',
        network: 'No se pudo conectar con el servicio de dictado (network). Revisa tu conexión. Tu texto sigue aquí.',
        'language-not-supported': 'El servicio de dictado no admite español de México en este navegador. Puedes escribir o usar el dictado del teclado.',
        'no-speech': 'No se escuchó voz. Tu texto sigue aquí.',
        aborted: 'Dictado cancelado. Conservamos lo reconocido como texto editable.',
      };
      setMessage(errors[event.error] ?? 'El dictado se interrumpió. Conservamos el texto para que lo revises.');
    };
    instance.onend = () => {
      if (timer.current) clearTimeout(timer.current);
      if (!mounted.current) return;
      setActive(false); onActiveChange(false);
      const transcript = speechText(results.current);
      setPreview('');
      if (transcript) finish.current([baseText.trim(), transcript].filter(Boolean).join(' '), !cancelled.current);
      else setMessage(previous => previous || 'Dictado terminado sin texto nuevo. Puedes volver a intentar.');
      recognition.current = null;
    };
    try { instance.start(); timer.current = setTimeout(() => instance.stop(), 60_000); }
    catch { recognition.current = null; onActiveChange(false); setMessage('No se pudo iniciar el dictado. Puedes continuar escribiendo.'); }
  }
  return <div className="dictation-controls">
    <button type="button" className={`icon-button ${active ? 'dictation-active' : ''}`} disabled={disabled || supported !== true} aria-label={active ? 'Terminar dictado' : 'Dictar pendiente (beta)'} aria-pressed={active} aria-describedby="dictation-privacy dictation-beta-note" title="Beta: seguimos mejorando la interpretación de los pendientes" onClick={() => active ? stop(false) : start()}>{active ? <Square size={19}/> : <Mic size={21}/>}<span className="dictation-beta" aria-hidden="true">Beta</span></button>
    {active && <button type="button" className="icon-button" aria-label="Cancelar dictado" onClick={() => stop(true)}><X size={18}/></button>}
    <small id="dictation-privacy">{supported === false ? 'Sin dictado en este navegador. Puedes usar el micrófono de tu teclado.' : 'El dictado del navegador puede usar servicios remotos. No guardamos audio.'}</small>
    <small id="dictation-beta-note" className="dictation-beta-note">Interpretación de pendientes en beta. Seguimos mejorándola.</small>
    {active && <p role="status" className="dictation-preview">Escuchando… {preview || 'Habla con calma. Puedes detenerlo cuando quieras.'}</p>}
    {message && <p role="status" className="interpretation-hint">{message}</p>}
  </div>;
}

