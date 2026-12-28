import { z } from 'zod';
import { db } from '@/lib/db';
import { authorizeMutation } from '@/lib/http';
import { convertThought,thoughtDTO } from '@/lib/thought-service';
import { thoughtFailure } from '@/lib/thought-http';
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){try{
  const auth=await authorizeMutation(request);if(auth.error)return auth.error;
  const {id}=await params;if(!z.string().uuid().safeParse(id).success)return new Response(null,{status:404});
  const result=await db.$transaction(tx=>convertThought(tx,auth.userId!,id),{timeout:20000});
  return Response.json({...result,thought:thoughtDTO(result.thought)});
}catch(error){return thoughtFailure(error);}}
