import {readFileSync,copyFileSync,mkdirSync} from 'node:fs';
const root=new URL('./node_modules/libheif-js/',import.meta.url);
const dest=new URL('../public/vendor/',import.meta.url);
const info=JSON.parse(readFileSync(new URL('package.json',root)));
if(info.version!=='1.23.7')throw Error('Unexpected libheif-js version');
const license=readFileSync(new URL('LICENSE',root),'utf8');
if(!license.includes('GNU LESSER GENERAL PUBLIC LICENSE'))
 throw Error('Check the LGPLv3 notices before installing the decoder.');
mkdirSync(dest,{recursive:true});
copyFileSync(new URL('LICENSE',root),new URL('heif-license.txt',dest));
copyFileSync(new URL('libheif-wasm/libheif-bundle.mjs',root),new URL('libheif-bundle.mjs',dest));
console.log('Installed local HEIF decoder',info.version);
