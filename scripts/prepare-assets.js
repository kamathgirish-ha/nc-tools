import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';

// These are prebuilt browser bundles, not Node server dependencies. Verify the
// exact original archives and every served model/runtime chunk independently.
const inputs=[
 ['imgly-background-removal-1.7.0.tgz','https://registry.npmjs.org/@imgly/background-removal/-/background-removal-1.7.0.tgz','0e7b6813978296b23bb9c5fa3d86a8f8e618b88174e08d6c61f230b0e18d13e6','sdk'],
 ['onnxruntime-web-1.21.0.tgz','https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-1.21.0.tgz','9c6b3e0955aa8bc61b69f62873bb3bdb021010a6d1550b6a638a74af353f445c','ort'],
];
const hash=data=>createHash('sha256').update(data).digest('hex');
mkdirSync('dist',{recursive:true});const work=mkdtempSync(resolve('dist/inputs-'));
const local=process.argv[2]&&resolve(process.argv[2]);
if(process.argv.length>3)throw Error('Usage: npm run assets -- [local verified archive/resource directory]');
async function download(url){const response=await fetch(url,{signal:AbortSignal.timeout(180000)});if(!response.ok)throw Error('Download failed: '+response.status+' '+url);return Buffer.from(await response.arrayBuffer())}
for(const [name,url,sha,folder] of inputs){
 const bytes=local?readFileSync(join(local,name)):await download(url);
 if(hash(bytes)!==sha)throw Error('Archive SHA256 mismatch: '+name);
 const archive=join(work,name),dir=join(work,folder);writeFileSync(archive,bytes);mkdirSync(dir);
 execFileSync('tar',['-xzf',archive,'-C',dir],{stdio:'inherit'});
}
let resourceDir=local;
if(!resourceDir){
 const archive=join(work,'resources.tgz');writeFileSync(archive,await download('https://staticimgly.com/@imgly/background-removal-data/1.7.0/package.tgz'));
 // Extract only the explicitly pinned resource entries, not arbitrary siblings.
 const manifest=JSON.parse(readFileSync('build-inputs/resources.json'));
 const paths=['resources.json',...new Set(Object.values(manifest).flatMap(x=>x.chunks.map(c=>c.name)))];
 const dir=join(work,'resources');mkdirSync(dir);
 const members=execFileSync('tar',['-tzf',archive],{encoding:'utf8'}).split(/\r?\n/);
 const prefix=['package/dist/','package/',''].find(p=>paths.every(name=>members.includes(p+name)));
 if(prefix===undefined)throw Error('Unexpected IMG.LY resource archive layout');
 execFileSync('tar',['-xzf',archive,'-C',dir,...paths.map(x=>prefix+x)],{stdio:'inherit'});resourceDir=join(dir,prefix);
}
execFileSync(process.execPath,['assets.js',resourceDir,'build-inputs',join(work,'sdk/package'),join(work,'ort/package')],{stdio:'inherit'});
