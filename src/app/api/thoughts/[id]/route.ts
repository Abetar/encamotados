import { z } from 'zod';
import { db } from '@/lib/db';
import { authorizeMutation,readBody } from '@/lib/http';
import { thoughtPatch } from '@/lib/thoughts';
import { lockThought,ThoughtError,thoughtDTO } from '@/lib/thought-service';
import { thoughtFailure } from '@/lib/thought-http';
type Context={params:Promise<{id:string}>};
export async function PATCH(request:Request,context:Context){try{
  const auth=await authorizeMutation(request);if(auth.error)return auth.error;
  const {id}=await context.params;if(!z.string().uuid().safeParse(id).success)return new Response(null,{status:404});
  const input=thoughtPatch.safeParse(await readBody(request));if(!input.success)return Response.json({error:'Revisa los datos del pensamiento.'},{status:400});
  const row=await db.$transaction(async tx=>{const old=await lockThought(tx,auth.userId!,id);
    if(old.status==='CONVERTED')throw new ThoughtError(409,'Este pensamiento ya se convirtió en pendiente.');
    const {updatedAt,...data}=input.data;if(old.updatedAt.toISOString()!==updatedAt)throw new ThoughtError(409,'Cambió en otro dispositivo. Vuelve a abrirlo antes de guardar; conserva tu texto.');
    return tx.thought.update({where:{id},data});});
  return Response.json(thoughtDTO(row));
}catch(error){return thoughtFailure(error);}}
export async function DELETE(request:Request,context:Context){try{
  const auth=await authorizeMutation(request);if(auth.error)return auth.error;
  const {id}=await context.params;if(!z.string().uuid().safeParse(id).success)return new Response(null,{status:404});
  const row=await db.$transaction(async tx=>{const old=await lockThought(tx,auth.userId!,id);if(old.status==='CONVERTED')throw new ThoughtError(409,'El pensamiento ya se convirtió.');return tx.thought.delete({where:{id}});});
  return Response.json({id:row.id});
}catch(error){return thoughtFailure(error);}}
