const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const {server}=await import('../server.js');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));server.unref();
 const browser=await chromium.launch();
 const origin='http://127.0.0.1:'+server.address().port;
 try{
  const p=await browser.newPage({viewport:{width:1024,height:768}});
  await p.route('**/mask.js',route=>route.fulfill({contentType:'text/javascript',body:`
   import {messages as M,UserError} from './messages.js';
   let attempts=0;
   export async function isolate(p,stage){
    attempts++;
    stage(M.removing);
    if(attempts===1)throw new UserError(M.unclear);
    if(attempts===2)throw Error('Internal runtime error');
    return {blob:p.file,warning:M.edge,resolutionWarning:''};
   }`}));
  await p.goto(origin);
  const read=selector=>p.locator(selector).textContent();
  const status=async(text,kind)=>{
   await p.waitForFunction(text=>document.querySelector('#status').textContent===text,text);
   assert.equal(await p.locator('#status-line').getAttribute('data-kind'),kind);
  };
  await p.route('**/guide-obverse.png',route=>route.fulfill({status:404,body:''}));
  await p.click('#menu-toggle');await p.click('#sample');
  await status('The sample images are currently unavailable. Please try again later.','error');
  await p.unroute('**/guide-obverse.png');
  await p.click('#menu-toggle');await p.click('#sample');
  await p.waitForSelector('#remove:enabled');
  await p.click('#remove');
  await status('Unable to distinguish the coin from its background. Please try an image with greater contrast.','error');
  assert(await p.locator('#save').isDisabled());
  assert.match(await read('#duration'),/^Processing stopped after /);
  await p.click('#remove');
  await status('Unable to remove the background. Please try an image of a single loose coin against a contrasting background.','error');
  assert(await p.locator('#save').isDisabled());
  await p.click('#remove');
  await status('Please review the result before saving.','success');
  assert.equal(await read('#warning-text'),'The detected subject reaches the edge of the image. Check that the entire coin is visible.');
  assert(await p.locator('#save').isEnabled());
  await p.screenshot({path:'test-results/status-warning.jpg',fullPage:true});
  await p.locator('#file').setInputFiles({name:'broken.png',mimeType:'image/png',buffer:Buffer.from([0])});
  await status('Unable to process this image. Please try another image.','error');
  assert(await p.locator('#save').isEnabled());
  await p.evaluate(()=>Object.defineProperty(window,'createImageBitmap',{value:async()=>({width:10000,height:10000,close(){}}),configurable:true}));
  await p.locator('#file').setInputFiles('public/guide-obverse.png');
  await status('This image exceeds the supported limit of 40 megapixels or 16,384 pixels per side. Please select a smaller image.','error');
  assert(await p.locator('#save').isEnabled());
  await p.screenshot({path:'test-results/status-error.jpg',fullPage:true});
  await p.click('#menu-toggle');await p.click('#help');
  assert((await read('dialog:not(#analytics-dialog)')).includes('Coins in slabs or capsules are currently unsupported.'));
  console.log('PASS (simulated mask results and import errors)');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
