import { test } from 'node:test'
import assert from 'node:assert/strict'
import { eraseInk, newNotebook, newPage, shapePath, shapes, inkHit, resizeAnchor, resizeFactors, resizeObject, rotateObject, rotatePoint, validNotebook, worldBounds } from '../public/board-model.js'

const line={id:'line',kind:'ink',tool:'Pen',x:10,y:30,width:4,opacity:1,angle:0,color:'#204532',points:[[0,0,.2],[100,0,.8]]}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} differs from ${b}`)
test('An eraser crossing a sparse stroke leaves both visible portions and interpolates pressure',()=>{
  const [left,right]=eraseInk(line,60,30,10)
  near(left.points.at(-1)[0],40);near(right.points[0][0],60)
  near(left.points.at(-1)[2],.44);near(right.points[0][2],.56)
  assert.notEqual(left.id,right.id)
  assert.equal(line.points.length,2)
})
test('A rotated stroke is clipped in board coordinates',()=>{
  const [left,right]=eraseInk({...line,angle:90},10,80,25)
  near(left.points.at(-1)[0],25);near(right.points[0][0],75)
})
test('A distant eraser preserves object identity; a covering eraser deletes ink',()=>{
  assert.equal(eraseInk(line,700,0,12)[0],line)
  assert.deepEqual(eraseInk(line,60,30,60),[])
  assert.deepEqual(eraseInk({...line,points:[[0,0,.5]]},10,30,2),[])
})
test('Editable backups round-trip and reject invalid active pages, duplicate IDs, unsafe images and nonfinite coordinates',()=>{
  const doc=newNotebook();doc.pages[0].objects.push(line);doc.pages.push(newPage('Second'))
  assert.ok(validNotebook(JSON.parse(JSON.stringify(doc))))
  assert.equal(validNotebook({...doc,current:-1}),false)
  for(const bad of [{...line,x:Infinity},{...line,kind:'image',w:30,h:40,src:'javascript:example'},{...line,color:'url(https://example.com)'}]){
    const broken=structuredClone(doc);broken.pages[0].objects=[bad];assert.equal(validNotebook(broken),false)
  }
  doc.pages[0].objects.push(line);assert.equal(validNotebook(doc),false)
})
test('Page export encloses rotated objects outside the original viewport',()=>{
  const [x,y,w,h]=worldBounds([{...line,x:-1900,y:700,angle:90}])
  assert.ok(x< -1900 && x+w> -1900 && y<700 && y+h>800)
})
test('Supported shapes produce finite paths for drags in every direction',()=>{
  for(const name of shapes) for(const w of [-40,0,40]) for(const h of [-20,0,20]){
    const path=shapePath(name,w,h);assert.match(path,/^M/);assert.doesNotMatch(path,/NaN|Infinity/)
  }
})

test('Resizing ink and rotating a shape preserve the selected world anchor',()=>{
  const original={...line,angle:90}
  const resized=structuredClone(original)
  resizeObject(resized,original,2,[100,0])
  assert.deepEqual(resized.points.at(-1),[200,0,.8])
  near(resized.x,10);near(resized.y,-70)
  const shape={...line,kind:'shape',tool:'Rectangle',w:80,h:40}
  const rotated={...shape}
  rotateObject(rotated,shape,90,[40,20])
  const [dx,dy]=rotatePoint(40,20,rotated.angle)
  near(rotated.x+dx,50);near(rotated.y+dy,50)
})

test('Eight resize handles stretch rotated ink only along their active axes',()=>{
  const original={...line,points:[[0,0,.2],[100,40,.8]],angle:90}
  assert.deepEqual(resizeAnchor(original,'w'),[100,20])
  assert.deepEqual(resizeAnchor(original,'nw'),[100,40])
  const pivot=[0,0]
  const [sx,sy]=resizeFactors('w',[0,-100],[12,-150],pivot,90,false)
  near(sx,1.5);near(sy,1)
  const changed=structuredClone(original)
  resizeObject(changed,original,sx,[100,20],sy)
  near(changed.points[1][0],150);near(changed.points[1][1],40)
  assert.equal(inkHit(line,40,39,10),true)
  assert.equal(inkHit(line,40,55,10),false)
})

test('Embedded model objects and layered ink survive notebook save and resize',()=>{
  const doc=newNotebook()
  const model={
    id:'model',kind:'model',x:100,y:120,w:560,h:380,angle:0,color:'#204532',width:4,opacity:1,
    modelId:'1dce1a6120d24b1e8f4a28146b39e188',title:'Laser CNC machine'
  }
  const resized={...model}
  resizeObject(resized,model,.5,[0,0],.75)
  assert.deepEqual([resized.w,resized.h],[280,285])
  doc.pages[0].objects=[resized,line]
  assert.ok(validNotebook(JSON.parse(JSON.stringify(doc))))
  for(const invalid of [{modelId:'https://example.org/model'},{w:0},{title:'a'.repeat(201)}]){
    doc.pages[0].objects[0]={...resized,...invalid}
    assert.equal(validNotebook(doc),false)
  }
})
