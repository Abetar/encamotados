import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { thoughtDTO } from '@/lib/thought-service';
import { MindWorkspace } from '@/components/mind-workspace';
import './mind.css';
export const dynamic='force-dynamic';
export const metadata={title:'Mi mente',robots:{index:false,follow:false}};
export default async function MindPage(){
 const session=await getSession();if(!session?.user.id)redirect('/acceso');
 const rows=await db.thought.findMany({where:{ownerId:session.user.id,status:{in:['ACTIVE','ARCHIVED']}},orderBy:[{createdAt:'desc'},{id:'desc'}],take:251});
 return <MindWorkspace ownerId={session.user.id} initial={rows.slice(0,250).map(thoughtDTO)} hasMore={rows.length>250}/>;
}
