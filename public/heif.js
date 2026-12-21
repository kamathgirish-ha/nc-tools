export function checkSize(width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1)
  throw Error('Invalid photo dimensions.');
 if(width*height>40000000||Math.max(width,height)>16384)
  throw Error('This Dev build supports up to 40 MP and 16,384 px per edge. Try a smaller copy.');
}

async function fallback(file){
 let libheif;
 try{
  ({default:libheif}=await import('./vendor/libheif-bundle.mjs'));
 }catch{
  throw Error('HEIC decoding is unavailable in this browser. Choose a JPEG or PNG copy.');
 }
 const decoder=new libheif.HeifDecoder();
 let images;
 try{
  images=decoder.decode(new Uint8Array(await file.arrayBuffer()));
  const image=images?.find(item=>item.is_primary?.())||images?.[0];
  if(!image)throw Error('Cannot read this HEIC/HEIF photo. Try exporting it as PNG.');
  const w=image.get_width(),h=image.get_height();
  checkSize(w,h);
  const pixels=new ImageData(w,h);
  await new Promise((resolve,reject)=>image.display(pixels,result=>{
   if(result)resolve();
   else reject(Error('Unsupported HEIF image. Try a JPEG or PNG copy.'));
  }));
  return pixels;
 }finally{
  for(const image of images||[])image.free?.();
  decoder.free?.();
 }
}

export async function prepareHeif(file){
 // Normalise once so preview and masking use the same, orientation-corrected pixels.
 const native=await createImageBitmap(file,{imageOrientation:'from-image'}).catch(()=>null);
 const canvas=document.createElement('canvas');
 try{
  const source=native||await fallback(file);
  checkSize(source.width,source.height);
  canvas.width=source.width;canvas.height=source.height;
  const ctx=canvas.getContext('2d');
  if(native)ctx.drawImage(native,0,0);
  else ctx.putImageData(source,0,0);
  const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!png)throw Error('Could not prepare this HEIF photo. Try a smaller copy.');
  return png;
 }finally{
  native?.close();
  canvas.width=canvas.height=0;
 }
}
