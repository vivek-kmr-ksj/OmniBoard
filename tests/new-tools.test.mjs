import test from 'node:test'
import assert from 'node:assert/strict'
import {recognize} from '../public/smart-ink.js'
import {diagramObjects} from '../public/diagrams.js'
import {newNotebook,validNotebook} from '../public/board-model.js'
test('Smart ink preserves ambiguous marks and recognizes basic line and closed outlines',()=>{
  assert.equal(recognize([[0,0],[50,80],[80,-40],[100,20]]),null)
  assert.equal(recognize([[1,2],[51,3],[120,5]]).tool,'Line')
  assert.equal(recognize([[0,0],[50,0],[100,0],[100,50],[0,50],[0,0]]).tool,'Rectangle')
  const oval=Array.from({length:41},(_,i)=>[100*Math.cos(i*Math.PI/20),60*Math.sin(i*Math.PI/20)])
  assert.equal(recognize(oval).tool,'Ellipse')
})
for(const kind of ['Mind map','Timeline'])test(kind+' labels and connections survive notebook validation and reload',()=>{
  const doc=newNotebook(),items=diagramObjects(kind,['Energy','Light','Heat'],200,300)
  doc.pages[0].objects=items
  assert.deepEqual(items.filter(o=>o.kind==='text').map(o=>o.value),['Energy','Light','Heat'])
  assert.equal(new Set(items.map(o=>o.group)).size,1)
  assert.ok(validNotebook(JSON.parse(JSON.stringify(doc))))
})

test('Magic Pen fits a tilted rectangle drawn unevenly with an open seam',()=>{
  const angle=.46, vertices=[[90,0],[175,2],[176,86],[2,84],[0,0],[65,2]]
  const stroke=vertices.map(([x,y])=>[30+x*Math.cos(angle)-y*Math.sin(angle),60+x*Math.sin(angle)+y*Math.cos(angle)])
  const fit=recognize(stroke)
  assert.equal(fit?.tool,'Rectangle')
  assert.ok(Math.abs(fit.angle)>10)
})

test('Magic Pen preserves an open handwriting stroke with repeated turns',()=>{
  assert.equal(recognize([[0,50],[12,4],[18,44],[36,8],[39,42],[65,3],[72,40]]),null)
})
