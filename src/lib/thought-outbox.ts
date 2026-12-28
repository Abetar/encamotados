import { thoughtCreate, type ThoughtDTO } from './thoughts';
export type ThoughtDraft={id:string;text:string;createdAt:string;error?:string;memoryOnly?:boolean};
export const thoughtDraftPrefix=(owner:string)=>`encamotados:thought:${owner}:`;
export function clearThoughtDrafts(owner:string,storage:Storage=localStorage){const prefix=thoughtDraftPrefix(owner);for(const key of Object.keys(storage))if(key.startsWith(prefix))storage.removeItem(key);}
type Options={owner:string;storage:Storage|null;send:(draft:ThoughtDraft,signal:AbortSignal)=>Promise<Response>;saved:(thought:ThoughtDTO)=>void;changed:(items:ThoughtDraft[],message:string)=>void};
/** One in-flight write; one durable key per thought avoids cross-tab array races. */
export class ThoughtOutbox {
  private items:ThoughtDraft[]=[];private running=false;private stopped=false;private paused=false;private timer:ReturnType<typeof setTimeout>|undefined;private controller:AbortController|undefined;private message='';
  constructor(private options:Options){
    try{if(options.storage)for(let i=0;i<options.storage.length;i++){
      const key=options.storage.key(i);if(!key?.startsWith(thoughtDraftPrefix(options.owner)))continue;
      try{const raw=JSON.parse(options.storage.getItem(key)??'null');if(thoughtCreate.safeParse({id:raw?.id,text:raw?.text}).success&&key===thoughtDraftPrefix(options.owner)+raw.id)this.items.push({id:raw.id,text:raw.text,createdAt:typeof raw.createdAt==='string'&&!Number.isNaN(Date.parse(raw.createdAt))?raw.createdAt:new Date().toISOString()});}
      catch{this.message='No pudimos recuperar un borrador. Los demás siguen disponibles.';}
    }}catch{this.message='No pudimos recuperar todos los borradores de este navegador.';}
  }
  snapshot(){return this.items.map(item=>({...item}));}
  private emit(){if(!this.stopped)this.options.changed(this.snapshot(),this.items.some(row=>row.memoryOnly)?'Este navegador no guarda borradores. No cierres la página hasta que se guarden.':this.message);}
  enqueue(draft:ThoughtDraft){
    if(this.stopped||this.items.length>=200){this.message='Hay capturas esperando conexión. Reintenta guardarlas antes de seguir.';this.emit();return false;}
    if(this.items.some(item=>item.id===draft.id))return true;
    try{if(!this.options.storage)throw new Error();this.options.storage.setItem(thoughtDraftPrefix(this.options.owner)+draft.id,JSON.stringify(draft));}
    catch{draft.memoryOnly=true;this.message='Este navegador no guarda borradores locales. No cierres la página hasta que se guarden.';}
    this.items.push(draft);this.emit();void this.flush();return true;
  }
  pause(value:boolean){this.paused=value;clearTimeout(this.timer);if(!value)void this.flush();}
  retry(){this.items=this.items.map(({error:_,...item})=>item);this.message='';clearTimeout(this.timer);this.emit();void this.flush();}
  async flush(){
    if(this.running||this.stopped||this.paused)return;this.running=true;
    try{while(!this.stopped&&!this.paused){
      const item=this.items.find(row=>!row.error);if(!item)break;this.controller=new AbortController();
      try{
        const response=await this.options.send(item,this.controller.signal);if(this.stopped)break;
        if(!response.ok){
          let message='No pudimos guardar todavía. Puedes reintentar.';try{message=(await response.json()).error??message;}catch{}
          if(response.status===401||response.status===403){this.message='Tu sesión necesita renovarse. Tus borradores siguen en este navegador.';this.paused=true;this.emit();break;}
          if(response.status>=500||response.status===429)throw {quota:response.status===429,retry:response.status===429?Math.min(300,Math.max(1,Number(response.headers.get('Retry-After'))||60)):8};
          item.error=message;this.message=message;this.emit();continue;
        }
        const thought=await response.json() as ThoughtDTO;if(this.stopped)break;
        if(thought.id!==item.id)throw new Error('INVALID_RESPONSE');
        try{this.options.storage?.removeItem(thoughtDraftPrefix(this.options.owner)+item.id);}catch{}
        this.items=this.items.filter(row=>row.id!==item.id);this.options.saved(thought);if(!this.items.some(row=>row.error))this.message='';this.emit();
      }catch(error){
        if(this.stopped)break;this.message=typeof error==='object'&&error&&'quota' in error&&error.quota?'Tus pensamientos esperan su turno para guardarse. Puedes seguir escribiendo.':'Esperando conexión. Tu pensamiento sigue aquí.';this.emit();
        const seconds=typeof error==='object'&&error&&'retry' in error?Number(error.retry):8;
        if(!this.paused)this.timer=setTimeout(()=>void this.flush(),seconds*1000);break;
      }
    }}finally{this.running=false;this.controller=undefined;}
  }
  dispose(){this.stopped=true;clearTimeout(this.timer);this.controller?.abort();}
}
