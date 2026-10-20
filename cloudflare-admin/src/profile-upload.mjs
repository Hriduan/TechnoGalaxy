// Owner-only original-image intake. Originals are converted by the trusted build,
// never executed or used as browser image URLs. Article image validation is unchanged.
import {fail} from './security.mjs';
export const PROFILE_INPUT_LIMIT=12*1024*1024;
export function originalProfileUpload(input){
 if(!input||input.kind!=='original'||typeof input.data!=='string'||input.data.length>Math.ceil(PROFILE_INPUT_LIMIT/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(input.data))fail(400,'Invalid original profile image. Maximum 12 MB.');
 let bytes;try{bytes=Uint8Array.from(atob(input.data),c=>c.charCodeAt(0));}catch{fail(400,'Invalid image encoding.');}
 if(!bytes.length||bytes.length>PROFILE_INPUT_LIMIT)fail(400,'Choose a profile image no larger than 12 MB.');
 const text=(a,b)=>new TextDecoder('latin1').decode(bytes.slice(a,b));
 let extension=null;
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)extension='jpg';
 else if(text(1,4)==='PNG'&&bytes[0]===137)extension='png';
 else if(['GIF87a','GIF89a'].includes(text(0,6)))extension='gif';
 else if(text(0,4)==='RIFF'&&text(8,12)==='WEBP')extension='webp';
 else if(text(4,8)==='ftyp'){
  const size=(bytes[0]*16777216+bytes[1]*65536+bytes[2]*256+bytes[3]);
  if(size<16||size>bytes.length||size>4096)fail(400,'Invalid image container.');
  const brands=[text(8,12)];for(let i=16;i+4<=size;i+=4)brands.push(text(i,i+4));
  if(brands.some(x=>['avif','avis'].includes(x)))extension='avif';
  else if(brands.some(x=>['heic','heix','hevc','hevx','heim','heis','hevm','hevs','mif1','msf1'].includes(x)))extension='heic';
 }
 else if(['II*\0','MM\0*','II+\0','MM\0+'].includes(text(0,4)))extension='tiff';
 else if(text(0,2)==='BM')extension='bmp';
 else if(bytes[0]===0&&bytes[1]===0&&bytes[2]===1&&bytes[3]===0)extension='ico';
 else if(bytes[0]===0&&bytes[1]===0&&bytes[2]===1&&[0xba,0xb3].includes(bytes[3]))extension='mpeg';
 if(!extension)fail(400,'Unsupported or invalid image bytes. Use a valid JPEG, PNG, WebP, GIF, AVIF, HEIC/HEIF, TIFF, BMP, ICO or MPEG file. SVG is safely rasterized in the editor.');
 const alt=String(input.alt||'Author profile image').trim();if(!alt||alt.length>300||/[\x00-\x1f]/.test(alt))fail(400,'Invalid image alternative text.');
 return {data:input.data,extension,alt};
}
