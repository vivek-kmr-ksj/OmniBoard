import {test} from 'node:test';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {scryptSync} from 'node:crypto';
import {mkdtemp,rm,stat} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {openDB,credential,legacyCredential} from '../server/core.js';
import {jpegPhoto,pngSnapshot} from '../server/image-limits.js';

test('scrypt version is explicit and older password hashes still verify',async()=>{
 const password='example-security-check',salt='temporary-test-salt';
 const old=salt+'.'+scryptSync(password,salt,64).toString('hex');
 assert.equal(legacyCredential(old),true);
 assert.equal(await credential(password,old),true);
 const current=await credential(password);
 assert.equal(legacyCredential(current),false);
 assert.equal(await credential(password,current),true);
 assert.equal(await credential('different password',current),false);
});

test('image uploads are decoded fully and re-encoded without metadata',async()=>{
 const markerOnly=Buffer.from([255,216,255,217]).toString('base64');
 assert.equal(await jpegPhoto(markerOnly),null);
 const input=sharp({create:{width:16,height:8,channels:3,background:'#25777e'}});
 const jpeg=await input.clone().withMetadata({orientation:1}).jpeg().toBuffer();
 const cleanJpeg=await jpegPhoto(jpeg.toString('base64'));
 assert.ok(cleanJpeg);
 assert.equal((await sharp(cleanJpeg).metadata()).orientation,undefined);
 const png=await input.clone().withMetadata().png().toBuffer();
 const cleanPng=await pngSnapshot(png.toString('base64'));
 assert.ok(cleanPng);
 const decoded=await sharp(cleanPng).metadata();
 assert.equal(decoded.width,16);
 assert.equal(decoded.height,8);
 assert.equal(decoded.exif,undefined);
 assert.equal(await pngSnapshot(jpeg.toString('base64')),null);
 assert.equal(await pngSnapshot(png.subarray(0,-15).toString('base64')),null);
 const oversized=Buffer.from(png);
 oversized.writeUInt32BE(100000,16);
 assert.equal(await pngSnapshot(oversized.toString('base64')),null);
 const corrupt=Buffer.from(png),idat=corrupt.indexOf('IDAT');
 corrupt[idat+4]^=255;
 assert.equal(await pngSnapshot(corrupt.toString('base64')),null);
});

test('workspace backup preserves data and its original database remains untouched',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'omni-backup-'));
 try{
  const db=openDB(path.join(dir,'workspace.sqlite'));
  db.prepare('INSERT INTO institutions VALUES(?,?)').run('demo-school','Backup school');
  const target=path.join(dir,'restored.sqlite');
  try{
   execFileSync(process.execPath,['tools/backup-workspace.mjs',target],{env:{...process.env,DATA_DIR:dir}});
   assert.equal((await stat(target)).mode&0o777,0o600);
   const restored=openDB(target);
   try{assert.equal(restored.prepare('SELECT name FROM institutions WHERE id=?').get('demo-school').name,'Backup school');}
   finally{restored.close();}
   assert.equal(db.prepare('SELECT count(*) AS total FROM institutions').get().total,1);
  }finally{db.close();}
 }finally{await rm(dir,{recursive:true,force:true});}
});
