const {moveDragBounds,resizeDragBounds,isInsideWidget,isInsideCenter}=require('./dragGeometry.cjs');
const {app,BrowserWindow,Menu,Tray,ipcMain,globalShortcut,screen,shell,nativeImage,dialog}=require('electron');
const {createServer}=require('node:http');
const {readFileSync,createReadStream,mkdirSync,writeFileSync,statSync}=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const origin='http://127.0.0.1:18524';
const dataDir=process.env.QINGLAN_PUBLIC_DATA_DIR||path.join(process.env.LOCALAPPDATA||app.getPath('userData'),'Qinglan-Public','data');
process.env.QINGLAN_PUBLIC_DATA_DIR=dataDir;
const nativeStatePath=path.join(dataDir,'desktop-widget.json');
let win,tray,server,workbench,locked=true,interactive=null,quitting=false,dragAnchor=null,hitTimer=null,lastHover=false,resizeCorner=null,centerRatio=.12,menuRect=null;
let stored={};try{stored=JSON.parse(readFileSync(nativeStatePath,'utf8'));}catch{}
process.env.QINGLAN_PUBLIC_AI_PROVIDER_PATH=path.join(dataDir,'ai-provider.json');

async function ensureServer(){
 const {createDesktopWidgetLaunchMiddleware,desktopIdentity}=await import(pathToFileURL(path.join(root,'scripts/desktop-widget-launch.mjs')));
 const expected=desktopIdentity(path.join(root,'dist'),dataDir);
 const response=await fetch(origin+'/api/desktop-widget/status',{signal:AbortSignal.timeout(1500)}).catch(()=>null);
 if(response){
  const running=await response.json().catch(()=>null);
  if(running&&running.name===expected.name&&running.protocol===expected.protocol&&running.profile===expected.profile&&running.build===expected.build)return;
  throw Error('本机端口正在运行不同版本或资料目录的服务。请关闭旧版青岚并重新启动。');
 }
 const {createLocalSettingsMiddleware}=await import(pathToFileURL(path.join(root,'scripts/local-settings.mjs')));
 const {compassAiMiddleware}=await import(pathToFileURL(path.join(root,'scripts/compass-ai.mjs')));
 const settings=createLocalSettingsMiddleware();
 const desktopLaunch=createDesktopWidgetLaunchMiddleware(async()=>showWidget(),undefined,expected);
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
 const dist=path.join(root,'dist');
 server=createServer((req,res)=>desktopLaunch(req,res,()=>settings(req,res,()=>compassAiMiddleware(req,res,()=>{
  try{const pathname=decodeURIComponent(new URL(req.url,origin).pathname);const file=path.resolve(dist,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(dist+path.sep)){res.writeHead(403);res.end();return;}const size=statSync(file).size;res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache','Content-Length':size});createReadStream(file).on('error',()=>res.destroy()).pipe(res);}catch{res.writeHead(404);res.end('Not found');}
 }))));
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(18524,'127.0.0.1',resolve);});
}
function saveBounds(){if(!win||win.isDestroyed())return;stored={...stored,bounds:win.isMaximized()?win.getNormalBounds():win.getBounds()};mkdirSync(dataDir,{recursive:true});writeFileSync(nativeStatePath,JSON.stringify(stored,null,2));}
function setInteractive(active=false){const next=!locked&&active;if(interactive===next)return;interactive=next;win?.setIgnoreMouseEvents(!next);}
function syncPointerTimer(){
 const active=!locked&&win&&!win.isDestroyed()&&win.isVisible()&&!win.isMinimized();
 if(active){if(!hitTimer)hitTimer=setInterval(samplePointer,16);return;}
 clearInterval(hitTimer);hitTimer=null;dragAnchor=null;resizeCorner=null;
 if(win&&!win.isDestroyed()){
  setInteractive();
  if(lastHover)win.webContents.send('widget-hover',false);
 }
 lastHover=false;
}
function samplePointer(){
 if(locked||!win||win.isDestroyed()||!win.isVisible()||win.isMinimized()){syncPointerTimer();return;}
 applyPointerDrag();
 const cursor=screen.getCursorScreenPoint(),bounds=win.getBounds();
 const menuBounds=menuRect&&{x:bounds.x+menuRect.x,y:bounds.y+menuRect.y,width:menuRect.width,height:menuRect.height+2};
 const inside=!!dragAnchor||isInsideCenter(bounds,cursor,centerRatio)||(lastHover&&isInsideWidget(menuBounds,cursor));
 setInteractive(inside);if(lastHover!==inside){lastHover=inside;win.webContents.send('widget-hover',inside);}
}
function applyPointerDrag(){
 if(!dragAnchor||locked||!win||win.isDestroyed())return;
 const cursor=screen.getCursorScreenPoint(),delta={x:cursor.x-dragAnchor.cursor.x,y:cursor.y-dragAnchor.cursor.y};
 const next=resizeCorner?resizeDragBounds(dragAnchor,delta,resizeCorner):moveDragBounds(dragAnchor,delta);
 if(!next)return;
 const current=win.getBounds();
 if(['x','y','width','height'].some(key=>current[key]!==next[key]))win.setBounds(next,false);
}
function configureProjection(config){if(typeof config.locked!=='boolean'||!Number.isFinite(config.opacity)||config.opacity<.2||config.opacity>1)return;locked=config.locked;if(locked)dragAnchor=null;win?.setMovable(!locked);win?.setFocusable(!locked);win?.setOpacity(1);setInteractive();syncPointerTimer();updateTray();}
function showWidget(){if(!win)return;if(win.isMinimized())win.restore();win.showInactive();setInteractive();}
function openWorkbench(url=origin+'/?view=desktop'){
 if(workbench&&!workbench.isDestroyed()){workbench.loadURL(url);workbench.show();workbench.focus();return;}
 workbench=new BrowserWindow({title:'青岚公开版',width:1320,height:900,icon:path.join(root,'desktop/icon.png'),webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}});
 guardNavigation(workbench);workbench.loadURL(url);
}
function guardNavigation(window){
 window.webContents.setWindowOpenHandler(({url})=>{if(url.startsWith(origin+'/')){if(new URL(url).searchParams.get('widget')==='1')showWidget();else openWorkbench(url);}else if(/^https?:\/\//.test(url))void shell.openExternal(url);return {action:'deny'};});
 window.webContents.on('will-navigate',(event,url)=>{if(new URL(url).origin!==origin){event.preventDefault();if(/^https?:\/\//.test(url))void shell.openExternal(url);}});
}
function resizeWidget(delta){
 const current=win.getBounds(),area=screen.getDisplayMatching(current).workArea;
 const size=Math.round(Math.max(160,Math.min(area.width,area.height,current.width*(1+delta))));
 const x=current.x+(current.width-size)/2;
 const y=current.y+(current.height-size)/2;
 win.setBounds({x:Math.round(x),y:Math.round(y),width:size,height:size});saveBounds();
}
function updateTray(){if(!tray)return;tray.setToolTip('青岚悬浮盘 · 解锁请到PC无限画布');tray.setContextMenu(Menu.buildFromTemplate([
 {label:'显示悬浮盘',click:showWidget},
 {label:locked?'已锁定 · 请在PC端解锁':'已解锁 · 掠过中宫显示菜单',enabled:false},
 {label:'打开PC无限画布',click:()=>openWorkbench()},
 {label:'隐藏悬浮盘',click:()=>win?.hide()},{type:'separator'},{label:'退出青岚悬浮盘',click:()=>app.quit()}
 ]));}
if(!app.requestSingleInstanceLock()){app.quit();}else{
 app.on('second-instance',showWidget);
 app.whenReady().then(async()=>{
  await ensureServer();const area=screen.getPrimaryDisplay().workArea;
  const saved=stored.bounds;const visible=saved&&[saved.x,saved.y,saved.width,saved.height].every(Number.isFinite)&&screen.getAllDisplays().some(({workArea:r})=>saved.x<r.x+r.width&&saved.x+saved.width>r.x&&saved.y<r.y+r.height&&saved.y+saved.height>r.y);
  const size=Math.min(800,area.height-40,area.width-40);
  const normalFloating=visible&&Math.abs(saved.width-saved.height)<=8;
  win=new BrowserWindow({title:'青岚悬浮盘',...(normalFloating?saved:{x:area.x+Math.round((area.width-size)/2),y:area.y+Math.round((area.height-size)/2),width:size,height:size}),frame:false,transparent:true,backgroundColor:'#00000000',hasShadow:false,alwaysOnTop:true,resizable:false,maximizable:false,focusable:false,skipTaskbar:true,show:false,icon:path.join(root,'desktop/icon.png'),webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:true}});
  win.setMenu(null);win.on('page-title-updated',event=>event.preventDefault());win.setOpacity(1);guardNavigation(win);
  win.once('ready-to-show',()=>{win.setMovable(!locked);win.setFocusable(!locked);setInteractive();win.setAlwaysOnTop(true,'screen-saver');win.showInactive();});win.on('moved',()=>{if(!dragAnchor)saveBounds();});win.on('close',event=>{saveBounds();if(!quitting){event.preventDefault();win.hide();}});win.on('closed',()=>{win=null;app.quit();});
  tray=new Tray(nativeImage.createFromPath(path.join(root,'desktop/icon.png')).resize({width:24,height:24}));tray.on('double-click',showWidget);updateTray();
  globalShortcut.register('CommandOrControl+Alt+Q',showWidget);
  ipcMain.on('widget-command',(event,command,value)=>{if(event.sender!==win?.webContents||new URL(event.senderFrame.url).origin!==origin)return;
   if(command==='minimize')win.minimize();else if(command==='close')win.close();else if(command==='workbench')openWorkbench();else if(command==='size'&&[.1,-.1].includes(value))resizeWidget(value);
  });
  ipcMain.on('widget-configure',(event,config)=>{if(event.sender===win?.webContents)configureProjection(config);});
  ipcMain.on('widget-menu-rect',(event,rect)=>{if(event.sender!==win?.webContents||!['x','y','width','height'].every(key=>Number.isFinite(rect?.[key])))return;menuRect=rect;if(Number.isFinite(rect.centerRatio)&&rect.centerRatio>0&&rect.centerRatio<1)centerRatio=rect.centerRatio;});
  ipcMain.on('widget-drag-start',(event,corner)=>{if(event.sender===win?.webContents&&!locked){dragAnchor={...win.getBounds(),cursor:screen.getCursorScreenPoint()};resizeCorner=['nw','ne','sw','se'].includes(corner)?corner:null;}});
  ipcMain.on('widget-drag-end',event=>{if(event.sender===win?.webContents&&dragAnchor){applyPointerDrag();dragAnchor=null;resizeCorner=null;saveBounds();}});
  for(const event of ['show','hide','minimize','restore','closed'])win.on(event,syncPointerTimer);
  await win.loadURL(origin+'/?view=desktop&widget=1');
  openWorkbench();
 }).catch(error=>{dialog.showErrorBox('青岚悬浮盘启动失败',error.code==='EADDRINUSE'?'18524端口被其他程序占用。请关闭占用程序后重试。':String(error.message||error));app.quit();});
}
app.on('before-quit',()=>{quitting=true;});
app.on('will-quit',()=>{clearInterval(hitTimer);globalShortcut.unregisterAll();tray?.destroy();server?.close();});
