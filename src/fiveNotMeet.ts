import {stems} from './knowledge';
const elements=['木','木','火','火','土','土','金','金','水','水'];
const controls:Record<string,string>={木:'土',土:'水',水:'火',火:'金',金:'木'};
export function fiveNotMeet(dayStem:string,hourStem:string){
 const d=stems.indexOf(dayStem),h=stems.indexOf(hourStem);
 if(d<0||h<0)throw new Error('五不遇时须使用原始日干、时干');
 const dayElement=elements[d],hourElement=elements[h],samePolarity=d%2===h%2;
 const hourControlsDay=controls[hourElement]===dayElement;
 return {dayStem,hourStem,dayElement,hourElement,dayPolarity:d%2?'阴':'阳',hourPolarity:h%2?'阴':'阳',samePolarity,hourControlsDay,matched:samePolarity&&hourControlsDay};
}
export function fiveNotMeetProof(dayStem:string,hourStem:string){
 const r=fiveNotMeet(dayStem,hourStem);
 return `日干${r.dayStem}〔${r.dayPolarity}${r.dayElement}〕，时干${r.hourStem}〔${r.hourPolarity}${r.hourElement}〕。时干${r.hourElement}${r.hourControlsDay?'克':'不克'}日干${r.dayElement}；${r.samePolarity?'同阴阳':'阴阳不同'}。${r.matched?'五不遇时条件成立':'未命中所选五不遇时条件'}。`;
}
