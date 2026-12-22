import {isModelId} from './model-embed.js';
import { workspaceId } from './workspace-id.js';
export const pageColors = { Classroom: '#9bc457', Music: '#fffefa', Handwriting: '#fffefa', 'Character grid': '#fffefa', Paper: '#fffefa', Dots: '#fffefa', Grid: '#fffefa', Ruled: '#fffefa', Chalk: '#21483d', Black: '#202328', Isometric: '#fffefa' }
export const shapes = ['Line', 'Arrow', 'Double arrow', 'Rectangle', 'Square', 'Ellipse', 'Circle', 'Triangle', 'Diamond', 'Pentagon', 'Hexagon', 'Octagon', 'Star', 'Parallelogram', 'Trapezium', 'Semicircle', 'Heart','Right triangle','Cube','Cylinder','Cone','Pyramid','Sphere','Wave','Triangular pyramid','Truncated cone','Hemisphere','Dihedron','Rubber band','Dotted rubber band']
export const pens = ['Pen', 'Pencil', 'Marker', 'Highlighter', 'Calligraphy','Paintbrush','Stamp pen','Image pen']
export const uid = workspaceId
export const newPage = (name = 'Page 1') => ({ id: uid(), name, background: 'Classroom', spacing: 24, objects: [] })
export const newNotebook = () => ({ format: 'omniboard-notebook', version: 1, current: 0, pages: [newPage()] })
export const copy = value => structuredClone(value)
const finite = n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1e7
const point = p => Array.isArray(p) && (p.length === 2 || p.length === 3) && p.every(finite)
const color = s => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s)
const text = (s, max) => typeof s === 'string' && s.length <= max
const ids = items => new Set(items.map(item => item.id)).size === items.length
export function validNotebook(doc) {
  if (!doc || doc.format !== 'omniboard-notebook' || doc.version !== 1 || !Array.isArray(doc.pages) || !doc.pages.length || doc.pages.length > 300 ||
    !Number.isInteger(doc.current) || !doc.pages[doc.current]) return false
  function validObject(o) {
    if (!o || !text(o.id, 100) || ![o.x, o.y, o.angle, o.opacity, o.width].every(finite) || o.opacity < 0 || o.opacity > 1 || o.width <= 0 || !color(o.color)) return false
    if(o.tool==='Image pen'&&!(typeof o.brushImage==='string'&&o.brushImage.length<200000&&/^data:image\/png;base64,[a-z0-9+/=]+$/i.test(o.brushImage)))return false
    if (o.kind === 'ink') return pens.includes(o.tool) && Array.isArray(o.points) && o.points.length > 0 && o.points.length <= 200000 && o.points.every(point)
    if (!finite(o.w) || !finite(o.h)) return false
    if (o.kind === 'model') return o.w > 0 && o.h > 0 && isModelId(o.modelId) && text(o.title, 200) && (o.creator===undefined || text(o.creator,100))
    if (o.kind === 'shape') return shapes.includes(o.tool) && (o.fill === 'none' || color(o.fill)) && ['solid', 'dashed', 'dotted'].includes(o.dash)
    if (o.kind === 'text') return (o.stretch===undefined||finite(o.stretch)&&o.stretch>=.05&&o.stretch<=20) && text(o.value, 25000) && finite(o.fontSize) && o.fontSize >= 6 && o.fontSize <= 256 && ['sans-serif', 'serif', 'monospace'].includes(o.font)
    if (o.kind === 'image') {
      const mask=value=>value===undefined||text(value,2e6)&&/^data:image\/png;base64,[a-z0-9+/=]+$/i.test(value)
      return (o.border===undefined||typeof o.border==='boolean')&&(o.fill===undefined||o.fill==='none'||color(o.fill))&&
        mask(o.inkMask)&&mask(o.fillMask)&&(o.geometryInk===undefined||color(o.geometryInk))&&(o.geometryFill===undefined||color(o.geometryFill))&&
        text(o.src,6e6)&&/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(o.src)
    }
    return false
  }
  return doc.pages.every(p => p && text(p.name, 120) && text(p.id, 100) && Object.hasOwn(pageColors, p.background) && finite(p.spacing) && p.spacing >= 8 && p.spacing <= 100 && Array.isArray(p.objects) && p.objects.length <= 30000 && p.objects.every(validObject) && ids(p.objects)) && ids(doc.pages)
}
export function rotatePoint(x, y, degrees) {
  const angle = degrees * Math.PI / 180
  return [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)]
}
export function bounds(o) {
  if (o.kind !== 'ink') return [Math.min(0, o.w), Math.min(0, o.h), Math.abs(o.w), Math.abs(o.h)]
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (const [x, y] of o.points) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x)
    y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }
  return [x0, y0, x1 - x0, y1 - y0]
}
const resizeDirections={nw:[-1,-1],n:[0,-1],ne:[1,-1],e:[1,0],se:[1,1],s:[0,1],sw:[-1,1],w:[-1,0]}
export function resizeAnchor(o,direction){
  const [x,y,w,h]=bounds(o),[dx,dy]=resizeDirections[direction]
  return [x+(1-dx)*w/2,y+(1-dy)*h/2]
}
export function resizeFactors(direction,start,point,pivot,angle,proportional){
  const [vx,vy]=rotatePoint(start[0]-pivot[0],start[1]-pivot[1],-angle)
  const [px,py]=rotatePoint(point[0]-pivot[0],point[1]-pivot[1],-angle)
  const [dx,dy]=resizeDirections[direction]
  const clamp=value=>Math.min(8,Math.max(.12,value))
  if(proportional&&dx&&dy){
    const ratio=clamp((vx*px+vy*py)/(vx*vx+vy*vy||1))
    return [ratio,ratio]
  }
  return [dx&&Math.abs(vx)>.001?clamp(px/vx):1,dy&&Math.abs(vy)>.001?clamp(py/vy):1]
}
// Keep the opposite edge or corner fixed in board coordinates.
export function resizeObject(o, original, sx, [x,y], sy=sx) {
  if(original.kind==='text'){
    sy=Math.max(6/original.fontSize,Math.min(256/original.fontSize,sy))
    const stretch=original.stretch??1
    o.stretch=Math.max(.05,Math.min(20,stretch*sx/sy))
    sx=sy*o.stretch/stretch
    o.fontSize=original.fontSize*sy
    if(original.tracking!==undefined)o.tracking=original.tracking*sy
  }
  const [dx,dy]=rotatePoint(x*(1-sx),y*(1-sy),original.angle)
  o.x=original.x+dx; o.y=original.y+dy
  if(original.kind==='ink')o.points=original.points.map(([a,b,p])=>p===undefined?[a*sx,b*sy]:[a*sx,b*sy,p])
  else {o.w=original.w*sx;o.h=original.h*sy}
}
export function rotateObject(o, original, angle, [x,y]){
  const [a,b]=rotatePoint(x,y,original.angle),[c,d]=rotatePoint(x,y,angle)
  o.x=original.x+a-c; o.y=original.y+b-d; o.angle=((angle%360)+360)%360
}
export function worldBounds(objects) {
  if (!objects.length) return [0, 0, 1200, 720]
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  for (const o of objects) {
    const [x,y,w,h] = bounds(o)
    for (const [a,b] of [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]) {
      const [rx,ry] = rotatePoint(a,b,o.angle)
      left = Math.min(left, o.x + rx - o.width); top = Math.min(top, o.y + ry - o.width)
      right = Math.max(right, o.x + rx + o.width); bottom = Math.max(bottom, o.y + ry + o.width)
    }
  }
  return [left - 24, top - 24, right-left+48, bottom-top+48]
}

export function inkHit(o,x,y,tolerance){
  const [px,py]=rotatePoint(x-o.x,y-o.y,-o.angle)
  const radius=(tolerance+o.width/2)**2
  let [ax,ay]=o.points[0]
  for(const [bx,by] of o.points){
    const dx=bx-ax,dy=by-ay
    const t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)))
    if((px-ax-t*dx)**2+(py-ay-t*dy)**2<=radius)return true
    ax=bx;ay=by
  }
  return false
}

// Clip each line segment at its intersections with the eraser circle.
// Interpolate pressure at each cut so an erased stroke retains its original style.
export function eraseInk(o, wx, wy, radius) {
  const [cx,cy] = rotatePoint(wx-o.x, wy-o.y, -o.angle)
  const r2 = radius ** 2
  const outside = ([x,y]) => (x-cx)**2 + (y-cy)**2 > r2
  if (o.points.length === 1) return outside(o.points[0]) ? [o] : []
  let current = [], changed = false
  const parts = []
  for (let i = 1; i < o.points.length; i++) {
    const a = o.points[i-1], b = o.points[i], dx = b[0]-a[0], dy = b[1]-a[1]
    const length2 = dx*dx + dy*dy
    if (length2 === 0) continue
    const q = (a[0]-cx)*dx + (a[1]-cy)*dy
    const d = q*q - length2*((a[0]-cx)**2 + (a[1]-cy)**2-r2)
    const cuts = [0, 1]
    if (d > 0) for (const t of [(-q-Math.sqrt(d))/length2,(-q+Math.sqrt(d))/length2]) if (t > 0 && t < 1) cuts.push(t)
    cuts.sort((m,n) => m-n)
    const at = t => [a[0]+t*dx, a[1]+t*dy, (a[2]??0.5)+t*((b[2]??0.5)-(a[2]??0.5))]
    for (let j=1; j<cuts.length; j++) {
      if (outside(at((cuts[j-1]+cuts[j])/2))) {
        if (!current.length) current.push(at(cuts[j-1]))
        current.push(at(cuts[j]))
      } else {
        changed = true
        if (current.length) parts.push(current)
        current = []
      }
    }
  }
  if (!changed) return [o]
  if (current.length) parts.push(current)
  return parts.map((points,i) => ({ ...o, points, id: i === 0 ? o.id : uid() }))
}
export function shapePath(name, w, h) {
  if(name==='Triangular pyramid')return `M${w*.45} 0 L0 ${h*.75} L${w*.75} ${h} L${w} ${h*.66} Z M${w*.45} 0 L${w*.75} ${h} M0 ${h*.75} L${w} ${h*.66}`
  if(name==='Dihedron')return `M0 ${h*.3} L${w*.6} 0 V${h*.66} L0 ${h} Z M0 ${h} L${w*.4} ${h} L${w} ${h*.66} H${w*.6}`
  if(name==='Hemisphere')return `M0 ${h*.8} A${Math.abs(w/2)} ${Math.abs(h*.8)} 0 0 1 ${w} ${h*.8} A${Math.abs(w/2)} ${Math.abs(h*.2)} 0 1 1 0 ${h*.8}Z`
  if(name==='Truncated cone')return `M0 ${h*.88} L${w*.24} ${h*.14} a${Math.abs(w*.26)} ${Math.abs(h*.12)} 0 1 1 ${w*.52} 0 L${w} ${h*.88} a${Math.abs(w*.5)} ${Math.abs(h*.12)} 0 1 1 ${-w} 0 M${w*.24} ${h*.14}q${w*.26} ${h*.19} ${w*.52} 0`
  if(name.endsWith('rubber band')||name==='Rubber band')return `M0 0L${w} ${h}`
  if(name==='Right triangle')return `M0 0 V${h} H${w} Z`
  if(name==='Cube')return `M0 ${h*.25} L${w*.72} ${h*.25} L${w} 0 H${w*.28} Z M0 ${h*.25} V${h} H${w*.72} V${h*.25} M${w*.72} ${h} L${w} ${h*.75} V0`
  if(name==='Pyramid')return `M0 ${h*.78} L${w*.44} ${h} L${w} ${h*.75} L${w*.53} 0 Z M${w*.44} ${h} L${w*.53} 0`
  if(name==='Cone'||name==='Cylinder'){
    const ry=Math.abs(h*.12),rx=Math.abs(w*.5),y=h*.88
    const base=`M0 ${y} a${rx} ${ry} 0 1 0 ${w} 0 a${rx} ${ry} 0 1 0 ${-w} 0`
    return base+(name==='Cone'?` M0 ${y} L${w/2} 0 L${w} ${y}`:` M0 ${y} V${h*.12} a${rx} ${ry} 0 1 1 ${w} 0 V${y} M0 ${h*.12} a${rx} ${ry} 0 0 0 ${w} 0`)
  }
  if(name==='Sphere')return shapePath('Ellipse',w,h)+` M0 ${h/2} Q${w/2} ${h*.8} ${w} ${h/2} M${w/2} 0 Q${w*.05} ${h/2} ${w/2} ${h}`
  if(name==='Wave')return Array.from({length:65},(_,i)=>(i?'L':'M')+(w*i/64)+' '+(h*i/64+Math.sin(i*Math.PI/8)*Math.min(10,Math.hypot(w,h)/20))).join(' ')
  if (['Rectangle','Square'].includes(name)) return `M0 0 H${w} V${h} H0 Z`
  if (['Circle','Ellipse'].includes(name)) return `M0 ${h/2} a${Math.abs(w/2)} ${Math.abs(h/2)} 0 1 0 ${w} 0 a${Math.abs(w/2)} ${Math.abs(h/2)} 0 1 0 ${-w} 0 Z`
  if (['Line','Arrow','Double arrow'].includes(name)) {
    const length = Math.hypot(w,h)
    let path = `M0 0 L${w} ${h}`
    if (!length || name === 'Line') return path
    const ax = Math.min(length*.32,18)*w/length, ay = Math.min(length*.32,18)*h/length
    path += ` M${w-ax-ay*.5} ${h-ay+ax*.5} L${w} ${h} L${w-ax+ay*.5} ${h-ay-ax*.5}`
    if (name === 'Double arrow') path += ` M${ax-ay*.5} ${ay+ax*.5} L0 0 L${ax+ay*.5} ${ay-ax*.5}`
    return path
  }
  if (name === 'Heart') return `M${w/2} ${h} C${-w*.4} ${h*.35} 0 ${-h*.25} ${w/2} ${h*.25} C${w} ${-h*.25} ${w*1.4} ${h*.35} ${w/2} ${h} Z`
  if (name === 'Semicircle') return `M0 ${h} Q0 0 ${w/2} 0 Q${w} 0 ${w} ${h} Z`
  const fixed = { Triangle:[[.5,0],[1,1],[0,1]], Diamond:[[.5,0],[1,.5],[.5,1],[0,.5]], Parallelogram:[[.25,0],[1,0],[.75,1],[0,1]], Trapezium:[[.25,0],[.75,0],[1,1],[0,1]] }
  const n = ({Pentagon:5, Hexagon:6, Octagon:8, Star:10})[name] || 4
  const pts = fixed[name] || Array.from({length:n}, (_, i) => {
    const r = name === 'Star' && i%2 ? .22 : .5, a = i*2*Math.PI/n - Math.PI/2
    return [.5 + r*Math.cos(a), .5 + r*Math.sin(a)]
  })
  return pts.map(([x,y],i) => `${i?'L':'M'}${x*w} ${y*h}`).join(' ')+' Z'
}
