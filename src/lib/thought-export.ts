import 'server-only';
import { db } from './db';
import type {ThoughtUpdate} from '@/generated/prisma';
/** Keep large brain dumps out of one monolithic JSON response buffer. */
export function exportWithThoughts(ownerId:string,profile:object){
  async function* chunks(){
    const json=JSON.stringify(profile);
    yield json.slice(0,-1)+(json==='{}'?'':',')+'"thoughts":[';
    let after:string|undefined,first=true;
    for(;;){const rows=await db.thought.findMany({where:{ownerId,...(after?{id:{gt:after}}:{})},orderBy:{id:'asc'},take:200});
      for(const row of rows){yield (first?'':',')+JSON.stringify(row);first=false;}
      if(rows.length<200)break;after=rows[rows.length-1].id;
    }
    yield '],"thoughtUpdates":[';
    after=undefined;first=true;
    for(;;){const rows:ThoughtUpdate[]=await db.thoughtUpdate.findMany({where:{thought:{ownerId},...(after?{id:{gt:after}}:{})},orderBy:{id:'asc'},take:200});
      for(const row of rows){yield (first?'':',')+JSON.stringify(row);first=false;}
      if(rows.length<200)break;after=rows[rows.length-1].id;
    }
    yield ']}';
  }
  const iterator=chunks(),encoder=new TextEncoder();
  return new Response(new ReadableStream<Uint8Array>({async pull(controller){try{const next=await iterator.next();if(next.done)controller.close();else controller.enqueue(encoder.encode(next.value));}catch{controller.error(new Error('EXPORT_UNAVAILABLE'));}},async cancel(){await iterator.return(undefined);}}),{headers:{'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="encamotados-datos.json"','Cache-Control':'private, no-store'}});
}
