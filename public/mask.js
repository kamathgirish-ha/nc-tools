import {segmentForeground} from './vendor/imgly.mjs';
const config={model:'isnet_fp16',device:'cpu',publicPath:new URL('/vendor/',location.href).href,output:{format:'image/x-rgba8'}};
export async function isolate({file,width,height}){
 const image=await createImageBitmap(file);
 const canvas=document.createElement('canvas');
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 try{
  // Only reduce the inference copy. Reapply the alpha mask at native size.
  const scale=Math.min(1,1536/Math.max(width,height));
  canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const input=await new Promise(resolve=>canvas.toBlob(resolve));
  const mask=new Uint8ClampedArray(await (await segmentForeground(input,config)).arrayBuffer());
  if(mask.length!==canvas.width*canvas.height*4)throw Error('Unexpected mask size');
  for(let i=3;i<mask.length;i+=4)if(mask[i]>=245)mask[i]=255;
  ctx.putImageData(new ImageData(mask,canvas.width,canvas.height),0,0);
  const alpha=await createImageBitmap(canvas);
  canvas.width=width;canvas.height=height;
  ctx.drawImage(image,0,0);
  ctx.globalCompositeOperation='destination-in';
  ctx.drawImage(alpha,0,0,width,height);alpha.close();
  let top=height,bottom=-1,left=width,right=-1,clear=false;
  for(let y=0;y<height;y+=128){
   const pixels=ctx.getImageData(0,y,width,Math.min(128,height-y)).data;
   for(let i=3;i<pixels.length;i+=4){
    if(pixels[i]<128){clear=true;continue}
    const pos=i>>2,col=pos%width,row=y+Math.floor(pos/width);
    top=Math.min(top,row);bottom=Math.max(bottom,row);left=Math.min(left,col);right=Math.max(right,col);
   }
  }
  if(bottom<0||!clear)throw Error('No clear mask');
  const size=Math.min(bottom-top+1,right-left+1);
  const message=size<280?'Coin may look soft on Free and 4K canvases.':size<990?'Coin may look soft on a 4K canvas.':'Inspect the rim before saving.';
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNG export failed');
  return {blob,message};
 }finally{image.close();canvas.width=canvas.height=0}
}
