const {contextBridge,ipcRenderer}=require('electron');
const commands=new Set(['minimize','close','workbench','size']);
contextBridge.exposeInMainWorld('qinglanWidget',{
 dragStart:corner=>ipcRenderer.send('widget-drag-start',corner),
 dragMove:delta=>ipcRenderer.send('widget-drag-move',delta),
 dragEnd:()=>ipcRenderer.send('widget-drag-end'),
 command:(command,value)=>{if(commands.has(command))ipcRenderer.send('widget-command',command,value);},
 configure:config=>ipcRenderer.send('widget-configure',config),
 interactive:active=>ipcRenderer.send('widget-interactive',active===true),
 menuRect:rect=>ipcRenderer.send('widget-menu-rect',rect),
 onHover:callback=>{const listener=(_event,active)=>callback(active);ipcRenderer.on('widget-hover',listener);return()=>ipcRenderer.removeListener('widget-hover',listener);}
});
