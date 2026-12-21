const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 try{
 const page=await browser.newPage({viewport:{width:1360,height:850}});
 const {server}=await import('../server.js');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 server.unref();
 const origin='http://127.0.0.1:'+server.address().port;
 const unexpected=[];
 page.on('request',r=>{if(!r.url().startsWith(origin+'/')&&!r.url().startsWith('blob:')||r.method()!=='GET')unexpected.push(r.url())});
 page.on('pageerror',e=>console.log('Page error',e.message));
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))});
 page.on('response',r=>{if(!r.ok())console.log(r.status(),r.url())});
 await page.goto(origin);
 assert.match(await page.locator('footer span').textContent(),/[0-9a-f]{12}/);
 const click=s=>page.locator(s).click({timeout:4000});
 assert(await page.evaluate(async()=>{
  const {assessMask}=await import('/mask.js');
  for(const kept of [0,1000]){
   try{assessMask(kept,1000,false);return false}catch(e){if(e.message!=='Unable to distinguish the coin from its background. Please try an image with greater contrast.')throw e}
  }
  return [assessMask(5,1000,false),assessMask(990,1000,false),assessMask(500,1000,true)].every(Boolean)&&!assessMask(500,1000,false);
 }));
 assert.equal(await page.textContent('h1'),'NumisMask');
 assert.equal(await page.title(),'NumisMask · NumisCanvas');
 assert(await page.evaluate(async()=>{
  const title=getComputedStyle(document.querySelector('h1'));
  const fonts=await document.fonts.load('32px "Yatra One"');
  return fonts.length===1 && fonts[0].status==='loaded' && title.fontFamily.includes('Yatra One')
   && getComputedStyle(document.querySelector('#remove')).fontFamily.startsWith('Arial');
 }));
 assert.equal(await page.textContent('aside h2'),'Coin Images');
 await page.evaluate(()=>{
  window.stages=[];
  new MutationObserver(()=>window.stages.push(document.querySelector('#status').textContent)).observe(document.querySelector('#status'),{childList:true,subtree:true});
 });
 await click('#menu-toggle');
 assert(await page.locator('#tools-menu').isVisible());
 await page.keyboard.press('Escape');
 assert(await page.locator('#tools-menu').isHidden());
 assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'false');
 await click('#menu-toggle');await click('#sample');
 await page.waitForSelector('#original img:visible');
 await page.screenshot({path:'test-results/before.jpg'});
 for(const side of ['obverse','reverse']){
  if(side==='reverse'){
   await page.evaluate(async()=>{
    const blob=await (await fetch(document.querySelector('.side:nth-child(2) img').src)).blob();
    window.source={getFile:async()=>new File([blob],'coin.R.png',{type:'image/png'})};
    window.showOpenFilePicker=async()=>[window.source];
    window.showSaveFilePicker=async options=>{
     window.folderOK=options.startIn===window.source;
     return {name:options.suggestedName,isSameEntry:async()=>false,createWritable:async()=>({
      write:async blob=>window.format=blob.type,close:async()=>window.saved=options.suggestedName
     })};
    };
   });
   await click('.side:nth-child(2) .load');
   await page.waitForFunction(()=>document.querySelector('.side:nth-child(2) .filename').textContent==='coin.R.png');
  }
  await click('#remove');
  assert(await page.locator('progress').isVisible());
  await page.waitForFunction(()=>!document.querySelector('#save').disabled||document.querySelector('#status-line').dataset.kind==='error',null,{timeout:120000});
  assert(await page.locator('progress').isHidden());
  const duration=await page.textContent('#duration');
  assert.match(duration,/Background removed in [0-9]+[.][0-9] seconds[.]/);
  assert.equal(await page.locator('#status-line').getAttribute('data-kind'),'success');
  assert.equal(await page.textContent('#status'),'Please review the result before saving.');
  console.log(duration);
  if(side==='obverse'){
   assert(await page.locator('footer a').evaluateAll(links=>links.length===3&&links.every(a=>a.target==='_blank'&&a.relList.contains('noopener'))));
   const [popup]=await Promise.all([page.waitForEvent('popup',{timeout:5000}),click('a[href="/LICENSE.txt"]')]);
   await popup.close();
   assert.equal(await page.textContent('#duration'),duration);
   const commit=require('node:child_process').execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
   assert.equal(await page.locator('footer a').first().getAttribute('href'),'https://github.com/kamathgirish-ha/nc-tools/tree/'+commit);
   await click('#menu-toggle');
   const [licences]=await Promise.all([page.waitForEvent('popup',{timeout:5000}),click('#tools-menu a[href="/licences.html"]')]);
   await licences.waitForLoadState();
   assert.equal(await licences.locator('a[href*="/tree/"]').getAttribute('href'),'https://github.com/kamathgirish-ha/nc-tools/tree/'+commit);
   for(const path of await licences.locator('a[href^="/"]').evaluateAll(links=>links.map(a=>a.getAttribute('href')))){
    assert.equal((await licences.request.get(origin+path)).status(),200,path);
   }
   await licences.close();
   assert.equal(await page.textContent('#duration'),duration);
   assert(await page.locator('#save').isEnabled());
   const stages=await page.evaluate(()=>window.stages);
   assert(stages.includes('Loading the background removal engine…'));
   assert(stages.includes('Removing the background from your image…'));
  }
  console.log(side,await page.locator('#status').textContent());
  assert(await page.locator('#save').isEnabled());
  await page.locator('#cutout img').evaluate(img=>img.decode());
  const check=await page.evaluate(()=>{
   const [a,b]=document.querySelectorAll('.pane img');
   function data(img){
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
    const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return ctx.getImageData(0,0,c.width,c.height).data;
   }
   const original=data(a),result=data(b);let changed=0,opaque=0,clear=0;
   for(let i=3;i<result.length;i+=4){
    if(result[i]===0)clear++;
    if(result[i]!==255)continue;
    opaque++;
    if([1,2,3].some(n=>original[i-n]!==result[i-n]))changed++;
   }
   return {changed,opaque,clear,width:a.naturalWidth,height:a.naturalHeight,same:a.naturalWidth===b.naturalWidth&&a.naturalHeight===b.naturalHeight};
  });
  console.log(check);assert(check.width===1200&&check.height===1200&&check.same&&check.clear&&check.opaque&&!check.changed);
  await page.screenshot({path:'test-results/'+side+'.jpg',fullPage:true});
  await click('#plus');await click('#zoom');await click('#result');await click('#swatches .white');await click('#compare');
  if(side==='reverse'){
   await click('#save');
   await page.waitForFunction(()=>window.saved,null,{timeout:4000});
   assert.deepEqual(await page.evaluate(()=>[window.folderOK,window.format,window.saved]),[true,'image/png','coin.R_transparent.png']);
   assert.equal(await page.textContent('#status'),'Image saved successfully.');
   await page.evaluate(()=>{window.originalSavePicker=window.showSaveFilePicker;window.showSaveFilePicker=async()=>{throw new DOMException('Denied','NotAllowedError')}});
   await click('#save');
   await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Unable to save the image.'));
   assert.equal(await page.locator('#status-line').getAttribute('data-kind'),'error');
   assert(await page.locator('#save').isEnabled());
   await page.evaluate(()=>window.showSaveFilePicker=window.originalSavePicker);
   await click('#save');
   await page.waitForFunction(()=>document.querySelector('#status').textContent==='Image saved successfully.');
   continue;
  }
  await page.evaluate(()=>Object.defineProperty(window,'showSaveFilePicker',{value:undefined,configurable:true}));
  const [download]=await Promise.all([page.waitForEvent('download',{timeout:4000}),click('#save')]);
  assert.equal(download.suggestedFilename(),'guide-'+side+'_transparent.png');
  assert.equal(await page.textContent('#status'),'Your transparent PNG download has started.');
 }
 // Check the processed comparison, including laptop height and wide monitors.
 for(const [width,height] of [[320,568],[390,844],[768,1024],[844,390],[1024,768],[1280,720],[1366,768],[1920,1080],[2560,1440]]){
  await page.setViewportSize({width,height});
  const layout=await page.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect();
   return {width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,
    workspace:rect('.workspace').width,preview:rect('#cutout .pane').height,
    stacked:rect('section').top>=rect('aside').bottom};
  });
  assert(layout.width<=width && layout.stacked===(width<=800),JSON.stringify(layout));
  if(width>=1024){
   assert(layout.height<=height+1 && layout.workspace>=width*.94,JSON.stringify(layout));
   assert(layout.preview>=height*.44,JSON.stringify(layout));
  }
 }
 await page.setViewportSize({width:1366,height:768});
 const normalWidth=await page.locator('#views').evaluate(el=>el.clientWidth);
 await click('#menu-toggle');await click('#toggle-images');
 assert(await page.locator('#coin-images').isHidden());
 assert((await page.locator('#views').evaluate(el=>el.clientWidth))>normalWidth);
 assert(await page.locator('#save').isEnabled());
 await page.screenshot({path:'test-results/expanded.jpg'});
 await click('#menu-toggle');await click('#toggle-images');
 assert(await page.locator('#coin-images').isVisible());
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'test-results/mobile.jpg',fullPage:true});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.locator('#file').setInputFiles('public/guide-reverse.png');
 await page.waitForFunction(()=>document.querySelector('#save').disabled&&!document.querySelector('#remove').disabled);
 for(const [name,mimeType] of [['coin.heic','image/heic'],['coin.heif','image/heif'],['coin.dng','image/x-adobe-dng']]){
  await page.locator('#file').setInputFiles({name,mimeType,buffer:Buffer.from([0])});
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Please select a JPEG, PNG or WebP image.'));
  assert(await page.locator('#remove').isEnabled());
  assert.equal(await page.locator('.side:nth-child(2) .filename').textContent(),'guide-reverse.png');
 }
 assert.equal(await page.locator('#status-line').getAttribute('data-kind'),'error');
 const tiny=await page.evaluate(async()=>{
  const c=document.createElement('canvas');c.width=c.height=64;
  return Array.from(new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer()));
 });
 await page.locator('#file').setInputFiles({name:'tiny.png',mimeType:'image/png',buffer:Buffer.from(tiny)});
 await page.waitForFunction(()=>document.querySelector('#warning-text').textContent.includes('insufficient resolution'));
 assert(await page.locator('#warning-line').isVisible());
 assert(await page.locator('#remove').isEnabled());
 await click('.side:first-child .pick');assert(await page.locator('#save').isEnabled());
 page.on('dialog',dialog=>dialog.accept());await click('#menu-toggle');await click('#reset');assert(await page.locator('#empty').isVisible());
 assert.deepEqual(unexpected,[]);console.log('PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
