import {z} from 'zod';
import {db} from '@/lib/db';
import {getSession} from '@/lib/auth';
import {authorizeMutation,readBody} from '@/lib/http';
import {thoughtFailure} from '@/lib/thought-http';
import {thoughtUpdateInput} from '@/lib/thought-updates';
import {appendThoughtUpdate,thoughtUpdateDTO} from '@/lib/thought-update-service';
type Context={params:Promise<{id:string}>};
export async function GET(request:Request,{params}:Context){try{
 const session=await getSession();if(!session?.user.id)return new Response(null,{status:401});
 const {id}=await params;if(!z.string().uuid().safeParse(id).success)return new Response(null,{status:404});
 const ownerId=session.user.id;if(!await db.thought.findFirst({where:{id,ownerId},select:{id:true}}))return new Response(null,{status:404});
 const raw=new URL(request.url).searchParams.get('cursor');if(raw&&!z.string().uuid().safeParse(raw).success)return new Response(null,{status:400});
 const where={thoughtId:id,thought:{ownerId}};
 if(raw&&!await db.thoughtUpdate.findFirst({where:{...where,id:raw},select:{id:true}}))return new Response(null,{status:400});
 const rows=await db.thoughtUpdate.findMany({where,orderBy:[{createdAt:'desc'},{id:'desc'}],take:31,...(raw?{cursor:{id:raw},skip:1}:{})});
 return Response.json({updates:rows.slice(0,30).map(thoughtUpdateDTO),nextCursor:rows.length>30?rows[29].id:null},{headers:{'Cache-Control':'private, no-store'}});
 }catch(error){return thoughtFailure(error);}}
export async function POST(request:Request,{params}:Context){try{
 const auth=await authorizeMutation(request);if(auth.error)return auth.error;
 const {id}=await params;if(!z.string().uuid().safeParse(id).success)return new Response(null,{status:404});
 const input=thoughtUpdateInput.safeParse(await readBody(request));if(!input.success)return Response.json({error:'Escribe una actualización de hasta 2000 caracteres.'},{status:400});
 const row=await db.$transaction(tx=>appendThoughtUpdate(tx,auth.userId!,id,input.data),{timeout:20000});
 return Response.json(thoughtUpdateDTO(row),{status:201});
 }catch(error){return thoughtFailure(error);}}