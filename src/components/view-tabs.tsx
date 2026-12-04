'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { copy } from '@/lib/copy';

export const taskViews = ['all', 'today', 'overdue', 'inbox', 'resolved'] as const;
export type TaskView = typeof taskViews[number];

export function ViewTabs({ value, onChange, todayCount }: { value: TaskView; onChange: (value: TaskView) => void; todayCount: number }) {
  const track = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: 0, width: 0, height: 44 });
  useLayoutEffect(() => {
    const measure = () => {
      const button = track.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (button) setPosition({ left: button.offsetLeft, width: button.offsetWidth, height: button.offsetHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (track.current) observer.observe(track.current);
    return () => observer.disconnect();
  }, [value, todayCount]);

  return <nav className="view-chips animated-tabs" aria-label="Ver pendientes"><div ref={track} className="view-chip-track">
    <span className="sliding-view-pill" aria-hidden="true" style={{ width: position.width, height: position.height, transform: `translateX(${position.left}px)`, opacity: position.width ? 1 : 0 }} />
    {taskViews.map(key => <button key={key} className={value === key ? 'view-chip selected' : 'view-chip'} aria-pressed={value === key} onClick={() => onChange(key)}>
      {key === 'resolved' && <CheckCheck size={17} />}{key === 'all' ? 'Todos' : copy.nav[key]}
      {key === 'today' && todayCount > 0 && <span>{todayCount}</span>}
    </button>)}
  </div></nav>;
}
