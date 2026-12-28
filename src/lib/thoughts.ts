import { z } from 'zod';
export const thoughtText = z.string().max(5000).refine(text => text.trim().length > 0, 'Escribe un pensamiento');
export const thoughtImportance = z.enum(['IMPORTANT','CALM']).nullable();
export const thoughtCreate = z.object({ id:z.string().uuid(), text:thoughtText }).strict();
export const thoughtPatch = z.object({ updatedAt:z.string().datetime(), text:thoughtText.optional(), category:z.string().trim().min(1).max(60).optional(), importance:thoughtImportance.optional(), status:z.enum(['ACTIVE','ARCHIVED']).optional() }).strict().refine(value=>Object.keys(value).length>1);
export type ThoughtDTO = { id:string; text:string; category:string; importance:'IMPORTANT'|'CALM'|null; status:'ACTIVE'|'ARCHIVED'|'CONVERTED'; createdAt:string; updatedAt:string; taskId:string|null };
export type ThoughtFilter = 'ALL'|'IMPORTANT'|'CALM';
export function filterThoughts(thoughts:ThoughtDTO[], filter:ThoughtFilter, category:string, archived:boolean) {
  return thoughts.filter(item=>item.status === (archived ? 'ARCHIVED':'ACTIVE') && (!category || item.category===category) && (filter==='ALL'||item.importance===filter));
}
export function thoughtTaskFields(thought:Pick<ThoughtDTO,'text'|'category'|'importance'>) {
  const normalized=thought.text.trim().replace(/\s+/g,' ');
  const title=normalized.slice(0,200).replace(/[\uD800-\uDBFF]$/,'');
  return {title,description:title===thought.text ? '':thought.text,category:thought.category,priority:thought.importance==='IMPORTANT'?'HIGH' as const:thought.importance==='CALM'?'LOW' as const:'NORMAL' as const,dueOn:null,plannedOn:null,timing:null,estimateMinutes:null};
}
