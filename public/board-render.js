import { bounds, pageColors, shapePath, worldBounds } from './board-model.js'

export function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [key,value] of Object.entries(attrs)) if (value !== undefined) node.setAttribute(key, value)
  node.append(...children)
  return node
}
// Overlapping end caps join pressure-sensitive sections. Only the unfinished
// sections need rebuilding as samples arrive, even on a long continuous stroke.
const sectionLength=48
export function updatePen(group,o,from=0){
  const points=o.points
  const radius=i=>o.width*(.16+.68*(points[i][2]??.5))
  if(points.length===1){
    group.replaceChildren(svg('circle',{cx:points[0][0],cy:points[0][1],r:radius(0),fill:o.color}))
    return
  }
  for(let start=Math.floor(Math.max(0,from-2)/sectionLength)*sectionLength;start<points.length-1;start+=sectionLength){
    const end=Math.min(start+sectionLength,points.length-1),left=[],right=[]
    for(let i=start;i<=end;i++){
      const [x,y]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
      const dx=b[0]-a[0],dy=b[1]-a[1],scale=radius(i)/(Math.hypot(dx,dy)||1)
      left.push([x-dy*scale,y+dx*scale]);right.push([x+dy*scale,y-dx*scale])
    }
    const curve=side=>side.slice(1,-1).map(([x,y],i)=>'Q'+x+' '+y+' '+(x+side[i+2][0])/2+' '+(y+side[i+2][1])/2).join(' ')+' L'+side.at(-1).join(' ')
    right.reverse()
    const d='M'+left[0].join(' ')+' '+curve(left)+' A'+radius(end)+' '+radius(end)+' 0 0 0 '+right[0].join(' ')+' '+curve(right)+' A'+radius(start)+' '+radius(start)+' 0 0 0 '+left[0].join(' ')+' Z'
    const index=start/sectionLength,part=group.children[index]
    if(part?.tagName==='path')part.setAttribute('d',d)
    else {const path=svg('path',{d,fill:o.color});if(part)part.replaceWith(path);else group.append(path)}
  }
}
export function updateModelNode(group,o) {
  group.setAttribute('transform',`translate(${o.x} ${o.y}) rotate(${o.angle})`)
  group.setAttribute('opacity',o.opacity)
  for(const node of group.children){
    node.setAttribute('width',o.w)
    node.setAttribute('height',o.h)
  }
}
export function renderObject(o,liveModel=false) {
  const group = svg('g', { 'data-object':o.id, transform:`translate(${o.x} ${o.y}) rotate(${o.angle})`, opacity:o.opacity })
  if (o.kind === 'ink') {
    const points = o.points
    if(o.tool==='Pen'){updatePen(group,o);return group}
    if(o.tool==='Stamp pen'||o.tool==='Image pen'){
      const size=Math.max(10,o.width*3);let last=null
      for(const p of points){
        if(last&&Math.hypot(last[0]-p[0],last[1]-p[1])<size*.8)continue
        if(o.tool==='Image pen')group.append(svg('image',{x:p[0]-size/2,y:p[1]-size/2,width:size,height:size,href:o.brushImage}))
        else group.append(svg('path',{d:shapePath(o.stamp||'Star',size,size),transform:`translate(${p[0]-size/2} ${p[1]-size/2})`,fill:o.color}))
        last=p
      }
      return group
    }
    const radius = p => o.width * (o.tool === 'Marker' || o.tool === 'Highlighter' ? .5 : (.16+.68*(p[2]??.5)))
    if (points.length === 1) {
      group.append(svg('circle',{cx:points[0][0],cy:points[0][1],r:radius(points[0]),fill:o.color}))
    } else {
      const left = [], right = []
      for (let i=0; i<points.length; i++) {
        const p=points[i], a=points[Math.max(i-1,0)], b=points[Math.min(i+1,points.length-1)]
        const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1, r=radius(p)
        const nx=o.tool==='Calligraphy' ? r*.75 : -dy*r/len, ny=o.tool==='Calligraphy' ? r*.75 : dx*r/len
        left.push([p[0]+nx,p[1]+ny]); right.push([p[0]-nx,p[1]-ny])
      }
      group.append(svg('path',{d:'M'+[...left,...right.reverse()].map(p=>p.join(' ')).join(' L')+' Z',fill:o.color}))
      for (const p of [points[0],points.at(-1)]) group.append(svg('circle',{cx:p[0],cy:p[1],r:radius(p),fill:o.color}))
    }
  } else if (o.kind === 'shape') {
    group.append(svg('path',{d:shapePath(o.tool,o.w,o.h),fill:['Line','Arrow','Double arrow'].includes(o.tool)?'none':o.fill,stroke:o.color,'stroke-width':o.width,'stroke-linecap':'round','stroke-linejoin':'round','stroke-dasharray':o.dash==='dashed'?'12 8':(o.dash==='dotted'||o.tool==='Dotted rubber band')?'1 7':undefined}))
  } else if (o.kind==='model') {
    group.append(svg('rect',{width:o.w,height:o.h,fill:'#192c37',rx:3}))
    if(liveModel===true){
      group.dataset.modelUid=o.modelId
      group.append(svg('foreignObject',{class:'ob-model-viewer',width:o.w,height:o.h}))
    }else{
      group.append(svg('title',{},[o.title]),svg('svg',{width:o.w,height:o.h},[
        svg('text',{x:12,y:25,fill:'#ffffff','font-family':'sans-serif','font-size':15},['3D model · '+o.title])
      ]))
    }
  } else if (o.kind==='image') {
    if(o.fill&&o.fill!=='none')group.append(svg('rect',{width:o.w,height:o.h,fill:o.fill}))
    group.append(svg('image',{href:o.src,width:o.w,height:o.h,preserveAspectRatio:'none'}))
    for(const [name,mask,color] of [['fill',o.fillMask,o.geometryFill],['ink',o.inkMask,o.geometryInk]]){
      if(!mask||!color)continue
      const key='ob-mask-'+name+'-'+Array.from(o.id,c=>c.codePointAt(0).toString(36)).join('-')
      group.append(svg('defs',{},[svg('mask',{id:key,x:0,y:0,width:o.w,height:o.h,maskUnits:'userSpaceOnUse','mask-type':'alpha'},[
        svg('image',{href:mask,width:o.w,height:o.h,preserveAspectRatio:'none'})
      ])]),svg('rect',{width:o.w,height:o.h,fill:color,mask:'url(#'+key+')','pointer-events':'none'}))
    }
    if(o.border)group.append(svg('rect',{width:o.w,height:o.h,fill:'none',stroke:o.color,'stroke-width':o.width,'pointer-events':'none'}))

  } else if (o.kind==='text') {
    const stretch=o.stretch??1
    const label=svg('text',{transform:stretch===1?undefined:`scale(${stretch} 1)`,fill:o.color,'font-size':o.fontSize,'font-family':o.font,'font-weight':o.bold?'bold':'normal','font-style':o.italic?'italic':'normal','text-decoration':[o.underline?'underline':'',o.strikethrough?'line-through':''].filter(Boolean).join(' ')||undefined,'letter-spacing':o.tracking??0,'text-anchor':o.align==='center'?'middle':o.align==='right'?'end':'start','xml:space':'preserve'})
    o.value.split('\n').forEach((line,i)=>label.append(svg('tspan',{x:o.align==='center'?o.w/(2*stretch):o.align==='right'?o.w/stretch:0,y:(i+1)*o.fontSize*(o.leading??1.25)},[line])))
    group.append(label)
  }
  return group
}
export function paper(page, box, id) {
  const s=page.spacing, defs=svg('defs'), pattern=svg('pattern',{id,patternUnits:'userSpaceOnUse',width:s,height:s})
  if (page.background==='Dots') pattern.append(svg('circle',{cx:1,cy:1,r:1.3,fill:'#c9cec7'}))
  if (page.background==='Grid' || page.background==='Ruled') pattern.append(svg('path',{d:page.background==='Grid'?`M${s} 0 H0 V${s}`:`M0 0 H${s}`,fill:'none',stroke:'#cfdbd6','stroke-width':1.5}))
  if (page.background==='Isometric') {
    pattern.setAttribute('width', s*Math.sqrt(3))
    pattern.append(svg('path',{d:`M0 0 L${s*Math.sqrt(3)} ${s} M0 ${s} L${s*Math.sqrt(3)} 0 M0 0 V${s}`,stroke:'#d0d9d6',fill:'none'}))
  }
  if(page.background==='Music'){
    pattern.setAttribute('height',s*8)
    for(let i=1;i<=5;i++)pattern.append(svg('path',{d:`M0 ${i*s}h${s}`,stroke:'#8a9697'}))
  }
  if(page.background==='Handwriting'){
    pattern.setAttribute('height',s*4)
    for(let i=0;i<3;i++)pattern.append(svg('path',{d:`M0 ${i*s+1}h${s}`,stroke:i===1?'#ba8d88':'#789aa8','stroke-dasharray':i===1?'4 3':undefined}))
  }
  if(page.background==='Character grid'){
    pattern.setAttribute('width',s*2);pattern.setAttribute('height',s*2)
    pattern.append(svg('path',{d:`M0 0H${s*2}V${s*2}`,fill:'none',stroke:'#b7837e'}),svg('path',{d:`M0 0L${2*s} ${2*s} M0 ${2*s}L${2*s} 0 M${s} 0v${2*s} M0 ${s}h${2*s}`,stroke:'#d4ada7','stroke-dasharray':'3 3'}))
  }
  defs.append(pattern)
  const [x,y,width,height]=box
  const bg=svg('g',{'pointer-events':'none'},[defs,svg('rect',{x,y,width,height,fill:pageColors[page.background]})])
  if (pattern.children.length) bg.append(svg('rect',{x,y,width,height,fill:`url(#${id})`}))
  return bg
}
export function pageSVG(page, id, box = worldBounds(page.objects)) {
  const output=svg('svg',{xmlns:'http://www.w3.org/2000/svg',viewBox:box.join(' '),width:box[2],height:box[3]})
  output.append(paper(page,box,id),...page.objects.map(o=>renderObject(o)))
  return output
}
export function selectionOutline(o,handles,unit=1) {
  const [x,y,w,h]=bounds(o)
  const group=svg('g',{transform:`translate(${o.x} ${o.y}) rotate(${o.angle})`,'pointer-events':'none'})
  const center=x+w/2,middle=y+h/2
  const halfWidth=Math.max(w/2+6*unit,22*unit),halfHeight=Math.max(h/2+6*unit,22*unit)
  const left=center-halfWidth,right=center+halfWidth,top=middle-halfHeight,bottom=middle+halfHeight
  group.append(svg('rect',{x:left,y:top,width:halfWidth*2,height:halfHeight*2,fill:'none',stroke:'#0c7768','stroke-dasharray':'5 4','vector-effect':'non-scaling-stroke'}))
  if(handles&&!o.locked){
    const style={r:8*unit,fill:'#fffefa',stroke:'#0c7768','stroke-width':2,'vector-effect':'non-scaling-stroke','pointer-events':'all'}
    const handleY=top-27*unit
    group.append(svg('line',{x1:center,y1:top,x2:center,y2:handleY,stroke:'#0c7768','vector-effect':'non-scaling-stroke'}),
      svg('circle',{...style,cx:center,cy:handleY,'data-transform':'rotate'},[svg('title',{},['Rotate object'])]))
    for(const [direction,label,cx,cy] of [
      ['nw','top left',left,top],['n','top',center,top],['ne','top right',right,top],
      ['w','left',left,middle],['e','right',right,middle],['sw','bottom left',left,bottom],
      ['s','bottom',center,bottom],['se','bottom right',right,bottom]
    ])group.append(svg('circle',{...style,cx,cy,'data-transform':'resize','data-edge':direction},[svg('title',{},['Resize from '+label])]))
  }
  return group
}

// Dimensions are board units. Forty board units represent one centimetre on the drawing.
export function instrument(state) {
  const {kind,x,y,angle}=state
  const group=svg('g',{'data-instrument':'move',transform:`translate(${x} ${y}) rotate(${angle})`,class:'ob-instrument'})
  const style={fill:'#e5cfa3','fill-opacity':.88,stroke:'#715a37','stroke-width':1.5}
  if (kind==='Ruler') {
    group.append(svg('rect',{...style,x:0,y:0,width:400,height:58,rx:4}))
    for(let i=0;i<=100;i++) {
      const xp=i*4, mark=i%10===0?20:i%5===0?13:7
      group.append(svg('line',{x1:xp,y1:0,x2:xp,y2:mark,stroke:'#55492f'}))
      if(i%10===0) group.append(svg('text',{x:i===100?xp-14:xp+2,y:33,'font-size':12},[String(i/10)]))
    }
    group.append(svg('text',{x:11,y:49,'font-size':11},['cm']))
  } else if(kind==='Protractor') {
    group.append(svg('path',{...style,d:'M-160 0 A160 160 0 0 1 160 0 Z'}))
    for(let i=0;i<=180;i+=2) {
      const a=-i*Math.PI/180, c=Math.cos(a),s=Math.sin(a), r=i%10===0?144:152
      group.append(svg('line',{x1:160*c,y1:160*s,x2:r*c,y2:r*s,stroke:'#55492f'}))
      if(i%20===0) group.append(svg('text',{x:128*c,y:128*s,'font-size':11,'text-anchor':'middle'},[String(i)]))
    }
    group.append(svg('circle',{r:3,fill:'#705738'}))
  } else if(kind==='Compass') {
    group.append(svg('path',{d:'M0 0 L48 -125 L100 0',fill:'none',stroke:'#6a7779','stroke-width':10,'stroke-linecap':'round'}),svg('circle',{cx:48,cy:-125,r:10,fill:'#dab881',stroke:'#675e49'}),svg('circle',{r:3,fill:'#705738'}))
  } else {
    const h=kind==='45° set square'?180:104
    group.append(svg('path',{...style,'fill-rule':'evenodd',d:`M0 0 H180 L0 ${-h} Z M20 -15 H117 L20 ${-h*.65} Z`}))
    for(let i=1;i<45;i++) group.append(svg('line',{x1:i*4,x2:i*4,y1:0,y2:i%5===0?-10:-5,stroke:'#55492f'}))
  }
  return group
}
