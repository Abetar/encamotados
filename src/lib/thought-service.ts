import 'server-only';
import type { Prisma, Thought } from '@/generated/prisma';
import { recommendCategory } from './categories';
import { accountForSchedule, createManagedTask } from './task-service';
import { taskInput } from './tasks';
import { thoughtTaskFields, type ThoughtDTO } from './thoughts';
type Tx=Prisma.TransactionClient;
export class ThoughtError extends Error { constructor(public status:number,message:string){super(message);} }
export function thoughtDTO(row:Thought):ThoughtDTO { return {id:row.id,text:row.text,category:row.category,importance:row.importance,status:row.status,taskId:row.taskId,createdAt:row.createdAt.toISOString(),updatedAt:row.updatedAt.toISOString()}; }
export async function captureThought(tx:Tx,ownerId:string,input:{id:string;text:string}) {
  // Serializes same-owner retries and the capacity check; no task/parser/scheduler call.
  const users=await tx.$queryRaw<Array<{id:string}>>`SELECT "id" FROM "User" WHERE "id"=${ownerId} FOR UPDATE`;
  if(!users.length) throw new ThoughtError(401,'Vuelve a iniciar sesión.');
  const old=await tx.thought.findUnique({where:{id:input.id}});
  if(old){if(old.ownerId!==ownerId) throw new ThoughtError(409,'No pudimos usar ese identificador. Intenta una captura nueva.');return old;}
  if(await tx.thought.count({where:{ownerId}})>=5000) throw new ThoughtError(409,'Este espacio alcanzó su capacidad. Exporta tus datos antes de eliminar pensamientos que ya no necesites.');
  return tx.thought.create({data:{id:input.id,ownerId,text:input.text,category:recommendCategory(input.text)}});
}
export async function lockThought(tx:Tx,ownerId:string,id:string){
  const rows=await tx.$queryRaw<Array<{id:string}>>`SELECT "id" FROM "Thought" WHERE "id"=${id} AND "ownerId"=${ownerId} FOR UPDATE`;
  if(!rows.length)throw new ThoughtError(404,'Este pensamiento ya no está disponible.');
  return tx.thought.findFirstOrThrow({where:{id,ownerId}});
}
export async function convertThought(tx:Tx,ownerId:string,id:string){
  const thought=await lockThought(tx,ownerId,id);
  if(thought.status==='CONVERTED'){
    if(!thought.taskId)throw new ThoughtError(409,'Ya se convirtió y ese pendiente fue eliminado.');
    return {thought,taskId:thought.taskId,replayed:true};
  }
  const fields=thoughtTaskFields(thought);
  const input={...taskInput.parse(fields),description:fields.description};
  const task=await createManagedTask(tx,ownerId,input,await accountForSchedule(tx,ownerId));
  const converted=await tx.thought.update({where:{id},data:{status:'CONVERTED',taskId:task.id}});
  return {thought:converted,taskId:task.id,replayed:false};
}
