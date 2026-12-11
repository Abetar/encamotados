'use client';
import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
export function Theme() {
  const [dark, setDark] = useState(false);
  useEffect(() => { let enabled = false; try { enabled = localStorage.getItem('theme') === 'dark'; } catch {} setDark(enabled); document.documentElement.dataset.theme = enabled ? 'dark' : 'light'; }, []);
  return <button className="icon-button" aria-label={dark ? 'Usar modo claro' : 'Usar modo oscuro'} onClick={() => { const next = !dark; setDark(next); document.documentElement.dataset.theme = next ? 'dark' : 'light'; try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch {} }}>{dark ? <Sun size={20}/> : <Moon size={20}/>}</button>;
}
