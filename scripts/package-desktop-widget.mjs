import {packager} from '@electron/packager';
import {mkdtemp,cp,writeFile,mkdir,readdir,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const root=process.cwd(),stage=await mkdtemp(path.join(tmpdir(),'qinglan-public-'));
await cp(path.join(root,'dist'),path.join(stage,'dist'),{recursive:true});
await cp(path.join(root,'desktop'),path.join(stage,'desktop'),{recursive:true,filter:source=>!source.includes('electron-cache')});
await mkdir(path.join(stage,'scripts'),{recursive:true});
for(const file of ['desktop-widget-store.mjs','desktop-widget-launch.mjs','local-settings.mjs','compass-ai.mjs','ai-provider-settings.mjs','knowledge-reading-guide.mjs','birth-reference-guide.mjs','model-response.mjs'])await cp(path.join(root,'scripts',file),path.join(stage,'scripts',file));
for(const dir of ['ai','scoring']){
 await mkdir(path.join(stage,'src',dir),{recursive:true});
 const files=dir==='ai'?['writingPolicy.mjs','thinkingPolicy.mjs']:(await readdir(path.join(root,'src',dir))).filter(file=>file.endsWith('.mjs'));
 for(const file of files)await cp(path.join(root,'src',dir,file),path.join(stage,'src',dir,file));
}
for(const file of ['LICENSE','THIRD_PARTY.md','README.md','CHANGELOG.md'])await cp(path.join(root,file),path.join(stage,file));
await cp(path.join(root,'licenses'),path.join(stage,'licenses'),{recursive:true});
await writeFile(path.join(stage,'package.json'),JSON.stringify({name:'qinglan-public',version:'0.3.0',main:'desktop/main.cjs',description:'青岚公开版 · 本地传统文化学习罗盘',author:'Alervery contributors',license:'MIT'}));
const electronVersion=JSON.parse(await readFile(path.join(root,'node_modules/electron/package.json'),'utf8')).version;
const outputs=await packager({dir:stage,out:path.join(root,'release'),name:'青岚公开版',platform:'win32',arch:'x64',electronVersion,electronZipDir:process.env.QINGLAN_ELECTRON_CACHE||undefined,icon:path.join(root,'desktop/icon.ico'),asar:true,overwrite:true,prune:false,win32metadata:{CompanyName:'Alervery contributors',FileDescription:'青岚公开版',ProductName:'青岚公开版'}});
console.log(outputs.join('\n'));
