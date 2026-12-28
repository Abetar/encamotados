import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { MindIcon } from './mind-icon';
export function MindInvitation(){return <Link href="/app/mi-mente" className="mind-invitation"><MindIcon/><span><strong>Mi mente</strong><small>¿Demasiadas cosas en la cabeza?</small></span><ArrowUpRight size={18}/></Link>;}
