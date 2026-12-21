import {execFileSync} from 'node:child_process';
import {copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join,resolve} from 'node:path';
const mode=process.argv[2];if(!['--preview','--release'].includes(mode))throw Error('Select --preview or --release');
const preview=mode==='--preview';
const gates=JSON.parse(readFileSync('release-gates.json','utf8'));
const required=['modelRedistributionApproved','correspondingSourceVerified','runtimeNoticesVerified','privacyAndHostProtectionVerified','brandAssetsApproved'];
if(!preview&&required.some(key=>gates[key]!==true))throw Error('Release blocked: '+required.filter(key=>gates[key]!==true).join(', '));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
if(git('status','--porcelain'))throw Error('Commit all source changes before packaging');
const commit=git('rev-parse','HEAD');if(!/^[0-9a-f]{40}$/.test(commit))throw Error('Invalid source commit');
const artifact=resolve('dist',`numismask-${preview?'preview':'release'}-${commit.slice(0,12)}`);
if(existsSync(artifact))throw Error('Build output already exists: '+artifact);
mkdirSync(artifact,{recursive:true});
const copy=(source,target=source)=>{const dest=join(artifact,target);mkdirSync(dirname(dest),{recursive:true});copyFileSync(source,dest)};
for(const path of git('ls-files','public').split(/\r?\n/).filter(Boolean))copy(path);
const pinned=JSON.parse(readFileSync('build-inputs/resources.json','utf8'));
const hashes=JSON.parse(readFileSync('build-inputs/served-sha256.json','utf8'));
for(const [path,expected] of Object.entries(hashes)){
 if(!/^public\/(?:vendor\/)?[\w.-]+$/.test(path)||path.includes('..'))throw Error('Invalid pinned file path');
 const bytes=readFileSync(path);if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Stale or invalid asset: '+path);copy(path);
}
for(const entry of Object.values(pinned))for(const {name,hash} of entry.chunks){
 if(!/^[a-f0-9]{64}$/.test(name)||name!==hash)throw Error('Invalid resource name');
 const path='public/vendor/'+name;if(createHash('sha256').update(readFileSync(path)).digest('hex')!==hash)throw Error('Invalid resource '+name);copy(path);
}
copy('server.js','server.mjs');copy('LICENSE');copy('licensing/README.md');
writeFileSync(join(artifact,'build.json'),JSON.stringify({commit,preview},null,2)+'\n');
// Managed hosts may load the startup file with require(); retain its configured name.
writeFileSync(join(artifact,'server.js'),"import('./server.mjs').then(({start})=>start()).catch(error=>{console.error(error);process.exitCode=1});\n");
writeFileSync(join(artifact,'package.json'),JSON.stringify({name:'numismask-hosted',private:true,type:'commonjs',scripts:{start:'node server.js'}},null,2)+'\n');
if(!preview)execFileSync('tar',['-czf',artifact+'.tar.gz','-C',artifact,'.'],{stdio:'inherit'});
console.log(preview?'Local test package (not deployable): '+artifact:'Deployment package: '+artifact+'.tar.gz');
