import {messages as M,UserError} from './messages.js';
import {initAnalytics,track} from './analytics.js';
function checkSize(width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1)
  throw new UserError(M.dimensions);
 if(width*height>40000000||Math.max(width,height)>16384)
  throw new UserError(M.limit);
}
const $=id=>document.getElementById(id);
const sides=['Obverse','Reverse'];
const photos=[{},{}];
let current=0,busy=false,mode='compare',zoom=1,x=0,y=0,drag;
const cards=sides.map((side,i)=>{
 const card=document.createElement('div');
 card.className='side';
 card.innerHTML='<button class="pick"><strong>'+side+'</strong><span class="placeholder">＋</span><img alt="" hidden><span class="filename"></span></button><button class="load"></button>';
 $('sides').append(card);
 card.querySelector('.pick').onclick=()=>{select(i);if(!photos[i].url)choose(i)};
 card.querySelector('.load').onclick=()=>choose(i);
 return card;
});
function select(i){current=i;mode='compare';resetZoom();render()}
function render(){
 const p=photos[current];
 cards.forEach((card,i)=>{
  card.querySelector('.pick').disabled=busy;
  const item=photos[i], img=card.querySelector('img');
  card.querySelector('.pick').setAttribute('aria-pressed',i===current);
  card.querySelector('.placeholder').hidden=!!item.url;
  img.hidden=!item.url;
  if(item.url)img.src=item.url;else img.removeAttribute('src');
  card.querySelector('.filename').textContent=item.name||'';
  const b=card.querySelector('.load');
  b.textContent=(item.url?'Replace ':'Choose ')+sides[i];
  b.disabled=busy;
 });
 $('title').textContent=sides[current];
 $('empty').hidden=!!p.url;
 $('empty').disabled=busy;
 $('dims').textContent=p.url?p.width+' × '+p.height:'';
 for(const [id,url] of [['original',p.url],['cutout',p.output]]){
  const img=$(id).querySelector('img');
  img.hidden=!url;
  if(url)img.src=url;else img.removeAttribute('src');
 }
 $('original').hidden=!!p.output&&mode==='result';
 $('cutout').hidden=$('swatches').hidden=!p.output;
 for(const id of ['compare','result']){
  $(id).disabled=!p.output;
  $(id).setAttribute('aria-pressed',mode===id);
 }
 $('remove').disabled=busy||!p.url||!!p.output;
 $('remove').textContent=p.processing?'Processing…':p.output?'Background Removed':'Remove Background';
 $('save').disabled=busy||!p.output;
 $('sample').disabled=$('reset').disabled=busy;
 renderFeedback(p);
 transform();
}
function renderFeedback(p){
 const kind=p.kind||'info';
 $('status').textContent=p.message||'';
 $('duration').textContent=p.duration||'';
 $('duration').classList.toggle('completed',!!p.output);
 $('status-line').dataset.kind=kind;
 $('status-icon').textContent={info:'ⓘ',success:'✓',warning:'⚠',error:'×'}[kind];
 $('status-line').hidden=!p.message&&!p.duration;
 $('warning-text').textContent=p.warning||'';
 $('warning-line').hidden=!p.warning;
 document.querySelector('progress').hidden=!p.processing;
 $('feedback').hidden=!p.processing&&!p.message&&!p.duration&&!p.warning;
}
function setImagesVisible(visible){
 $('coin-images').hidden=!visible;
 document.querySelector('.workspace').classList.toggle('images-hidden',!visible);
 $('toggle-images').setAttribute('aria-expanded',String(visible));
 $('toggle-images').textContent=visible?'Hide Coin Images':'Show Coin Images';
}
function setMenu(open,restoreFocus=false){
 $('tools-menu').hidden=!open;
 $('menu-toggle').setAttribute('aria-expanded',String(open));
 if(restoreFocus)$('menu-toggle').focus();
}
$('menu-toggle').onclick=()=>setMenu($('tools-menu').hidden);
$('tools-menu').addEventListener('click',event=>{
 if(event.target.closest('button:not(:disabled), a[href]'))setMenu(false,true);
},true);
document.addEventListener('pointerdown',event=>{
 if(!$('tools-menu').hidden&&!event.target.closest('.menu-shell'))setMenu(false);
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!$('tools-menu').hidden){event.preventDefault();setMenu(false,true)}
});
$('toggle-images').onclick=()=>setImagesVisible($('coin-images').hidden);
function discard(p){for(const url of [p.url,p.output])if(url)URL.revokeObjectURL(url)}
async function setPhoto(i,file,handle,isSample=false){
 const name=file.name;
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
  throw new UserError(M.unsupported);
 }
 const image=await createImageBitmap(file);
 const {width,height}=image;image.close();
 checkSize(width,height);
 discard(photos[i]);
 photos[i]={file,name,handle,url:URL.createObjectURL(file),width,height,
 warning:Math.min(width,height)<990?M.initialResolution:''};
 select(i);
 if(!isSample)track('image_imported',{image_format:file.type.split('/')[1]});
}
async function task(i,fn,fallback=M.importFailed){
 if(busy)return;
 busy=true;render();
 try{await fn()}catch(e){
  if(e.name!=='AbortError'){
   console.error(e);
   photos[i].message=e instanceof UserError?e.message:fallback;
   photos[i].kind='error';
  }
 }finally{busy=false;render()}
}
function choose(i){
 if(busy)return;
 select(i);
 if(!window.showOpenFilePicker){$('file').value='';$('file').click();return}
 task(i,async()=>{
  const [handle]=await showOpenFilePicker({types:[{description:'Images',accept:{'image/jpeg':['.jpg','.jpeg'],'image/png':['.png'],'image/webp':['.webp']}}]});
  await setPhoto(i,await handle.getFile(),handle);
 });
}
$('file').onchange=()=>{const i=current,file=$('file').files[0];if(file)task(i,()=>setPhoto(i,file))};
$('empty').onclick=()=>choose(current);
$('sample').onclick=()=>task(current,async()=>{
 if(photos.some(p=>p.url)&&!confirm(M.confirmSample))return;
 for(const side of sides){
  const name='guide-'+side.toLowerCase()+'.png';
  const response=await fetch('/'+name);
  if(!response.ok)throw new UserError(M.sampleUnavailable);
  // The Designer artwork is transparent. Give only the demo inputs a removable backdrop.
  const image=await createImageBitmap(await response.blob());
  const canvas=document.createElement('canvas');
  canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0);
  image.close();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw new UserError(M.sampleFailed);
  await setPhoto(sides.indexOf(side),new File([blob],name,{type:'image/png'}),undefined,true);
 }
 select(0);
 track('sample_images_loaded');
},M.sampleFailed);
$('reset').onclick=()=>{
 if(photos.some(p=>p.url)&&!confirm(M.confirmReset))return;
 photos.forEach(discard);photos.splice(0,2,{},{});$('file').value='';setImagesVisible(true);select(0);
};
$('remove').onclick=()=>{
 const i=current,p=photos[i];
 task(i,async()=>{
  const start=performance.now();
  track('background_removal_started');
  p.processing=true;p.duration='';p.warning='';p.kind='info';p.message=M.preparing;render();
  const stage=message=>{p.message=message;renderFeedback(p)};
  try{
   const {isolate}=await import('./mask.js');
   const result=await isolate(p,stage);
   p.output=URL.createObjectURL(result.blob);
   p.warning=[result.warning,result.resolutionWarning].filter(Boolean).join(' ');
   p.kind='success';p.message=M.review;
   track('background_removal_completed',{elapsed_ms:performance.now()-start});
   if(p.warning)track('background_removal_warning');
   if(current===i){mode='compare';resetZoom()}
  }catch(e){console.error(e);p.kind='error';p.message=e instanceof UserError?e.message:M.removalFailed;track('background_removal_failed',{elapsed_ms:performance.now()-start})}
  finally{
   p.processing=false;
   p.duration=(p.output?'Background removed in ':'Processing stopped after ')+((performance.now()-start)/1000).toFixed(1)+' seconds.';
  }
 });
};
$('save').onclick=()=>{
 const i=current,p=photos[i],name=p.name.replace(/\.[^.]+$/,'')+'_transparent.png';
 if(!window.showSaveFilePicker){
  const link=document.createElement('a');link.download=name;link.href=p.output;link.click();p.kind='success';p.message=M.download;renderFeedback(p);track('transparent_image_download_started');return;
 }
 task(i,async()=>{
  const handle=await showSaveFilePicker({suggestedName:name,...(p.handle?{startIn:p.handle}:{}),types:[{description:'Transparent PNG',accept:{'image/png':['.png']}}]});
  for(const original of photos)if(original.handle&&await handle.isSameEntry(original.handle))throw new UserError(M.overwrite);
  const stream=await handle.createWritable();
  await stream.write(await (await fetch(p.output)).blob());await stream.close();
  p.kind='success';p.message=M.saved;
  track('transparent_image_saved');
 },M.saveFailed);
};
function transform(){
 document.querySelectorAll('.pane img').forEach(img=>img.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')');
 $('views').classList.toggle('panning',zoom>1);
 $('zoom').textContent=Math.round(zoom*100)+'%';
 $('minus').disabled=zoom===1;$('plus').disabled=zoom>=8||!photos[current].url;
}
function resetZoom(){zoom=1;x=y=0;drag=null;transform()}
$('zoom').onclick=resetZoom;
$('plus').onclick=()=>{zoom=Math.min(8,zoom*1.5);transform()};
$('minus').onclick=()=>{zoom=Math.max(1,zoom/1.5);if(zoom<1.01)resetZoom();else{x/=1.5;y/=1.5;transform()}};
for(const id of ['compare','result'])$(id).onclick=()=>{mode=id;resetZoom();render()};
$('views').onpointerdown=e=>{
 if(zoom<=1||e.target.tagName!=='IMG')return;
 e.target.setPointerCapture(e.pointerId);drag=[e.clientX-x,e.clientY-y];
};
$('views').onpointermove=e=>{
 if(!drag)return;
 const bound=(value,length)=>Math.max(-length*(zoom-1)/2,Math.min(value,length*(zoom-1)/2));
 x=bound(e.clientX-drag[0],e.target.clientWidth);y=bound(e.clientY-drag[1],e.target.clientHeight);transform();
};
$('views').onlostpointercapture=()=>drag=null;
const swatches=[...$('swatches').querySelectorAll('button')];
for(const button of swatches)button.onclick=()=>{
 $('cutout').firstElementChild.className='pane '+button.className;
 swatches.forEach(b=>b.setAttribute('aria-pressed',b===button));
};
swatches[0].click();
$('help').onclick=()=>document.querySelector('dialog').showModal();
render();
initAnalytics();
