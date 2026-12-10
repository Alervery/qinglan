import {validPlace,namedPlace,localInstant,effectiveEpoch,type Place,type TimeOptions} from './timeBasis';
export type PersonProfileData={birthMonth:string;birthDate:string;birthTime:string;gender:string;surname:string;birthCity:string;currentCity:string;birthPlace:Place|null;residencePlace:Place|null;birthFold:'reject'|'earlier'|'later'};
export const profileKey='qinglan-person-profile';
export const emptyPersonProfile:PersonProfileData={birthMonth:'',birthDate:'',birthTime:'',gender:'',surname:'',birthCity:'',currentCity:'',birthPlace:null,residencePlace:null,birthFold:'reject'};
export function readPersonProfile():PersonProfileData{try{const raw=JSON.parse(localStorage.getItem(profileKey)||'{}'),p={...emptyPersonProfile};for(const k of ['birthMonth','birthDate','birthTime','gender','surname','birthCity','currentCity'] as const)p[k]=typeof raw?.[k]==='string'?raw[k].slice(0,80):'';p.birthPlace=validPlace(raw?.birthPlace)?raw.birthPlace:namedPlace(p.birthCity);p.residencePlace=validPlace(raw?.residencePlace)?raw.residencePlace:namedPlace(p.currentCity);p.birthFold=['earlier','later'].includes(raw?.birthFold)?raw.birthFold:'reject';return p;}catch{return {...emptyPersonProfile};}}
export interface TimeSettings {scene:'question'|'birth';questionSolar:boolean;birthSolar:boolean;birthDayPolicy:'23'|'00';questionPlace:Place|null;placeOrigin:'residence'|'selected'|null;reference:TimeOptions['reference']}
export const defaultQuestionPlace:Place={id:'cn:11-direct',name:'北京市',longitude:116.401144,latitude:39.902775,zone:'Asia/Shanghai',source:'https://github.com/simonkuang/cn-pcas-geo',adminPath:['110000','11-direct'],coordinateNote:'高德行政区中心，GCJ-02，非WGS84实测值；上游坐标时间2025-12-16',regionVersion:'cn-regions-20261018-v1'};
export const defaultTimeSettings:TimeSettings={scene:'question',questionSolar:false,birthSolar:false,birthDayPolicy:'23',questionPlace:defaultQuestionPlace,placeOrigin:'selected',reference:'self'};
export function readTimeSettings():TimeSettings{try{const r=JSON.parse(localStorage.getItem('qinglan-time-settings-v1')||'null');if(!r)return {...defaultTimeSettings};return {scene:r.scene==='birth'?'birth':'question',questionSolar:r.questionSolar!==false,birthSolar:r.birthSolar!==false,birthDayPolicy:r.birthDayPolicy==='00'?'00':'23',questionPlace:validPlace(r.questionPlace)?r.questionPlace:null,placeOrigin:r.placeOrigin==='residence'?'residence':'selected',reference:r.reference==='reader'||r.reference==='event'?r.reference:'self'};}catch{return {...defaultTimeSettings};}}
export function resolveTimeInput(ms:number,s:TimeSettings,p:PersonProfileData):{ms:number;options:TimeOptions}{
 const birth=s.scene==='birth',place=birth?p.birthPlace:s.questionPlace,solar=birth?s.birthSolar:s.questionSolar;
 if(birth&&!validPlace(place))throw new Error('请确认出生地及其时区');
 if(!validPlace(place))throw new Error('请确认本次起局地点；取消真太阳时也不省略地点记录');
 const actual=birth?localInstant(p.birthDate+'T'+p.birthTime,place!.zone,p.birthFold):ms;
 if(!Number.isFinite(actual))throw new Error('起局时间无效');
 if(actual<Date.parse('1901-01-01T00:00:00+08:00')||actual>Date.parse('2099-12-30T23:59:59+08:00'))throw new Error('当前支持1901年至2099年12月30日；请核对输入');
 const options:TimeOptions={scene:s.scene,solar,place,reference:s.reference};const y=new Date(effectiveEpoch(actual,options)+28800000).getUTCFullYear();if(y<1901||y>2099)throw new Error('校时后超出1901—2099年支持范围');return {ms:actual,options};
}
