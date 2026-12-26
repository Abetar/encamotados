'use client';
import { ChevronsDown, ChevronsUp, Minus } from 'lucide-react';
import { PillSelect } from './pill-select';
export type Priority = 'LOW' | 'NORMAL' | 'HIGH';
export function PrioritySelect({ value, onChange, disabled = false }: { value: Priority; onChange: (value: Priority) => void; disabled?: boolean }) {
  return <span className={`priority-select priority-level-${value.toLowerCase()}`}><PillSelect iconOnly disabled={disabled} label="Prioridad" value={value} onChange={next => onChange(next as Priority)} options={[
    { value:'LOW',label:'Baja',icon:<ChevronsDown size={19} aria-hidden="true"/> },
    { value:'NORMAL',label:'Media',icon:<Minus size={19} aria-hidden="true"/> },
    { value:'HIGH',label:'Alta',icon:<ChevronsUp size={19} aria-hidden="true"/> },
  ]}/></span>;
}
