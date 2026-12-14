import type {ReactNode} from 'react';
import {Compass,MapPin,Grid2X2,Settings2,CalendarDays} from 'lucide-react';
export type MobileCanvasSection='compass'|'calendar'|'map'|'palaces'|'settings';
export function MobileCanvasNavigation({section,onSection,time,modeControl}:{section:MobileCanvasSection;onSection:(section:MobileCanvasSection)=>void;time:ReactNode;modeControl?:ReactNode}){
 const tabs=[['compass','罗盘',Compass],['palaces','九宫',Grid2X2],['calendar','日历',CalendarDays],['map','地图',MapPin],['settings','设置',Settings2]] as const;
 return <div className="mobile-canvas-navigation"><strong>青岚</strong><nav aria-label="手机功能">{tabs.map(([id,label,Icon])=><button type="button" key={id} aria-current={section===id?'page':undefined} aria-label={id==='settings'?'打开App设置':label} onClick={()=>onSection(id)}><Icon size={15}/><span>{label}</span></button>)}</nav>{modeControl}{time}</div>;
}
export function MobileFeaturePanel({title,onClose,children,className=''}:{title:string;onClose:()=>void;children:ReactNode;className?:string}){
 return <section className={'mobile-feature-panel '+className} aria-label={title}><header><h2>{title}</h2><button type="button" aria-label={'关闭'+title} onClick={onClose}>返回罗盘</button></header><div className="mobile-feature-body">{children}</div></section>;
}
