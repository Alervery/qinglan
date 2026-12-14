import {packager} from '@electron/packager';
import {mkdtemp,realpath,rm,cp,writeFile,mkdir,readdir,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const root=process.cwd();
const stage=await mkdtemp(path.join(await realpath(tmpdir()),'qinglan-public-'));
try {
  await cp(path.join(root,'dist'),path.join(stage,'dist'),{recursive:true});
  await mkdir(path.join(stage,'desktop'),{recursive:true});
  for(const file of ['dragGeometry.cjs','main.cjs','preload.cjs','icon.png','icon.ico'])await cp(path.join(root,'desktop',file),path.join(stage,'desktop',file));
  await mkdir(path.join(stage,'scripts'),{recursive:true});
  for(const file of ['request-body.mjs','desktop-widget-store.mjs','desktop-widget-launch.mjs','local-settings.mjs','compass-ai.mjs','ai-provider-settings.mjs','knowledge-reading-guide.mjs','birth-reference-guide.mjs','model-response.mjs'])await cp(path.join(root,'scripts',file),path.join(stage,'scripts',file));
  for(const dir of ['ai','scoring']){
   await mkdir(path.join(stage,'src',dir),{recursive:true});
   const files=dir==='ai'?['writingPolicy.mjs','thinkingPolicy.mjs']:(await readdir(path.join(root,'src',dir))).filter(file=>file.endsWith('.mjs'));
   for(const file of files)await cp(path.join(root,'src',dir,file),path.join(stage,'src',dir,file));
  }
  for(const file of ['LICENSE','THIRD_PARTY.md','README.md','README.zh-CN.md','CHANGELOG.md'])await cp(path.join(root,file),path.join(stage,file));
  await cp(path.join(root,'licenses'),path.join(stage,'licenses'),{recursive:true});
  await writeFile(path.join(stage,'package.json'),JSON.stringify({name:'qinglan-public',version:JSON.parse(await readFile(path.join(root,'package.json'),'utf8')).version,main:'desktop/main.cjs',description:'青岚公开版 · 本地传统文化学习罗盘',author:'Alervery contributors',license:'MIT'}));
  const electronVersion=JSON.parse(await readFile(path.join(root,'node_modules/electron/package.json'),'utf8')).version;
  const outputs=await packager({dir:stage,out:path.join(root,'release'),name:'青岚公开版',platform:'win32',arch:'x64',electronVersion,electronZipDir:process.env.QINGLAN_ELECTRON_CACHE||undefined,icon:path.join(root,'desktop/icon.ico'),asar:true,overwrite:true,prune:false,win32metadata:{CompanyName:'Alervery contributors',FileDescription:'青岚公开版',ProductName:'青岚公开版'}});
  console.log(outputs.join('\n'));
} finally {
  // Only dispose of this invocation's staging directory, never the release or cache.
  if(await realpath(stage)!==stage)throw new Error('Unexpected staging path');
  await rm(stage,{recursive:true,maxRetries:3});
}
