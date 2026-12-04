import {stations,stationArt} from './chem-stations.js'
import {glass} from './chem-glass.js'
import {volume} from './chem-bench-model.js'
import {esc} from './ui.js'
export async function benchPhoto(s,cellDrawing,cellReading){
 const width=1200,height=720
 const items=s.items.map((v,i)=>{
  const x=v.x*12,y=v.y*7.2
  const drawing=glass(v.type,v).replace('<svg ','<svg x="-56" y="-75" width="112" height="112" ')
  const label=s.labels?'<text y="57">'+esc(v.type)+' · '+(i+1)+'</text>':''
  return '<g transform="translate('+x+' '+y+')">'+drawing+label+'<text y="76">'+Number(volume(v).toFixed(2))+' mL</text></g>'
 })
 if(s.cell)items.push('<g transform="translate(600 396)">'+cellDrawing.replace('<svg ','<svg x="-156" y="-96" width="312" height="185" ')+'<text y="113">'+esc(cellReading)+'</text></g>')
 if(s.station)items.push('<g transform="translate(600 396)">'+stationArt(s.station).replace('<svg ','<svg x="-156" y="-96" width="312" height="185" ')+'<text y="113">'+esc(stations[s.station.key].title)+'</text></g>')
 if(s.gas)items.push('<text x="400" y="625">Air syringe · '+s.gas+' mL · '+(5066.25/s.gas).toFixed(2)+' kPa</text>')
 for(const pts of s.annotations||[])items.push('<polyline fill="none" stroke="#ffcf76" stroke-width="3" points="'+pts.map(([x,y])=>[x*1.2,y*1.2].join(',')).join(' ')+'"/>')
 const xml='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><rect width="100%" height="100%" fill="#323740"/><g font-family="sans-serif" font-size="16" text-anchor="middle" fill="#eef4f7">'+items.join('')+'</g></svg>'
 const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}))
 try{
  const img=new Image();img.src=url;await img.decode()
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;canvas.getContext('2d').drawImage(img,0,0)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('Could not create bench photo.')
  const png=URL.createObjectURL(blob),a=document.createElement('a');a.href=png;a.download=(s.title||'Chemistry bench')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(png),10000)
 }finally{URL.revokeObjectURL(url)}
}
