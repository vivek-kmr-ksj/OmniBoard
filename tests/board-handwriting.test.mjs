import {test} from 'node:test'
import assert from 'node:assert/strict'
import {handwritingRecognizer,teachWriting} from '../public/board-handwriting.js'

test('Local handwriting matches taught examples across scales without mixing languages',async t=>{
 const values=new Map()
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)
 }})
 t.after(()=> previous?Object.defineProperty(globalThis,'localStorage',previous):delete globalThis.localStorage)
 const writing=handwritingRecognizer()
 t.after(()=>writing.close())
 const example=[[[10,10],[22,29],[30,5]]]
 const resized=example.map(stroke=>stroke.map(([x,y])=>[x*4+12,y*4-5]))
 assert.ok(teachWriting(example,'hi','नमस्ते'))
 assert.ok(teachWriting(example,'ta','வணக்கம்'))
 assert.equal(await writing.recognize(resized,'hi'),'नमस्ते')
 assert.equal(await writing.recognize(resized,'ta'),'வணக்கம்')
 assert.equal(await writing.recognize(resized,'auto'),'')
 assert.equal(await writing.recognize([[[10,10],[10,35],[35,35]]],'en'),'L')
})
