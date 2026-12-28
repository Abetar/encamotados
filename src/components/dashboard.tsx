'use client';
import { reminderBlockExplanation, type RepeatSpec } from '@/lib/automation';
import { MindInvitation } from './mind-invitation';
import { SwipeTask } from './swipe-task';
import { RepeatControls } from './repeat-controls';
import { TaskScheduleDialog } from './task-schedule-dialog';
import { WelcomeSplash } from './welcome-splash';
import { animateTaskExit } from '@/lib/task-motion';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, LoaderCircle, Plus, Search, Settings2, SlidersHorizontal, Smartphone, Flag, X } from 'lucide-react';
import { Brand } from './brand';
import { PrioritySelect } from './priority-select';
import { Personalization } from './personalization';
import { Theme } from './theme';
import { copy } from '@/lib/copy';
import { categories } from '@/lib/categories';
import { selectTasks, todayIn, type TaskDTO } from '@/lib/tasks';
import { defaultWorkSchedule, type WorkSchedule } from '@/lib/interpretation/times';
import { interpretTask } from '@/lib/interpretation';
import { addDays } from '@/lib/interpretation/dates';
import { TaskDialog } from './task-dialog';
import { PillSelect } from './pill-select';
import { CaptureSuggestions } from './capture-suggestions';
import { capturePayload, type CaptureOverrides } from '@/lib/capture';
import { TaskActions, type QuickAction } from './task-actions';
import { ViewTabs, type TaskView } from './view-tabs';
import { EmptyState } from './empty-state';
import { runCapture } from '@/lib/capture-engine';
import type { ConversationResult, TaskCandidate } from '@/lib/interpretation/conversation';
import { CaptureReview } from './capture-review';
import { DictationButton } from './dictation-button';
import { CaptureSurface } from './capture-surface';
import { formatTaskTime, inferredTiming } from '@/lib/timing';

type Props = { tasks: TaskDTO[]; name: string; today: string; timezone: string; deliveryReady?: boolean; automaticReminders?: boolean; recurringLeadMinutes?: number; workSchedule?: WorkSchedule };

export function Dashboard({ tasks, name, today, timezone, deliveryReady = false, automaticReminders = false, recurringLeadMinutes = 0, workSchedule = defaultWorkSchedule }: Props) {
  const router = useRouter();
  const [captureRepeat, setCaptureRepeat] = useState<RepeatSpec | null>(null);
  const [scheduleEditor, setScheduleEditor] = useState<{ task: TaskDTO; mode: 'reminder' | 'repeat' | 'followup' } | null>(null);
  const deepLink = useRef(false);
  useEffect(() => { if (deepLink.current) return; const query = new URLSearchParams(window.location.search); const task = tasks.find(item => item.id === query.get('task')); if (task) { deepLink.current = true; if (query.get('followup')) setScheduleEditor({ task, mode: 'followup' }); else setEditing(task); } }, [tasks]);
  const [view, setView] = useState<TaskView>('all');
  const [arrivals, setArrivals] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [highOnly, setHighOnly] = useState(false);
  useEffect(() => { try { setHighOnly(localStorage.getItem('encamotados-high-only') === 'true'); } catch {} }, []);
  function toggleHigh() { const next = !highOnly; setHighOnly(next); try { localStorage.setItem('encamotados-high-only', String(next)); } catch {} }
  const [title, setTitle] = useState('');
  const [captureOverrides, setCaptureOverrides] = useState<CaptureOverrides>({});
  const [editorMode, setEditorMode] = useState<'details' | 'date' | 'delete'>('details');
  const [showFilters, setShowFilters] = useState(false);
  const [editing, setEditing] = useState<TaskDTO | 'new' | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [undo, setUndo] = useState<{ id: string; status: 'OPEN' | 'DONE' } | null>(null);
  useEffect(() => { if (!undo) return; const timer = setTimeout(() => setUndo(null), 12_000); return () => clearTimeout(timer); }, [undo]);
  const [review, setReview] = useState<{ result: ConversationResult; requestId: string } | null>(null);
  const [dictating, setDictating] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [captureSource, setCaptureSource] = useState<'text' | 'dictation'>('text');
  const captureRef = useRef<HTMLTextAreaElement>(null);
  const pending = busy || refreshing;
  const filtered = selectTasks(tasks, view, today, query).filter(task => (!category || task.category === category) && (!highOnly || task.priority === 'HIGH'));
  const availableCategories = [...new Set<string>([...categories, ...tasks.map(task => task.category)])];

  const interpretation = interpretTask(title, timezone, undefined, workSchedule);
  const capturePreview = useMemo(() => runCapture({ source: 'text', text: title, timezone, workSchedule }), [title, timezone, workSchedule]);
  const submitting = useRef(false);
  const quickRequest = useRef<{ fingerprint: string; requestId: string } | null>(null);

  function showReview(result: ConversationResult) {
    setError(''); setCaptureOpen(false);
    setReview({ result: prepareReview(result), requestId: crypto.randomUUID() });
  }

  function openEditor(task: TaskDTO | 'new', mode: 'details' | 'date' | 'delete' = 'details') {
    setError(''); setEditorMode(mode); setEditing(task);
  }
  function prepareReview(result: ConversationResult) {
    if (result.candidates.length !== 1) return result;
    const manualDate = Object.hasOwn(captureOverrides, 'dueOn') || Object.hasOwn(captureOverrides, 'plannedOn');
    return { ...result, candidates: result.candidates.map(task => ({ ...task,
      category: captureOverrides.category ?? task.category, priority: captureOverrides.priority ?? task.priority, ...(captureRepeat ? { repeat: captureRepeat } : {}),
      ...(manualDate ? { dueOn: captureOverrides.dueOn ?? null, plannedOn: captureOverrides.plannedOn ?? null } : {}),
    })) };
  }

  async function mutate(url: string, method: string, body?: unknown): Promise<boolean> {
    if (submitting.current) return false;
    submitting.current = true;
    setBusy(true);
    setError('');
    setNotice(''); setUndo(null);
    try {
      const response = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error ?? 'No pudimos guardar el cambio');
      }
      const completing = method === 'PATCH' && body && typeof body === 'object' && 'status' in body && body.status === 'DONE' && tasks.some(task => task.id === url.split('/').pop() && task.status === 'OPEN');
      if (method === 'DELETE' || completing) {
        setEditing(null); setScheduleEditor(null);
        await animateTaskExit(url.split('/').pop()!, completing ? 'complete' : 'delete').catch(() => {});
      }
      if (method === 'POST') {
        const created = await response.json();
        if (typeof created.id === 'string') setArrivals(ids => [...ids.filter(id => id !== created.id), created.id]);
        else if (Array.isArray(created.ids)) {
          const savedIds: string[] = created.ids.filter((id: unknown) => typeof id === 'string');
          setArrivals(ids => [...ids.filter(id => !savedIds.includes(id)), ...savedIds]);
        }
      } else if (method === 'PATCH' && body && typeof body === 'object' && 'status' in body && body.status === 'OPEN') {
        const id = url.split('/').pop()!;
        setArrivals(ids => [...ids.filter(value => value !== id), id]);
      }
      startRefresh(() => router.refresh());
      return true;
    } catch (reason) {
      setError(reason instanceof TypeError ? 'No pudimos conectar. Conservamos tu captura; puedes reintentar.' : reason instanceof Error ? reason.message : 'Revisa tu conexión e inténtalo de nuevo');
      return false;
    } finally { submitting.current = false; setBusy(false); }
  }

  async function changeStatus(task: TaskDTO, status: 'OPEN' | 'DONE') {
    if (await mutate(`/api/tasks/${task.id}`, 'PATCH', { status })) {
      setNotice(status === 'DONE' ? 'Una menos, vámonos.' : 'Pendiente reabierto.');
      if (!task.repeat) setUndo({ id: task.id, status: task.status });
    }
  }

  async function quickCapture(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || dictating) return;
    const result = runCapture({ source: captureSource, text: title, timezone, workSchedule });
    if (result.requiresReview || title.length > 200) { showReview(result); return; }
    const body = capturePayload(title, interpretation, captureOverrides);
    const task = { ...body, repeat: captureRepeat, timing: inferredTiming(title, timezone, interpretation, body) };
    const fingerprint = JSON.stringify(task);
    if (quickRequest.current?.fingerprint !== fingerprint) quickRequest.current = { fingerprint, requestId: crypto.randomUUID() };
    if (await mutate('/api/tasks/batch', 'POST', { requestId: quickRequest.current.requestId, tasks: [task] })) {
      quickRequest.current = null;
      setTitle('');
      setCaptureOpen(false);
      setCaptureSource('text'); setCaptureRepeat(null);
      setCaptureOverrides({});
      setNotice(task.timing?.reminderRequested ? 'Anotado. Revisa el estado del aviso en tu pendiente.' : 'Anotado. Una cosa menos en la cabeza.');
      captureRef.current?.focus();
    }
  }

  async function saveReview(candidates: TaskCandidate[]) {
    if (!review) return;
    const inputs = candidates.map(({ title, category, priority, dueOn, plannedOn, timing, description, repeat }) => ({ title, category, priority, dueOn, plannedOn, timing, description, ...(repeat ? { repeat } : {}) }));
    if (await mutate('/api/tasks/batch', 'POST', { requestId: review.requestId, tasks: inputs })) {
      setReview(null); setTitle(''); setCaptureSource('text'); setCaptureRepeat(null); setCaptureOverrides({}); setNotice('Listo. Ya no tienes que llevarlo todo en la cabeza.');
    }
  }

  async function quickAction(task: TaskDTO, action: QuickAction) {
    if (pending) return;
    if (action === 'reminder' || action === 'repeat' || action === 'followup') { setError(''); setCaptureOpen(false); setScheduleEditor({ task, mode: action }); return; }
    if (action === 'edit' || action === 'date' || action === 'delete') { openEditor(task, action === 'edit' ? 'details' : action); return; }
    if (action === 'duplicate') {
      // Send every editable field explicitly: duplication must not reinterpret an old title.
      const { title, description, category, priority, dueOn, plannedOn, estimateMinutes, timing } = task;
      if (await mutate('/api/tasks', 'POST', { title, description, category, priority, dueOn, plannedOn, estimateMinutes, timing: timing ?? null })) setNotice('Copia creada como un nuevo pendiente.');
      return;
    }
    const localToday = todayIn(timezone);
    const plannedOn = action === 'clear' ? null : action === 'today' ? localToday : addDays(localToday, 1);
    if (await mutate(`/api/tasks/${task.id}`, 'PATCH', { plannedOn })) setNotice('Fecha planeada actualizada. El vencimiento se conserva.');
  }

  return (
    <div className="everyday-app">
      <WelcomeSplash name={name}/>
      <header className="everyday-header">
        <Brand />
        <div className="everyday-header-actions">
          <Link href="/instalar" className="app-install-link" aria-label="Cómo instalar Encamotados en mi celular" title="Instalar en Android o iPhone"><Smartphone size={20}/><span>Instalar app</span></Link><Personalization /><Theme />
          <Link href="/app/preferencias" className="icon-button" aria-label="Preferencias de mi cuenta"><Settings2 size={21} /></Link>
        </div>
      </header>

      <main id="main" className="everyday-main">
        <h1 className="sr-only">Mis pendientes</h1>

        <CaptureSurface open={captureOpen} onOpenChange={setCaptureOpen} busy={pending} dictating={dictating} otherDialog={Boolean(review || editing || scheduleEditor)}>
        <form className="capture-bubble" onSubmit={quickCapture}>
          <div className="capture-line">
            <Plus size={22} aria-hidden="true" />
            <textarea ref={captureRef} rows={1} name="title" required maxLength={6000} value={title} readOnly={pending || dictating} onChange={event => { setTitle(event.target.value); if (!event.target.value) { setCaptureOverrides({}); setCaptureSource('text'); setCaptureRepeat(null); } }} onKeyDown={event => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); }
            }} aria-label="Nuevo pendiente" placeholder="¿Qué traes pendiente?" autoComplete="off" />
            <button className="capture-submit" disabled={pending || dictating || !title.trim()} aria-label="Anotar pendiente">{pending ? <LoaderCircle size={21} className="spin" /> : <Plus size={23} />}</button>
          </div>
          <DictationButton disabled={pending} baseText={title} onText={text => { setTitle(text); setCaptureSource('dictation'); }} onActiveChange={setDictating} onComplete={(text, shouldReview) => {
            setTitle(text); setCaptureSource('dictation');
            if (shouldReview) showReview(runCapture({ source: 'dictation', text, timezone, workSchedule }));
          }}/>
          {title.trim() && !dictating && (capturePreview.requiresReview
            ? <p className="interpretation-hint">{capturePreview.candidates.length > 1 ? `Detectamos ${capturePreview.candidates.length} pendientes. Revisarás la categoría y las fechas de cada uno antes de guardar.` : 'Revisaremos el texto antes de guardar para que no se pierdan detalles.'}</p>
            : title.length <= 200 && <CaptureSuggestions interpretation={interpretation} overrides={captureOverrides} onChange={setCaptureOverrides} />)}
          {title.trim() && !dictating && !capturePreview.requiresReview && <RepeatControls value={captureRepeat} onChange={setCaptureRepeat} today={today} expression={inferredTiming(title, timezone, interpretation)?.recurrenceText}/>}
          {error && captureOpen && <p role="alert" className="alert mobile-capture-error">{error}</p>}
        </form>
        </CaptureSurface>

        <div className={`everyday-feedback${undo ? ' has-undo' : ''}`} aria-live="polite" role="status">{notice && <span><Check size={16} />{notice}</span>}{undo && <button type="button" className="text-button purple" disabled={pending} onClick={async () => { const last = undo; if (await mutate(`/api/tasks/${last.id}`, 'PATCH', { status: last.status })) setNotice('Cambio deshecho.'); }}>Deshacer</button>}</div>
        {error && <p role="alert" className="alert">{error}</p>}

        {!deliveryReady && tasks.some(task => task.reminders?.some(row => row.state === 'PENDING')) && <p className="reminder-setup-note">Avisos guardados. Falta configurar el servicio de envío. En Preferencias puedes revisar tus dispositivos.</p>}
        <MindInvitation/>
        <ViewTabs value={view} onChange={setView} todayCount={selectTasks(tasks, 'today', today).length} />

        <section aria-label={copy.nav[view]} aria-busy={pending}>
          <div className="everyday-list-heading">
            <h2>{view === 'all' ? 'Por resolver' : copy.nav[view]} <span>{filtered.length}</span></h2>
            <div className="list-filter-actions"><button type="button" className={`high-priority-pill ${highOnly ? 'selected' : ''}`} aria-pressed={highOnly} onClick={toggleHigh}><Flag size={15}/>Prioridad alta</button>
            <button className={showFilters || category || query ? 'icon-button filter-active' : 'icon-button'} aria-label="Buscar y filtrar pendientes" aria-expanded={showFilters} aria-controls="task-filters" onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={20} /></button></div>
          </div>
          {showFilters && <div id="task-filters" className="everyday-filters">
            <label className="everyday-search"><Search size={18} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar algo…" aria-label="Buscar pendiente" /></label>
            <label className="sr-only" htmlFor="filter-category">Filtrar categoría</label>
            <PillSelect id="filter-category" label="Filtrar categoría" value={category} onChange={setCategory} options={[{ value: '', label: 'Todas las categorías' }, ...availableCategories.map(value => ({ value, label: value }))]} />
            {(query || category) && <button className="text-button" onClick={() => { setQuery(''); setCategory(''); }}><X size={16} />Limpiar filtros</button>}
          </div>}
          {!showFilters && (category || query) && <button className="active-filter-summary" onClick={() => setShowFilters(true)}>Filtros activos: {[category, query].filter(Boolean).join(' · ')} · Editar</button>}

          <div key={view} className="task-view-content">{filtered.length === 0 ? <EmptyState view={view} filtered={Boolean(query || category || highOnly)} hasTasks={tasks.length > 0} onCapture={() => { setCaptureOpen(true); captureRef.current?.focus(); }} /> : <ul className="pending-bubbles">
            {filtered.map((task, index) => <SwipeTask key={task.id} id={task.id} status={task.status} disabled={pending} onChange={status => void changeStatus(task, status)} style={{ animationDelay: `${Math.min(index, 7) * 35}ms` }} className={`pending-bubble ${task.priority === 'HIGH' ? 'is-high-priority' : ''} ${task.status === 'DONE' ? 'is-done' : ''} ${arrivals.includes(task.id) ? 'bubble-fresh' : ''}`}>
              <button disabled={pending} className="bubble-check" aria-label={task.status === 'DONE' ? `Reabrir ${task.title}` : `Completar ${task.title}`} onClick={async () => {
                await changeStatus(task, task.status === 'DONE' ? 'OPEN' : 'DONE');
              }}><span>{task.status === 'DONE' && <Check size={16} />}</span></button>
              <button className="bubble-content" aria-label={`Editar ${task.title}`} onClick={() => openEditor(task)}>
                <strong>{task.title}</strong>
                <span className="bubble-meta"><span className="bubble-category">{task.category}</span>{task.dueOn && <span className={task.dueOn < today && task.status === 'OPEN' ? 'overdue-text' : ''}>Límite: {formatDate(task.dueOn)}</span>}{task.plannedOn && <span>Planeado: {formatDate(task.plannedOn)}</span>}{task.estimateMinutes && <span>{task.estimateMinutes} min</span>}{task.priority === 'HIGH' && <span className="bubble-important"><Flag size={13}/>Prioridad alta</span>}</span>
                {(task.timing?.dueTime || task.timing?.plannedTime) && <span className="bubble-meta">{task.timing?.dueTime && `Límite ${task.timing.dueRelation === 'BEFORE' ? 'antes de ' : ''}${formatTaskTime(task.timing, 'dueTime')}`}{task.timing?.plannedTime && ` Planeado ${formatTaskTime(task.timing, 'plannedTime')}`}</span>}
                {task.followUpOn && <span className="bubble-meta">Seguimiento: {formatDate(task.followUpOn)}</span>}{task.repeat && <span className="bubble-meta">Se repite</span>}{task.reminders?.filter(row => row.state !== 'CANCELLED' || row.reason === 'PASSED').map(row => <span key={row.kind} className="bubble-meta schedule-summary">{row.state === 'PENDING' && row.dueAt ? `Aviso: ${new Intl.DateTimeFormat('es-MX', { dateStyle: 'short', timeStyle: 'short', timeZone: timezone }).format(new Date(row.dueAt))}` : row.state === 'SENT' ? 'Enviado al servicio push' : row.state === 'FAILED' ? 'Aviso fallido: puedes reprogramarlo' : row.state === 'PROCESSING' ? 'Preparando aviso' : reminderBlockExplanation(row.reason)}</span>)}
              </button>
              <PrioritySelect value={task.priority} disabled={pending} onChange={priority => { void mutate(`/api/tasks/${task.id}`, 'PATCH', { priority }); }}/><TaskActions task={task} busy={pending} onAction={action => void quickAction(task, action)} />
            </SwipeTask>)}
          </ul>}</div>
        </section>
        <p className="everyday-bottom-note">Poquito a poquito también se avanza.</p>
        <button className="add-detail-button" onClick={() => openEditor('new')}><Plus size={18} />Agregar con más detalles</button>
        <span className="sr-only">Fechas en la zona horaria {timezone}</span>
      </main>

      {editing && <TaskDialog recurringLeadMinutes={recurringLeadMinutes} key={editing === 'new' ? 'new' : editing.id} task={editing} timezone={timezone} busy={pending} error={error} mode={editorMode}
        onClose={() => { if (!pending) { setEditing(null); setError(''); } }}
        onSave={async body => {
          if (await mutate(editing === 'new' ? '/api/tasks' : `/api/tasks/${editing.id}`, editing === 'new' ? 'POST' : 'PATCH', body)) {
            setEditing(null); setNotice('Pendiente guardado.');
          }
        }}
        onDelete={async () => {
          if (editing !== 'new' && await mutate(`/api/tasks/${editing.id}`, 'DELETE')) { setEditing(null); setNotice('Pendiente eliminado.'); }
        }} />}
      {scheduleEditor && <TaskScheduleDialog task={scheduleEditor.task} mode={scheduleEditor.mode} today={today} timezone={timezone} busy={pending} error={error} onClose={() => { if (!pending) { setScheduleEditor(null); setError(''); } }} onSave={async body => { if (await mutate(`/api/tasks/${scheduleEditor.task.id}`, 'PATCH', body)) { setScheduleEditor(null); setNotice('Programación actualizada.'); } }}/>}
      {review && <CaptureReview recurringLeadMinutes={recurringLeadMinutes} automaticReminders={automaticReminders} deliveryReady={deliveryReady} key={review.requestId} result={review.result} timezone={timezone} busy={pending} error={error} onClose={() => { if (!pending) { setReview(null); setCaptureOpen(true); } }} onSave={saveReview}/>}
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
}
