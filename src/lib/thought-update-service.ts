import 'server-only';
import type {Prisma,ThoughtUpdate} from '@/generated/prisma';
import {lockThought,ThoughtError} from './thought-service';
export function thoughtUpdateDTO(row:ThoughtUpdate){return {id:row.id,text:row.text,createdAt:row.createdAt.toISOString()};}
export async function appendThoughtUpdate(tx:Prisma.TransactionClient,ownerId:string,thoughtId:string,input:{id:string;text:string}){
 const thought=await lockThought(tx,ownerId,thoughtId);
 const old=await tx.thoughtUpdate.findUnique({where:{id:input.id}});
 if(old){if(old.thoughtId!==thoughtId||old.text!==input.text)throw new ThoughtError(409,'No pudimos usar ese identificador. Conserva tu texto e intenta una actualización nueva.');return old;}
 if(thought.status==='CONVERTED')throw new ThoughtError(409,'Este pensamiento ya se convirtió en pendiente.');
 return tx.thoughtUpdate.create({data:{id:input.id,thoughtId,text:input.text}});
}