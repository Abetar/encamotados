'use client';
import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
export function Theme() {
  const [dark, setDark] = useState(false);
  useEffect(() => { const enabled = localStorage.getItem('theme') === 'dark'; setDark(enabled); document.documentElement.dataset.theme = enabled ? 'dark' : 'light'; }, []);
  return <button className="icon-button" aria-label={dark ? 'Usar modo claro' : 'Usar modo oscuro'} onClick={() => { const next = !dark; setDark(next); document.documentElement.dataset.theme = next ? 'dark' : 'light'; localStorage.setItem('theme', next ? 'dark' : 'light'); }}>{dark ? <Sun size={20}/> : <Moon size={20}/>}</button>;
}
