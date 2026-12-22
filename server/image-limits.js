import sharp from 'sharp';
import {fail} from './core.js';

sharp.cache(false);
sharp.block({operation:['VipsForeignLoad']});
sharp.unblock({operation:['VipsForeignLoadJpegBuffer','VipsForeignLoadPngBuffer']});

const formats={
 jpeg:{bytes:90000,edge:512,pixels:512**2,magic:'ffd8ff'},
 png:{bytes:2250000,edge:6144,pixels:16000000,magic:'89504e470d0a1a0a'}
};
let active=0;

function decodeBase64(value,max){
 if(typeof value!=='string'||value.length>Math.ceil(max/3)*4||value.length%4||
  !/^[A-Za-z0-9+/]+={0,2}$/.test(value))return null;
 const bytes=Buffer.from(value,'base64');
 return bytes.length<=max&&bytes.toString('base64')===value?bytes:null;
}

async function normalize(value,format){
 const {bytes:maxBytes,edge,pixels,magic}=formats[format];
 const bytes=decodeBase64(value,maxBytes);
 if(!bytes||bytes.subarray(0,magic.length/2).toString('hex')!==magic)return null;
 if(active>=2)fail(503,'Image processing is busy. Please try again.');
 active++;
 try{
  const image=sharp(bytes,{failOn:'warning',limitInputPixels:pixels,limitInputChannels:4});
  const {format:actual,width,height,pages}=await image.metadata();
  if(actual!==format||!width||!height||width>edge||height>edge||width*height>pixels||(pages||1)>1)return null;
  // Re-encode pixel data without copying the source image metadata.
  const output=await (format==='jpeg'?image.jpeg({quality:80}):image.png({compressionLevel:6})).toBuffer();
  return output.length<=maxBytes?output:null;
 }catch{return null;}
 finally{active--;}
}

export const jpegPhoto=value=>normalize(value,'jpeg');
export const pngSnapshot=value=>normalize(value,'png');
