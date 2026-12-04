import {uid} from './board-model.js'
export function diagramObjects(type,labels,x,y){
 const objects=[],group=uid()
 const add=(kind,props)=>objects.push({id:uid(),group,kind,color:'#243c33',width:2,angle:0,opacity:1,...props})
 const line=(x1,y1,x2,y2)=>add('shape',{tool:'Line',fill:'none',dash:'solid',x:x1,y:y1,w:x2-x1,h:y2-y1})
 const nodes=labels.map((title,i)=>{
   const w=Math.max(120,Math.min(420,Array.from(title).length*15+26))
   return {title,x:type==='Timeline'?x+190*i:i===0?x:x+480,y:type==='Timeline'?y+(i%2?65:-65):i===0?y:y+(i-(labels.length)/2)*76,w}
 })
 if(type==='Timeline'){
   line(x,y,x+(nodes.length-1)*190,y)
   for(const n of nodes)line(n.x,y,n.x,n.y)
 }else for(const n of nodes.slice(1))line(nodes[0].x,nodes[0].y,n.x,n.y)
 for(const n of nodes){
   const fontSize=Math.min(20,Math.floor((n.w-12)/Math.max(1,Array.from(n.title).length)))
   add('shape',{x:n.x-n.w/2,y:n.y-22,tool:'Rectangle',w:n.w,h:44,fill:'#f6f4dd',dash:'solid'})
   add('text',{x:n.x-n.w/2,y:n.y-fontSize*.68,w:n.w,h:26,fontSize,font:'sans-serif',align:'center',value:n.title})
 }
 return objects
}
