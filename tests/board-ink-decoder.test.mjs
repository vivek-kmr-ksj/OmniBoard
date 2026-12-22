import {test} from 'node:test'
import assert from 'node:assert/strict'
import {decodeInk,inkTensor,rankInk} from '../public/board-ink-decoder.js'

test('CTC decoding preserves the Unicode dictionary index and collapses repeats',()=>{
  const dictionary=['','क','த','A',' ']
  const frames=[1,1,0,2,3].flatMap(index=>dictionary.map((_,i)=>i===index?.99:.01))
  assert.equal(decodeInk(frames,[1,5,5],dictionary).text,'कதA')
  const {data,dimensions}=inkTensor(new Uint8Array([255,255,255,255]),1,1)
  assert.deepEqual(dimensions,[1,3,48,320])
  assert.equal(data[0],1)
  assert.equal(data[49],0)
})

test('Automatic script selection only replaces ink at sufficient confidence',()=>{
  const a={model:'hi',text:'नमस्ते',confidence:.96}
  const b={model:'ta',text:'தமிழ்',confidence:.72}
  assert.deepEqual(rankInk([a,b],'auto'),{text:'नमस्ते',choices:['नमस्ते','தமிழ்']})
  assert.equal(rankInk([a,{...b,confidence:.94}],'auto').text,'')
  assert.equal(rankInk([{...b,confidence:.98,text:'unrelated'}],'ta').choices.length,0)
})
