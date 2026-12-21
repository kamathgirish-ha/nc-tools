import {mkdirSync,copyFileSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const root=process.argv[2], brand=process.argv[3];
if(!root||!brand) throw Error('Supply IMG.LY resource directory and local Designer public directory');
const dest='public/vendor/';
mkdirSync(dest,{recursive:true});
const sdk=process.argv[4]||'node_modules/@imgly/background-removal';
const ort=process.argv[5]||'node_modules/onnxruntime-web';
for(const [path,version] of [[sdk,'1.7.0'],[ort,'1.21.0']]){
 if(JSON.parse(readFileSync(join(path,'package.json'))).version!==version) throw Error('Unexpected package version');
}
for(const [from,to] of [['dist/index.mjs','imgly.mjs'],['LICENSE.md','LICENSE.md'],['ThirdPartyLicenses.json','ThirdPartyLicenses.json']]) copyFileSync(join(sdk,from),dest+to);
copyFileSync(join(ort,'dist/ort.min.mjs'),dest+'ort.mjs');
// Preserve the source maps with their embedded original sources.
copyFileSync(join(sdk,'dist/index.mjs.map'),dest+'index.mjs.map');
copyFileSync(join(ort,'dist/ort.min.mjs.map'),dest+'ort.min.mjs.map');
for(const name of readdirSync('licensing').filter(name=>name.endsWith('.txt'))) writeFileSync(dest+name,readFileSync(join('licensing',name),'utf8').replace(/\r\n/g,'\n'));
const resources=JSON.parse(readFileSync(join(root,'resources.json')));
const pinned=JSON.parse(readFileSync('build-inputs/resources.json'));
const manifest={};
for(const key of ['/models/isnet_fp16']){
 const entry=resources[key];
 if(JSON.stringify(entry)!==JSON.stringify(pinned[key]))throw Error('Unexpected resource manifest entry '+key);
 for(const {name,hash} of entry.chunks){
  const data=readFileSync(join(root,name));
  if(!/^[a-f0-9]{64}$/.test(name)||hash!==name||createHash('sha256').update(data).digest('hex')!==hash) throw Error('Invalid asset '+name);
  writeFileSync(dest+name,data);
 }
 manifest[key]=entry;
}
// The data package declares a development build of ORT. Use the stable WASM
// and loader from the same verified npm archive as ort.min.mjs instead.
for(const file of ['ort-wasm-simd-threaded.wasm','ort-wasm-simd-threaded.mjs']){
 const key='/onnxruntime-web/'+file,entry=pinned[key];
 const data=readFileSync(join(ort,'dist',file));
 if(data.length!==entry.size)throw Error('Unexpected runtime size '+file);
 let end=0;
 for(const {name,hash,offsets:[start,stop]} of entry.chunks){
  if(start!==end||stop<=start||stop>data.length||name!==hash||!/^[a-f0-9]{64}$/.test(hash))throw Error('Invalid runtime chunk');
  const part=data.subarray(start,stop);if(createHash('sha256').update(part).digest('hex')!==hash)throw Error('Runtime SHA256 mismatch '+file);
  writeFileSync(dest+name,part);end=stop;
 }
 if(end!==data.length)throw Error('Incomplete runtime manifest '+file);
 manifest[key]=entry;
}
writeFileSync(dest+'resources.json',JSON.stringify(manifest));
writeFileSync('public/LICENSE.txt',readFileSync('LICENSE','utf8').replace(/\r\n/g,'\n'));
copyFileSync(join(brand,'numiscanvas-logo.svg'),'public/brand.svg');
for(const side of ['obverse','reverse']) copyFileSync(join(brand,'numiscanvas-dummy-'+side+'-1200px.png'),'public/guide-'+side+'.png');
