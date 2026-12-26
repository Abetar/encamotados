'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

type Option = { value: string; label: string; icon?: ReactNode };
type Props = {
  label: string; value: string; options: readonly Option[];
  onChange: (value: string) => void; name?: string; id?: string; iconOnly?: boolean; disabled?: boolean;
};

export function PillSelect({ label, value, options, onChange, name, id, iconOnly = false, disabled = false }: Props) {
  const generatedId = useId();
  const listId = `${generatedId}-options`;
  const root = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLSpanElement>(null);
  const search = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = Math.max(0, options.findIndex(option => option.value === value));

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  function choose(index: number) {
    if (!options[index]) return;
    onChange(options[index].value);
    setOpen(false);
    trigger.current?.focus();
  }

  return <span ref={root} className={`pill-select ${iconOnly ? 'pill-select-icons' : ''}`} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
  }}>
    {name && <input type="hidden" name={name} value={value} />}
    <button ref={trigger} id={id} type="button" className="pill-select-trigger" role="combobox" aria-label={iconOnly ? `${label}: ${options[selected]?.label}` : label} disabled={disabled} title={iconOnly ? `${label}: ${options[selected]?.label}` : undefined}
      aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
      aria-activedescendant={open ? `${listId}-${active}` : undefined}
      onClick={() => { setActive(selected); setOpen(!open); }}
      onKeyDown={event => {
        if (event.key === 'Tab') { setOpen(false); return; }
        if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); return; }
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault();
          if (!open) { setOpen(true); setActive(event.key === 'End' ? options.length - 1 : event.key === 'Home' ? 0 : selected); }
          else setActive(index => event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (open) choose(active); else { setActive(selected); setOpen(true); }
        } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const now = Date.now();
          search.current = { text: (now - search.current.at < 700 ? search.current.text : '') + event.key.toLocaleLowerCase('es'), at: now };
          const index = options.findIndex(option => option.label.toLocaleLowerCase('es').startsWith(search.current.text));
          if (index >= 0) { event.preventDefault(); setOpen(true); setActive(index); }
        }
      }}>
      <span>{iconOnly ? options[selected]?.icon : options[selected]?.label ?? value}</span><ChevronDown size={16} aria-hidden="true" />
    </button>
    {open && <span ref={list} id={listId} role="listbox" aria-label={label} className="pill-select-menu">
      {options.map((option, index) => <span key={option.value} id={`${listId}-${index}`} role="option"
        aria-selected={option.value === value} aria-label={iconOnly ? option.label : undefined} title={iconOnly ? option.label : undefined} className={`pill-select-option ${active === index ? 'is-active' : ''}`}
        onPointerMove={() => setActive(index)} onMouseDown={event => event.preventDefault()} onClick={event => { event.preventDefault(); choose(index); }}>
        <span>{iconOnly ? <>{option.icon}<span className="sr-only">{option.label}</span></> : option.label}</span>{option.value === value && <Check size={16} aria-hidden="true" />}
      </span>)}
    </span>}
  </span>;
}
