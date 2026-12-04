import Link from 'next/link';
import { Sprout } from 'lucide-react';
export function Brand() { return <Link href="/" className="brand" aria-label="Encamotados, inicio"><span className="brand-icon"><Sprout size={23}/></span>encamotados<span className="brand-dot">.</span></Link>; }
