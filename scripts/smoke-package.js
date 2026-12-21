import {execFileSync,spawn} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const directory=resolve('dist/numismask-preview-'+commit.slice(0,12));
const metadata=JSON.parse(readFileSync(resolve(directory,'build.json'),'utf8'));
assert.deepEqual(metadata,{commit,preview:true});
const listener=createServer();await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port;await new Promise(r=>listener.close(r));
const env={...process.env,PORT:String(port),NUMISMASK_ENV:'dev',NUMISMASK_ANALYTICS_ENABLED:'false'};
// Exercise the host-style require() entry point from a different working directory.
const child=spawn(process.execPath,['-e',`require(${JSON.stringify(resolve(directory,'server.js'))})`],{cwd:directory,env,stdio:'inherit'});
try{
 const base=`http://127.0.0.1:${port}`;let health;
 for(let i=0;i<50;i++){try{health=await (await fetch(base+'/health')).json();break}catch{await new Promise(r=>setTimeout(r,100))}}
 assert.deepEqual(health,{status:'ok',commit,build:commit.slice(0,12),environment:'dev'});
 for(const route of ['/','/licences.html','/brand.svg','/guide-obverse.png','/guide-reverse.png','/vendor/imgly.mjs','/vendor/resources.json','/vendor/iota-array-LICENSE.txt'])assert.equal((await fetch(base+route)).status,200,route);
 assert.match(await (await fetch(base+'/')).text(),new RegExp(commit.slice(0,12)));
 assert.match(await (await fetch(base+'/licences.html')).text(),new RegExp(commit));
 assert.equal((await fetch(base+'/build.json')).status,404);
 const invalid=spawn(process.execPath,[resolve(directory,'server.js')],{cwd:directory,env:{...env,NUMISMASK_ENV:'staging'},stdio:'ignore'});
 assert.equal(await new Promise(r=>invalid.once('exit',r)),1,'preview must refuse Staging');
 console.log('PASS packaged startup, exact source link, asset delivery, health and preview deployment block');
}finally{child.kill();await new Promise(r=>child.once('exit',r))}
