import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync,readFileSync} from 'node:fs';
import {extname} from 'node:path';
import {execFileSync} from 'node:child_process';
const metadata=new URL('./build.json',import.meta.url);
const packaged=existsSync(metadata);
const buildInfo=packaged?JSON.parse(readFileSync(metadata,'utf8')):null;
const commit=packaged?buildInfo.commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',cwd:new URL('./',import.meta.url)}).trim();
if(!/^[0-9a-f]{40}$/.test(commit))throw Error('Invalid build commit');
const build=commit.slice(0,12);
if(packaged&&!buildInfo.preview&&!['staging','production'].includes(process.env.NUMISMASK_ENV))throw Error('Release package requires NUMISMASK_ENV=staging or production');
const environment=process.env.NUMISMASK_ENV==='staging'?'staging':process.env.NUMISMASK_ENV==='production'?'production':'dev';
if(buildInfo?.preview&&environment!=='dev')throw Error('Preview package must not be deployed');
const id = (process.env.NUMISMASK_GA_MEASUREMENT_ID || '').trim();

const analyticsEnabled =
    process.env.NUMISMASK_ANALYTICS_ENABLED === 'true';

const validEnvironment =
    ['staging', 'production'].includes(environment);

const validMeasurementId =
    /^G-[A-Z0-9]{6,20}$/.test(id);

const measurementId =
    analyticsEnabled &&
    validEnvironment &&
    validMeasurementId
        ? id
        : '';
const appCsp="default-src 'self'; img-src 'self' blob: data:; script-src 'self' blob: 'unsafe-eval' 'sha256-YNIbINzjZhRD9qSLBfYG+AV5lEivxBLKa0BkXj5ioco='; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; connect-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'";
const analyticsCsp="default-src 'none'; script-src 'self' https://www.googletagmanager.com; img-src https://www.googletagmanager.com https://*.google-analytics.com; connect-src https://www.googletagmanager.com https://*.google-analytics.com https://*.google.com; frame-ancestors 'self'; base-uri 'none'; form-action 'none'";
const types={'.ttf':'font/ttf','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.txt':'text/plain','.md':'text/plain','.json':'application/json','.map':'application/json'};
export async function respond(req){
 if(req.method==='GET'&&req.url==='/health')return {status:200,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify({status:'ok',commit,build,environment})};
 const path=req.url==='/'?'/index.html':req.url;
 if(req.method!=='GET'||!/^\/(vendor\/)?[\w.-]+$/.test(path)||path.includes('..'))return {status:404};
 try{
 const data=await readFile(new URL('./public'+path,import.meta.url));
 return {status:200,headers:{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':path==='/analytics-frame.html'&&measurementId?analyticsCsp:appCsp},
 body:['/index.html','/licences.html','/analytics-frame.html'].includes(path)?data.toString().replaceAll('@BUILD@',build).replaceAll('@COMMIT@',commit).replaceAll('@DEPLOYMENT@',environment==='dev'?'Dev':environment==='staging'?'Staging':'Production').replaceAll('@ENV@',environment).replaceAll('@GA_ID@',measurementId):data};
 }catch{return {status:404}}
}
export const server=createServer(async(req,res)=>{
 const {status,headers,body}=await respond(req);
 res.writeHead(status,headers).end(body);
});
export function start(){const port=Number(process.env.PORT||3003);if(!Number.isInteger(port)||port<0||port>65535)throw Error('Invalid PORT');return server.listen(port,'127.0.0.1',()=>console.log(environment+' build '+build+' listening'))}
if(import.meta.main)start();
