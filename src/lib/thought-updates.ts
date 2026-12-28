import {z} from 'zod';
export const thoughtUpdateInput=z.object({id:z.string().uuid(),text:z.string().trim().min(1).max(2000)}).strict();
export type ThoughtUpdateDTO={id:string;text:string;createdAt:string};
export type ThoughtUpdatePage={updates:ThoughtUpdateDTO[];nextCursor:string|null};