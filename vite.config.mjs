import path from 'node:path';
import {defineConfig} from 'vite';
import {compassAiMiddleware} from './scripts/compass-ai.mjs';
import {createLocalSettingsMiddleware} from './scripts/local-settings.mjs';
import {createDesktopWidgetLaunchMiddleware,desktopIdentity} from './scripts/desktop-widget-launch.mjs';
import {readFile} from 'node:fs/promises';

function attachServices(server,identity){
 server.middlewares.use(createDesktopWidgetLaunchMiddleware(undefined,undefined,identity));
 server.middlewares.use(createLocalSettingsMiddleware());
 server.middlewares.use(compassAiMiddleware);
}

export default defineConfig({
 server:{host:'127.0.0.1',port:18523,strictPort:true},
 preview:{host:'127.0.0.1',port:18524,strictPort:true},
 build:{target:'chrome96',cssTarget:'chrome96',copyPublicDir:false},
 plugins:[{
  name:'qinglan-public-artwork',apply:'build',
  async generateBundle(){
   const files=['qinglan-health.json','assets/qinglan-icon.png',...['bindai-taoist-banner-v1','celestial-mobile-reference-01-v3','celestial-mobile-reference-02-v3','celestial-study-v1',...['earth-v2','fire','metal-v2','water','wood-leaves-v4'].map(file=>'five-elements/'+file)].map(file=>'assets/'+file+'.svg')];
   for(const fileName of files)this.emitFile({type:'asset',fileName,source:await readFile(path.join('public',fileName))});
  }
 },{
  name:'qinglan-local-services',
  configureServer(server){
   attachServices(server,{...desktopIdentity(),build:'development'});
  },
  configurePreviewServer(server){
   const {root,build}=server.config;
   attachServices(server,desktopIdentity(path.resolve(root,build.outDir)));
  }
 }]
});
