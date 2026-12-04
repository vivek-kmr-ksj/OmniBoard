import test from 'node:test'
import assert from 'node:assert/strict'
import {gravity,profiles} from '../public/glass-physics.js'
import {heatWater,vessel,dispense,transfer,volume} from '../public/chem-bench-model.js'
import {stations} from '../public/chem-stations.js'
test('Upright vessels retain liquid; tilting to either side gives symmetric overflow',()=>{
 for(const shape of Object.keys(profiles)){
  const level=gravity(shape,0);assert.equal(level.retained,1)
  assert.ok(level.surface(.9)<level.surface(.1))
  assert.ok(Math.abs(gravity(shape,65).retained-gravity(shape,-65).retained)<1e-9)
 }
 assert.ok(gravity('beaker',80).retained<.3)
})
test('Water absorbs sensible heat before vaporisation and conserves energy and mass',()=>{
 const v=vessel('Beaker (100 mL)');dispense(v,'water',40)
 heatWater(v,4.184*40*75);assert.ok(Math.abs(v.temperature-100)<1e-8);assert.equal(volume(v),40)
 assert.equal(heatWater(v,4514),2);assert.equal(volume(v),38)
 const receiver=vessel('Beaker (100 mL)');dispense(receiver,'water',10);transfer(v,receiver,10);assert.equal(receiver.temperature,62.5)
})
test('No gas without both reactants; gas yield follows limiting reagent',()=>{
 assert.equal(stations.fizz.solve({acid:0,bicarbonate:1})[1][1],0)
 assert.equal(stations.fizz.solve({acid:2,bicarbonate:1})[1][1],24.47)
})
