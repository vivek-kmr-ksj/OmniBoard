import { test } from 'node:test'
import assert from 'node:assert/strict'
import { eraseInk, newNotebook, newPage, shapePath, shapes, validNotebook, worldBounds } from '../public/board-model.js'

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
