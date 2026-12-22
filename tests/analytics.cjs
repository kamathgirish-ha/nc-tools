const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 process.env.NUMISMASK_ENV='staging';
 process.env.NUMISMASK_ANALYTICS_ENABLED='true';
 process.env.NUMISMASK_GA_MEASUREMENT_ID='G-TESTSTAGE1';
 const {consentEnvironment}=await import('../public/analytics-consent.js');
 assert.equal(consentEnvironment('app-staging.numiscanvas.com'),'staging');
 assert.equal(consentEnvironment('staging.numiscanvas.com'),'dev');
 assert.equal(consentEnvironment('app.numiscanvas.com'),'production');
 assert.equal(consentEnvironment('hotfix.numiscanvas.com'),'dev');
 const {execFileSync}=require('node:child_process');
  const configurationCases = [
  ['Staging enabled', 'staging', 'G-TESTSTAGE1', 'true', 'G-TESTSTAGE1'],
  ['Production enabled', 'production', 'G-TESTPROD01', 'true', 'G-TESTPROD01'],
  ['Alternative valid ID', 'staging', 'G-TESTOTHER1', 'true', 'G-TESTOTHER1'],
  ['Dev disabled', 'dev', 'G-TESTSTAGE1', 'true', ''],
  ['Unknown environment', 'unknown', 'G-TESTSTAGE1', 'true', ''],
  ['Missing environment', undefined, 'G-TESTSTAGE1', 'true', ''],
  ['Missing ID', 'staging', undefined, 'true', ''],
  ['Empty ID', 'staging', '', 'true', ''],
  ['Invalid prefix', 'staging', 'UA-12345678', 'true', ''],
  ['ID too short', 'staging', 'G-ABC', 'true', ''],
  ['ID too long', 'staging', 'G-123456789012345678901', 'true', ''],
  ['Invalid characters', 'staging', 'G-TEST!1234', 'true', ''],
  ['Whitespace trimmed', 'staging', ' G-TESTSTAGE1 ', 'true', 'G-TESTSTAGE1'],
  ['Staging explicitly disabled', 'staging', 'G-TESTSTAGE1', 'false', ''],
  ['Production explicitly disabled', 'production', 'G-TESTPROD01', 'false', ''],
  ['Missing enablement', 'staging', 'G-TESTSTAGE1', undefined, ''],
  ['Invalid enablement', 'staging', 'G-TESTSTAGE1', 'yes', '']
 ];

 for (const [name, env, id, enabled, expected] of configurationCases) {
  const testEnv = { ...process.env };

  delete testEnv.NUMISMASK_ENV;
  delete testEnv.NUMISMASK_GA_MEASUREMENT_ID;
  delete testEnv.NUMISMASK_ANALYTICS_ENABLED;

  if (env !== undefined)
   testEnv.NUMISMASK_ENV = env;

  if (id !== undefined)
   testEnv.NUMISMASK_GA_MEASUREMENT_ID = id;

  if (enabled !== undefined)
   testEnv.NUMISMASK_ANALYTICS_ENABLED = enabled;

  const html = execFileSync(
   process.execPath,
   [
    '--input-type=module',
    '-e',
    "import {respond} from './server.js'; console.log((await respond({method:'GET',url:'/'})).body)"
   ],
   { encoding: 'utf8', env: testEnv }
  );

  assert(
   html.includes('name="numismask-ga" content="' + expected + '"'),
   `Analytics configuration failed: ${name}`
  );

  console.log(`PASS: ${name}`);
 }
 const {respond}=await import('../server.js');const browser=await chromium.launch();
 try{
  const context=await browser.newContext({viewport:{width:390,height:844}});let google=0;
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname==='www.googletagmanager.com'){google++;return route.fulfill({contentType:'text/javascript',body:'window.mockGoogleLoaded=true'})}
   if(u.hostname==='app-staging.numiscanvas.com'||u.hostname==='app.numiscanvas.com')return route.fulfill({contentType:'text/html',body:'<h1>Consent test sibling</h1>'});
   if(u.hostname==='tools-staging.numiscanvas.com'||u.hostname==='127.0.0.1'){
    if(u.pathname==='/mask.js')return route.fulfill({contentType:'text/javascript',body:'export async function isolate(p){return {blob:p.file,warning:"Test warning"}}'});
    const r=await respond({method:'GET',url:u.pathname});return route.fulfill({status:r.status,headers:r.headers,body:r.body||''});
   }return route.abort();
  });
  const p=await context.newPage(),url='https://tools-staging.numiscanvas.com/';await p.goto(url);
  assert(await p.locator('#analytics-dialog').isVisible());assert.equal(google,0);
  await p.click('#reject-analytics');assert.equal(google,0);await p.reload();assert(await p.locator('#analytics-dialog').isHidden());
  await p.click('#menu-toggle');await p.click('#cookie-settings');await p.click('#accept-analytics');
  await p.waitForFunction(()=>!!document.querySelector('iframe[title="Optional analytics"]')?.contentWindow.mockGoogleLoaded);assert.equal(google,1);
  const sibling=await context.newPage();await sibling.goto('https://app-staging.numiscanvas.com/');assert.match(await sibling.evaluate(()=>document.cookie),/consent-v2-staging=accepted/);
  await p.click('#menu-toggle');await p.click('#sample');await p.waitForSelector('#remove:enabled');await p.locator('#file').setInputFiles('public/guide-obverse.png');await p.waitForFunction(()=>document.querySelector('.filename').textContent==='guide-obverse.png');await p.click('#remove');await p.waitForSelector('#save:enabled');
  const f=p.frame({url:url+'analytics-frame.html'});await f.waitForFunction(()=>dataLayer.some(a=>a[1]==='background_removal_completed'));
  const events=await f.evaluate(()=>dataLayer.map(a=>Array.from(a)).filter(a=>a[0]==='event'));
  assert(events.every(a=>a[2].product==='numismask'));assert(await f.evaluate(()=>dataLayer.some(a=>a[0]==='config'&&a[1]==='G-TESTSTAGE1'&&a[2].cookie_prefix==='numismask'&&a[2].page_title==='NumisMask')));assert(events.some(a=>a[1]==='sample_images_loaded'));assert(events.some(a=>a[1]==='background_removal_warning'));assert(events.some(a=>a[1]==='image_imported'&&a[2].image_format==='png'));assert(!JSON.stringify(events).includes('guide-obverse'));
  await sibling.evaluate(()=>{document.cookie='numiscanvas-analytics-consent-v2-staging=rejected; Domain=numiscanvas.com; Path=/; Secure; SameSite=Lax'});
  await p.waitForFunction(()=>!document.querySelector('iframe[title="Optional analytics"]'));assert(await p.locator('#save').isEnabled());
  await p.reload();assert.equal(google,1);assert(await p.locator('#analytics-dialog').isHidden());
  await sibling.goto('https://app.numiscanvas.com/');assert(!((await sibling.evaluate(()=>document.cookie)).includes('consent-v2-production=')));
  await p.goto('http://127.0.0.1:3003/');assert(await p.locator('#analytics-dialog').isHidden());assert.equal(google,1);
  await p.click('#menu-toggle');await p.click('#cookie-settings');assert(await p.locator('#accept-analytics').isHidden());
    const { analyticsConfig } =
   await import('../public/analytics-events.js');

  const browserCases = [
   ['Valid staging host', 'staging', 'G-TESTSTAGE1', 'tools-staging.numiscanvas.com', 'https:', true],
   ['Valid production host', 'production', 'G-TESTPROD01', 'tools.numiscanvas.com', 'https:', true],
   ['Incorrect hostname', 'staging', 'G-TESTSTAGE1', 'tools.numiscanvas.com', 'https:', false],
   ['Insecure HTTP', 'staging', 'G-TESTSTAGE1', 'tools-staging.numiscanvas.com', 'http:', false],
   ['Unknown hostname', 'staging', 'G-TESTSTAGE1', 'example.com', 'https:', false],
   ['Dev environment', 'dev', 'G-TESTSTAGE1', 'localhost', 'http:', false],
   ['Missing ID', 'staging', undefined, 'tools-staging.numiscanvas.com', 'https:', false],
   ['Invalid ID', 'staging', 'INVALID', 'tools-staging.numiscanvas.com', 'https:', false]
  ];

  const originalDocument =
   Object.getOwnPropertyDescriptor(globalThis, 'document');
  const originalLocation =
   Object.getOwnPropertyDescriptor(globalThis, 'location');

  try {
   for (const [name, env, id, hostname, protocol, expected] of browserCases) {
    Object.defineProperty(globalThis, 'document', {
     configurable: true,
     value: {
      querySelector(selector) {
       if (selector === 'meta[name=numismask-env]')
        return { content: env };
       if (selector === 'meta[name=numismask-ga]')
        return id === undefined ? null : { content: id };
       return null;
      }
     }
    });

    Object.defineProperty(globalThis, 'location', {
     configurable: true,
     value: { hostname, protocol }
    });

    assert.equal(
     Boolean(analyticsConfig()),
     expected,
     `Browser configuration failed: ${name}`
    );

    console.log(`PASS: ${name}`);
   }
  } finally {
   if (originalDocument)
    Object.defineProperty(globalThis, 'document', originalDocument);
   else
    delete globalThis.document;

   if (originalLocation)
    Object.defineProperty(globalThis, 'location', originalLocation);
   else
    delete globalThis.location;
  }
  console.log('PASS consent, sibling preference, isolated environment, event sanitization, withdrawal and Dev disabled');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
