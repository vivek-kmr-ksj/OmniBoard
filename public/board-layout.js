import {bounds,rotatePoint} from './board-model.js';
function extent(o){
 const [x,y,w,h]=bounds(o),pts=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>rotatePoint(...p,o.angle)).map(([a,b])=>[a+o.x,b+o.y]);
 return [0,1].map(i=>[Math.min(...pts.map(p=>p[i])),Math.max(...pts.map(p=>p[i]))]);
}
export function arrange(objects,axis,mode){
 if(objects.length<2)return;
 const i=axis==='x'?0:1,items=objects.map(o=>({o,edges:extent(o)[i]})).sort((a,b)=>a.edges[0]-b.edges[0]);
 const lo=Math.min(...items.map(t=>t.edges[0])),hi=Math.max(...items.map(t=>t.edges[1]));
 const gap=(hi-lo-items.reduce((n,t)=>n+t.edges[1]-t.edges[0],0))/(items.length-1);let next=lo;
 for(const {o,edges:[a,b]} of items){const position=mode==='start'?lo:mode==='end'?hi-(b-a):mode==='center'?(lo+hi-b+a)/2:next;o[axis]+=position-a;next+=b-a+gap;}
}
