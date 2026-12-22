import test from 'node:test'
import assert from 'node:assert/strict'
import {modules,newExperiment,dispense,transfer,readings,cellVoltage} from '../public/chem-bench-model.js'
test('Dilution conserves salt across vessels and preserves contents on overflow',()=>{
 const {items:[a,b]}=newExperiment(modules[0],'Salt dilution');transfer(a,b,50)
 assert.equal(readings(b).salt,5);assert.equal(readings(a).total,0)
 const old=structuredClone(b);assert.throws(()=>dispense(b,'water',200));assert.deepEqual(b,old)
})
test('Stopcock drains aqueous layer; pouring from a beaker removes top layer first',()=>{
 const {items:[a,b]}=newExperiment(modules[1],'Oil and water');transfer(a,b,50)
 assert.equal(readings(b).water,45);assert.equal(readings(b).oil,5)
 transfer(b,a,5);assert.equal(readings(b).oil,0);assert.equal(readings(a).oil,25)
})
test('Neutralisation and cell readings reflect measured amounts and activity ratio',()=>{
 const {items:[a,b]}=newExperiment(modules[0],'Neutralisation');transfer(a,b,30)
 assert.equal(readings(b).pH,7);assert.ok(Math.abs(readings(b).salt-.2922)<1e-8);assert.equal(cellVoltage(1,1),1.10);assert.ok(cellVoltage(.1,1)>1.10)
})
test('Added salt follows the aqueous phase and conserves mass during separation',async()=>{
 const {addSalt}=await import('../public/chem-bench-model.js')
 const {items:[a,b]}=newExperiment(modules[1],'Oil and water');addSalt(a,.45)
 transfer(a,b,15);assert.ok(Math.abs(readings(a).salt-10)<1e-10);assert.ok(Math.abs(readings(b).salt-10)<1e-10)
 assert.ok(Math.abs(a.saltGrams+b.saltGrams-.45)<1e-10)
})
test('Five measurement stations calculate independent physical outcomes',async()=>{
 const {stations,makeStation}=await import('../public/chem-stations.js')
 const values=k=>stations[k].solve(makeStation(k).values).map(r=>r[1])
 assert.ok(Math.abs(values('chromatogram')[1]-4.08)<1e-9);assert.deepEqual(values('distribution'),[15,15,.3]);assert.equal(values('calorimetry')[0],35)
 assert.equal(values('absorbance')[0],.25);assert.equal(values('plating')[0],60)
})
test('Burette drains the lower phase and enforces nominal capacity',async()=>{
 const {vessel,volume}=await import('../public/chem-bench-model.js')
 const a=vessel('Burette (25 mL)'),b=vessel('Volumetric flask (100 mL)')
 dispense(a,'water',15);dispense(a,'oil',10);assert.throws(()=>dispense(a,'water',1));transfer(a,b,10);assert.equal(readings(b).oil,0);assert.equal(volume(a),15)
})
