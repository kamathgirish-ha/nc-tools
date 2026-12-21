import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {execFileSync} from 'node:child_process';
const build=execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim();
const types={'.ttf':'font/ttf','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.txt':'text/plain','.md':'text/plain','.json':'application/json'};
export async function respond(req){
 const path=req.url==='/'?'/index.html':req.url;
 if(req.method!=='GET'||!/^\/(vendor\/)?[\w.-]+$/.test(path)||path.includes('..'))return {status:404};
 try{
 const data=await readFile('public'+path);
 return {status:200,headers:{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; img-src 'self' blob: data:; script-src 'self' blob: 'unsafe-eval' 'sha256-YNIbINzjZhRD9qSLBfYG+AV5lEivxBLKa0BkXj5ioco='; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; connect-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'"},
 body:path==='/index.html'?data.toString().replace('@BUILD@',build):data};
 }catch{return {status:404}}
}
export const server=createServer(async(req,res)=>{
 const {status,headers,body}=await respond(req);
 res.writeHead(status,headers).end(body);
});
if(import.meta.main) server.listen(Number(process.env.PORT||3003),'127.0.0.1',()=>console.log('Dev build '+build+ ' at http://127.0.0.1:'+ (process.env.PORT||3003)));
