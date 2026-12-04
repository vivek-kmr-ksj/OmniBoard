import {vessels,volume} from './chem-bench-model.js'
import {profiles,gravity} from './glass-physics.js'
let serial=0
export function glass(type,v,boilTime=null){
 const [shape,cap]=vessels[type],profile=profiles[shape],id='cg'+(++serial)
 const angle=v?.tilt||0,g=gravity(shape,angle),total=v?volume(v):0,water=total-(v?.contents.oil||0)
 const top=total?g.surface(Math.min(1,total/cap)):130,split=water?g.surface(Math.min(1,water/cap)):130
 const [rim,r]=profile[0],rimH=Math.max(1.3,r*.10)
 const wall=profile.map(([y,r],i)=>(i?'L':'M')+(50-r)+' '+y).join(' ')+[...profile].reverse().map(([y,r])=>' L'+(50+r)+' '+y).join('')+' Z'
 const wallTransform='rotate('+angle+' 50 52)'
 const graduated=['cylinder','beaker','burette','pipette','insulated'].includes(shape)
 const marks=graduated?Array.from({length:9},(_,i)=>{const y=rim+10+i*(profile.at(-1)[0]-rim-19)/8;return '<path d="M'+(50+r*.46)+' '+y+'h'+(i%2?r*.17:r*.31)+'"/>'}).join(''):''
 const foot=shape==='cylinder'?'<path d="M50 84v8m-15 3q15-4 30 0" stroke="#bbced4" stroke-width="3" fill="none"/>':''
 const tap=['burette','funnel'].includes(shape)?'<path d="M43 78h14" stroke="#9bb5c1" stroke-width="3"/><circle cx="50" cy="78" r="2" fill="#eef2ee"/>':''
 let bubbles=''
 if(boilTime!==null&&water>0){
  for(let i=0;i<12;i++){
   const phase=(boilTime*(.7+i%3*.15)+i*.618)%1
   const cy=profile.at(-1)[0]-phase*(profile.at(-1)[0]-split)
   const cx=50+Math.sin(i*13.1)*r*.55+Math.sin(boilTime*4+i)*1.4
   bubbles+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(.7+phase*1.5)+'" fill="#daeef4" fill-opacity=".25" stroke="#e5faff" stroke-opacity=".7" stroke-width=".5"/>'
  }
 }
 return '<svg viewBox="-14 -13 128 130" aria-hidden="true"><defs><clipPath id="'+id+'"><path d="'+wall+'" transform="'+wallTransform+'"/></clipPath><linearGradient id="'+id+'g"><stop stop-color="#ecfbff" stop-opacity=".45"/><stop offset=".09" stop-color="#bacfd8" stop-opacity=".07"/><stop offset=".18" stop-color="#fff" stop-opacity=".33"/><stop offset=".24" stop-color="#b4cbd6" stop-opacity=".05"/><stop offset=".80" stop-color="#e6f6fa" stop-opacity=".07"/><stop offset=".96" stop-color="#b0c7ce" stop-opacity=".3"/><stop offset="1" stop-color="#edfaff" stop-opacity=".55"/></linearGradient></defs><g clip-path="url(#'+id+')"><g data-fluid data-level="'+top+'">'+(water>0?'<rect x="-30" width="170" y="'+split+'" height="170" fill="#5aaac2" opacity=".86"/><path d="M-30 '+split+'h170" stroke="#bce8f3" stroke-width="1.6"/>':'')+(total>water?'<rect x="-30" width="170" y="'+top+'" height="'+Math.max(0,split-top)+'" fill="#d6ae47" opacity=".92"/><path d="M-30 '+top+'h170" stroke="#ffdc82"/>':'')+bubbles+'</g></g><g transform="'+wallTransform+'"><path d="'+wall+'" fill="url(#'+id+'g)" stroke="#bdd0d8" stroke-width="1.15" stroke-linejoin="round"/><ellipse cx="50" cy="'+rim+'" rx="'+r+'" ry="'+rimH+'" fill="#d4e5e9" fill-opacity=".1" stroke="#e1eaec" stroke-width=".9"/><g stroke="#e7eef1" opacity=".74" stroke-width=".85">'+marks+'</g>'+foot+tap+'</g></svg>'
}
