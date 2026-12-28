import type {ReactNode} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowUpRight,Bell,Clock3,LogOut,Settings2,UserRound,ShieldCheck} from 'lucide-react';
import {Brand} from './brand';
import {Theme} from './theme';
import {LogoutButton} from './auth-buttons';
export function SettingsShell({email,children}:{email:string|null;children:ReactNode}){
 return <div className="preferences-page"><header className="everyday-header"><Brand/><Theme/></header><main id="main" className="settings"><Link href="/app" className="settings-back"><ArrowLeft size={17}/>Mis pendientes</Link>
 <div className="settings-intro"><div className="settings-hero-icon" aria-hidden="true"><Settings2 size={31}/><span><ShieldCheck size={15}/></span></div><p className="settings-eyebrow">CONFIGURACIÓN</p><h1>Todo a tu ritmo<span>.</span></h1><p className="settings-description">Tu horario, tus avisos y tu cuenta. Lo esencial, en un solo lugar.</p><div className="settings-account-chip"><UserRound size={14} aria-hidden="true"/><span>{email}</span></div></div>
 <nav className="settings-shortcuts" aria-label="Secciones de configuración"><a href="#horario"><Clock3 size={16}/>Mi horario<ArrowUpRight size={13}/></a><a href="#avisos"><Bell size={16}/>Mis avisos<ArrowUpRight size={13}/></a><a href="#cuenta"><UserRound size={16}/>Mi cuenta<ArrowUpRight size={13}/></a></nav>
 {children}<section className="settings-session"><span><LogOut size={16} aria-hidden="true"/>¿Terminaste por hoy?</span><LogoutButton/></section></main></div>;
}