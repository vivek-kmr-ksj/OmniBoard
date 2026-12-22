import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileExpression} from '../public/math.js';
import {solveDifferential} from '../public/calculators.js';

test('scientific calculator evaluates in the selected units and reuses answers',()=>{
 const evaluate=(s,degrees,ans=0)=>compileExpression(s,['ans'],{degrees})({ans});
 assert.ok(Math.abs(evaluate('sin(30)',true)-.5)<1e-12);
 assert.equal(evaluate('sin(30)',false),Math.sin(30));
 assert.ok(Math.abs(evaluate('asin(0.5)+ans',true,12)-42)<1e-12);
 assert.equal(evaluate('sqrt(81)+log10(100)',false),11);
 assert.equal(evaluate('fact(5)*pct(25)',false),30);
});
test('differential calculator approximates growth in both directions',()=>{
 assert.ok(Math.abs(solveDifferential('y',0,1,1,.05).at(-1)[1]-Math.E)<2e-7);
 assert.ok(Math.abs(solveDifferential('y',1,Math.E,0,.05).at(-1)[1]-1)<2e-7);
 assert.throws(()=>solveDifferential('y',0,1,1,0),/positive step/);
});

test('scientific calculator supports multi-argument keypad functions',()=>{
  assert.equal(compileExpression('root(-27,3)')(0),-3);
  assert.equal(compileExpression('ncr(5,2)+npr(5,2)')(0),30);
  assert.equal(compileExpression('mean(2,4,6)')(0),4);
  assert.ok(Math.abs(compileExpression('stdev(2,4,6)')(0)-2)<1e-12);
  assert.throws(()=>compileExpression('root(27)'),/expects 2 arguments/);
});
