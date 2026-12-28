import { categories } from './categories';
import type { ThoughtDTO } from './thoughts';
export const MIND_PAGE_SIZE=60;
export function mindHash(id:string){let h=2166136261;for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);return h>>>0;}
export function layoutThoughts(thoughts:ThoughtDTO[],anchor?:{id:string;x:number;y:number}){
 const ordered=[...thoughts].sort((a,b)=>a.category.localeCompare(b.category)||b.createdAt.localeCompare(a.createdAt)||a.id.localeCompare(b.id));
 const columns=Math.max(2,Math.min(7,Math.ceil(Math.sqrt(ordered.length*1.4))));
 const nodes=ordered.map((thought,index)=>{const row=Math.floor(index/columns),column=row%2?columns-1-index%columns:index%columns,hash=mindHash(thought.id);return {thought,x:120+column*260+(hash%71-35)+(row%2?60:0),y:120+row*245+((hash>>>8)%71-35),radius:thought.importance==='IMPORTANT'?76:thought.importance==='CALM'?62:68,color:categories.includes(thought.category as typeof categories[number])?categories.indexOf(thought.category as typeof categories[number]):8};});
 const anchored=anchor?nodes.find(node=>node.thought.id===anchor.id):undefined;
 if(anchor&&anchored){anchored.x=anchor.x;anchored.y=anchor.y;let tail=Math.max(Math.ceil(ordered.length/columns)*245+100,anchored.y+anchored.radius+30);for(const node of nodes){if(node===anchored)continue;if(Math.hypot(node.x-anchored.x,node.y-anchored.y)<node.radius+anchored.radius+12){node.x=100;node.y=tail+100;tail+=245;}}}
 const last=new Map<string,typeof nodes[number]>();const links:Array<{from:typeof nodes[number];to:typeof nodes[number]}>=[];
 for(const node of nodes){const previous=last.get(node.thought.category);if(previous)links.push({from:previous,to:node});last.set(node.thought.category,node);}
 return {nodes,links,width:Math.max(columns*260+100,...nodes.map(node=>node.x+node.radius+30)),height:Math.max(360,Math.ceil(ordered.length/columns)*245+100,...nodes.map(node=>node.y+node.radius+30))};
}
