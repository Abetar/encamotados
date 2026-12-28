import {categories} from './categories';
import {MIND_PAGE_SIZE} from './mind-layout';
import type {ThoughtDTO} from './thoughts';
export type BrainCamera={yaw:number;pitch:number;zoom:number};
export const initialBrainCamera:BrainCamera={yaw:-.3,pitch:.16,zoom:1};
export const brainZoom=(value:number)=>Math.max(.55,Math.min(2.5,value));
export function brainLayout(thoughts:ThoughtDTO[]){
 const visible=thoughts.slice(0,MIND_PAGE_SIZE),count=visible.length;
 const nodes=visible.map((thought,i)=>{const y=1-2*(i+.5)/count,r=Math.sqrt(1-y*y),angle=i*Math.PI*(3-Math.sqrt(5));return {thought,x:240*r*Math.cos(angle),y:240*y,z:240*r*Math.sin(angle),color:Math.max(0,categories.indexOf(thought.category as typeof categories[number]))};});
 const links:Array<[number,number]>=[],seen=new Set<string>(),last=new Map<string,number>();
 const connect=(a:number,b:number)=>{const key=`${Math.min(a,b)}:${Math.max(a,b)}`;if(!seen.has(key)){seen.add(key);links.push([a,b]);}};
 nodes.forEach((node,i)=>{if(i)connect(i-1,i);const previous=last.get(node.thought.category);if(previous!==undefined)connect(previous,i);last.set(node.thought.category,i);});
 return {nodes,links};
}
export function projectBrain(nodes:ReturnType<typeof brainLayout>['nodes'],camera:BrainCamera,width:number,height:number){
 const fit=Math.max(30,Math.min(width,height)*.34)/240*brainZoom(camera.zoom),cy=Math.cos(camera.yaw),sy=Math.sin(camera.yaw),cx=Math.cos(camera.pitch),sx=Math.sin(camera.pitch);
 return nodes.map(node=>{const x=node.x*cy+node.z*sy,z0=-node.x*sy+node.z*cy,y=node.y*cx-z0*sx,z=node.y*sx+z0*cx,perspective=850/(850-z);return {...node,x:width/2+x*fit*perspective,y:height/2+y*fit*perspective,depth:z,scale:perspective,opacity:.55+.45*(z+240)/480};});
}