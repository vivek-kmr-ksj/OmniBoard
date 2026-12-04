import test from 'node:test';
import assert from 'node:assert/strict';
import {compileExpression,derivative,integrate,matrixResult} from '../public/math.js';

const near=(actual,expected,tolerance=1e-7)=>assert.ok(Math.abs(actual-expected)<=tolerance,actual+' versus '+expected);
test('parser precedence, associativity, signed powers and radians',()=>{
  for (const [input,expected] of [['1+2*3',7],['2^3^2',512],['-2^2',-4],['(-2)^2',4],['2^-2',.25],['3-2-2',-1],['sin(pi/2)',1],['2.5e-2*x',.1],['ln(e)',1]]) near(compileExpression(input)(4),expected);
});
test('parser rejects incomplete terms, unknown names, implicit multiplication and out-of-grammar input',()=>{
  for (const input of ['', '3*','1 1','2x','sin x','()', 'cos(x', 'x)', 'process.exit()', 'Math.sin(x)','constructor(1)','1e999', 'a'.repeat(257)]) assert.throws(()=>compileExpression(input),input);
});
test('local slope, polynomial area, reversed intervals and numerical domain errors',()=>{
  near(derivative(compileExpression('x^3'),2),12);
  near(integrate(compileExpression('x^2'),-1,2),3);
  near(integrate(Math.sin,Math.PI,0),-2);
  assert.throws(()=>derivative(Math.abs,0),/disagree/);
  assert.throws(()=>integrate(x=>1/x,-1,1),/Undefined/);
});
test('matrix determinant, inverse and singular cases',()=>{
  const {determinant,inverse}=matrixResult([2,1,1,3]);assert.equal(determinant,5);
  inverse.forEach((n,i)=>near(n,[.6,-.2,-.2,.4][i]));
  assert.equal(matrixResult([1,2,2,4]).inverse,null);
  near(matrixResult([1e-10,0,0,1e-10]).inverse[0],1e10,.001);
  assert.throws(()=>matrixResult([NaN,2,3,4]));
});
