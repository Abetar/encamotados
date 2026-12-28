import {redirect} from 'next/navigation';
import {getSession} from '@/lib/auth';
import {db} from '@/lib/db';
import {Preferences} from '@/components/preferences';
import {SettingsShell} from '@/components/settings-shell';
import './settings.css';
export const dynamic='force-dynamic';
export const metadata={title:'Configuración',robots:{index:false,follow:false}};
export default async function Settings(){
 const session=await getSession();if(!session?.user.id)redirect('/acceso');
 const user=await db.user.findUniqueOrThrow({where:{id:session.user.id},select:{timezone:true,email:true}});
 return <SettingsShell email={user.email}><Preferences timezone={user.timezone} ownerId={session.user.id}/></SettingsShell>;
}