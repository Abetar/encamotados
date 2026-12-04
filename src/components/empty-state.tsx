import { Armchair, CheckCheck, Coffee, Search, Sprout, Sun } from 'lucide-react';
import type { TaskView } from './view-tabs';

export function EmptyState({ view, filtered, hasTasks, onCapture }: { view: TaskView; filtered: boolean; hasTasks: boolean; onCapture: () => void }) {
  const content = filtered ? { Icon: Search, title: 'Ese pendiente anda de incógnito.', description: 'Prueba con otra palabra o limpia los filtros.' }
    : view === 'today' ? { Icon: Coffee, title: 'Hoy la chamba te dio chance.', description: 'No hay pendientes para hoy. Ese cafecito se puede tomar con calma.' }
    : view === 'overdue' ? { Icon: Armchair, title: 'Nada pisándote los talones.', description: 'No hay vencimientos atrasados. Suelta los hombros un ratito.' }
    : view === 'resolved' ? { Icon: CheckCheck, title: 'Aquí aterrizan tus «ya quedó».', description: 'Cuando resuelvas algo, lo guardamos aquí. Sin medallas ni presión.' }
    : view === 'inbox' ? { Icon: Sun, title: 'Nada flotando sin fecha.', description: 'Si aparece una idea suelta, anótala. No necesita cita en el calendario.' }
    : hasTasks ? { Icon: Coffee, title: 'Ya te desencamotaste.', description: 'Por aquí no queda nada por resolver. Disfruta ese espacio mental.' }
    : { Icon: Sprout, title: 'Tu cabeza no es una bodega.', description: 'Deja aquí lo que traes dando vueltas. Un pendiente, una cosa menos en la cabeza.' };
  const { Icon } = content;
  return <div className="everyday-empty friendly-empty" key={`${view}-${filtered}`}>
    <div className="empty-character" aria-hidden="true"><span className="empty-orbit orbit-one" /><span className="empty-orbit orbit-two" /><span className="empty-icon-bubble"><Icon size={36} strokeWidth={1.65} /></span><span className="empty-spark">✦</span></div>
    <h3>{content.title}</h3><p>{content.description}</p>
    <button className="text-button purple" onClick={onCapture}>Anotar un pendiente</button>
  </div>;
}
