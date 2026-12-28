import { z } from 'zod';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { authorizeMutation,readBody } from '@/lib/http';
import { thoughtCreate } from '@/lib/thoughts';
import { captureThought,thoughtDTO } from '@/lib/thought-service';
import { thoughtFailure } from '@/lib/thought-http';
export async function GET(request:Request){try{
  const session=await getSession();if(!session?.user.id)return new Response(null,{status:401});
  const raw=new URL(request.url).searchParams.get('cursor');const cursor=raw ? z.string().uuid().safeParse(raw):null;
  if(cursor&&!cursor.success)return new Response(null,{status:400});
  if(cursor?.success&&!await db.thought.findFirst({where:{id:cursor.data,ownerId:session.user.id}}))return new Response(null,{status:400});
  const rows=await db.thought.findMany({where:{ownerId:session.user.id,status:{in:['ACTIVE','ARCHIVED']}},orderBy:[{createdAt:'desc'},{id:'desc'}],take:251,...(cursor?.success?{cursor:{id:cursor.data},skip:1}:{})});
  return Response.json({thoughts:rows.slice(0,250).map(thoughtDTO),nextCursor:rows.length>250?rows[249].id:null},{headers:{'Cache-Control':'private, no-store'}});
}catch(error){return thoughtFailure(error);}}
export async function POST(request:Request){try{
  const auth=await authorizeMutation(request);if(auth.error)return auth.error;
  const input=thoughtCreate.safeParse(await readBody(request));if(!input.success)return Response.json({error:'Escribe entre 1 y 5000 caracteres.'},{status:400});
  const row=await db.$transaction(tx=>captureThought(tx,auth.userId!,input.data),{timeout:20000});
  return Response.json(thoughtDTO(row),{status:201});
}catch(error){return thoughtFailure(error);}}
