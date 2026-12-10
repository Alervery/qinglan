import {Solar} from 'lunar-javascript';
export const branchElements:Record<string,string>={寅:'木',卯:'木',巳:'火',午:'火',申:'金',酉:'金',亥:'水',子:'水',辰:'土',戌:'土',丑:'土',未:'土'};
export const starElements:Record<string,string>={天蓬:'水',天英:'火',天冲:'木',天辅:'木',天心:'金',天柱:'金',天任:'土',天芮:'土',天禽:'土'};
const generates:Record<string,string>={木:'火',火:'土',土:'金',金:'水',水:'木'};
const controls:Record<string,string>={木:'土',土:'水',水:'火',火:'金',金:'木'};
export const seasonVerse='与我同行即为相，我生之月诚为旺；废于父母休于财，囚于鬼兮真不妄。';
export function starSeason(star:string,monthBranch:string){
 const element=starElements[star],monthElement=branchElements[monthBranch];if(!element||!monthElement)return null;
 const state=element===monthElement?'相':generates[element]===monthElement?'旺':controls[element]===monthElement?'休':generates[monthElement]===element?'废':'囚';
 const relation={相:'星与月同类',旺:'星生月',休:'星克月',废:'月生星',囚:'月克星'}[state];
 return {star,element,monthBranch,monthElement,state,relation};
}
export function solarMonthContext(ms:number){
 const d=new Date(ms+8*3600000);const lunar=Solar.fromYmdHms(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds()).getLunar();
 const pillar=lunar.getMonthInGanZhiExact(),prev=lunar.getPrevJie(false),next=lunar.getNextJie(false);
 return {pillar,branch:pillar[1],element:branchElements[pillar[1]],startName:prev.getName(),endName:next.getName(),start:prev.getSolar().toYmdHms(),end:next.getSolar().toYmdHms()};
}
