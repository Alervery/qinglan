import {useEffect,useState} from 'react';
import {configureDesktopProjection,useDesktopProjection} from './desktopProjectionState';
import {openDesktopWidget} from './desktopWidgetLauncher';
import {parseDeskHeading} from './desktopWidgetHeading';
export function DesktopProjectionControls(){
 const {config}=useDesktopProjection('control'),[heading,setHeading]=useState(''),[message,setMessage]=useState('');
 useEffect(()=>setHeading(config.heading===null?'':String(config.heading)),[config.heading]);
 useEffect(()=>{if(!message)return;const timer=setTimeout(()=>setMessage(''),3500);return()=>clearTimeout(timer);},[message]);
 const apply=async()=>{const next=parseDeskHeading(heading);if(next===null){setMessage('请填写0至360度之间的正前方朝向。');return;}try{await configureDesktopProjection({heading:next});setMessage('朝向已保存，正前方保持在盘面上方。');}catch(error){setMessage((error as Error).message);}};
 return <div className="desktop-projection-controls">
  <button type="button" onClick={()=>void openDesktopWidget().then(()=>setMessage('已显示桌面悬浮盘。')).catch(error=>setMessage(error.message))}>桌前悬浮盘 ↗</button>
  <details><summary>悬浮盘设置</summary><div className="desktop-projection-settings">
   <label>正前方朝向<input aria-label="悬浮盘正前方朝向" type="number" min="0" max="360" step="any" placeholder="例如90" value={heading} onChange={event=>setHeading(event.target.value)}/>°</label><button onClick={()=>void apply()}>校正朝向</button>
   <p>北0° · 东90° · 南180° · 西270°。填写的方向一直朝上。</p>
   <button onClick={()=>void configureDesktopProjection({locked:!config.locked}).catch(error=>setMessage(error.message))}>{config.locked?'解锁悬浮盘':'锁定悬浮盘'}</button>
   <p>{config.locked?'已锁定：固定位置，菜单隐藏，点击穿透。':'已解锁：不穿透，可拖动盘面移动整个窗口；掠过盘面任意位置显示菜单。'}</p>
  </div></details>
  {message&&<span role="status">{message}</span>}
 </div>;
}
