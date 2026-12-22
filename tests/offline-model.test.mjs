import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateGLB} from '../public/offline-model.js';

function glb(fields){
 const scene=Buffer.from(JSON.stringify({asset:{version:'2.0'},meshes:[{}],...fields}));
 const length=Math.ceil(scene.length/4)*4;
 const bytes=Buffer.alloc(20+length,32);
 for(const [index,value] of [0x46546c67,2,bytes.length,length,0x4e4f534a].entries())bytes.writeUInt32LE(value,index*4);
 scene.copy(bytes,20);
 return new Blob([bytes]);
}

test('Offline model accepts bundled GLB and rejects external or unsupported assets',async()=>{
 const fixture=await readFile(new URL('../public/models/stanford-bunny.glb',import.meta.url));
 const verified=await validateGLB(new Blob([fixture]));
 assert.equal(verified.type,'model/gltf-binary');
 assert.equal(verified.size,fixture.length);
 await assert.rejects(validateGLB(new Blob(['invalid'])),/GLB/);
 await assert.rejects(validateGLB(glb({images:[{uri:'https://example.com/texture.png'}]})),/embedded/);
 await assert.rejects(validateGLB(glb({extensionsUsed:['EXT_meshopt_compression']})),/uncompressed/);
});
