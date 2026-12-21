const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
(async()=>{
 const {server}=await import('../server.js');
 const browser=await chromium.launch();
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const page=await browser.newPage();
  const origin='http://127.0.0.1:'+server.address().port;
  const fixture=process.env.HEIF_PHOTO;
  const name=fixture?path.basename(fixture):'Specimen.01.HEIC';
  const input=page.locator('#file');
  if(!fixture){
   // Exercise the adapter without needing an HEVC codec. No real HEIC decoding here.
   await page.route('**/vendor/libheif-bundle.mjs',route=>route.fulfill({
    contentType:'text/javascript',body:`
    export default {HeifDecoder:class{
     decode(bytes){
      if(bytes[0]!==42)return [];
      return [{get_width:()=>320,get_height:()=>480,display:(pixels,done)=>{
       pixels.data.fill(255);done(pixels);
      }}];
     }
    }}`
   }));
  }
  await page.goto(origin);
  page.setDefaultTimeout(10000);
  assert.match(await input.getAttribute('accept'),/\.heic,\.heif/);
  if(!fixture){
   await input.setInputFiles({name:'native.heif',mimeType:'image/heif',buffer:fs.readFileSync('public/guide-obverse.png')});
   await page.waitForFunction(()=>document.querySelector('.filename').textContent==='native.heif');
   assert.match(await page.textContent('#dims'),/1200 . 1200/);
  }
  await input.setInputFiles(fixture||{name,mimeType:'',buffer:Buffer.from([42])});
  await page.waitForFunction(n=>document.querySelector('.filename').textContent===n,name,{timeout:30000});
  const dims=await page.textContent('#dims');
  if(!fixture)assert.match(dims,/320 . 480/);
  console.log(fixture?'Real photo':'Simulated decoder',dims);
  const src=await page.getAttribute('#original img','src');
  await input.setInputFiles({name:'bad.heif',mimeType:'image/heif',buffer:Buffer.from([0])});
  await page.waitForFunction(()=>/cannot|could not|unavailable|invalid|unsupported|failed/i.test(document.querySelector('#status').textContent));
  assert.equal(await page.getAttribute('#original img','src'),src);
  assert.equal(await page.textContent('.side:first-child .filename'),name);
  if(fixture){
   await page.click('#remove');
   await page.waitForSelector('#save:enabled',{timeout:120000});
   await page.evaluate(()=>Object.defineProperty(window,'showSaveFilePicker',{value:undefined}));
   const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')]);
   assert.equal(download.suggestedFilename(),path.parse(name).name+'_transparent.png');
  }
  console.log('PASS');
 }finally{server.close();await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
