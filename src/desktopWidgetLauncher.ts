export async function openDesktopWidget(){
 const response=await fetch('/api/desktop-widget/launch',{method:'POST'});
 let value;try{value=await response.json();}catch{throw new Error('桌面启动入口还未就绪，请先使用桌面“青岚悬浮盘”快捷方式。');}
 if(!response.ok||value.started!==true)throw new Error(value.error||'桌面悬浮盘没有启动，请使用桌面快捷方式重试。');
}
