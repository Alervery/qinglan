import type {ChartPalace} from './domain';
export const doorElements:Record<string,string>={休门:'水',生门:'土',死门:'土',伤门:'木',杜门:'木',开门:'金',惊门:'金',景门:'火'};
const controls:Record<string,string>={木:'土',土:'水',水:'火',火:'金',金:'木'};
const generates:Record<string,string>={木:'火',火:'土',土:'金',金:'水',水:'木'};
export function doorPalaceRelation(p:Partial<ChartPalace>){
 if(p.id===5)return {status:'not_applicable' as const,doorElement:null,palaceElement:p.element||null,relation:null,label:'中五无本位门',doorControls:false,palaceControls:false};
 const doorElement=doorElements[p.currentDoor||''],palaceElement=p.element;
 if(!doorElement||!palaceElement||!controls[palaceElement])return {status:'unknown' as const,doorElement:doorElement||null,palaceElement:palaceElement||null,relation:null,label:'缺门／宫五行输入',doorControls:false,palaceControls:false};
 const doorControls=controls[doorElement]===palaceElement,palaceControls=controls[palaceElement]===doorElement;
 const relation=doorControls?'门克宫':palaceControls?'宫克门':doorElement===palaceElement?'同五行':generates[doorElement]===palaceElement?'门生宫':'宫生门';
 return {status:'known' as const,doorElement,palaceElement,relation,label:doorControls?'门克宫·门迫':palaceControls?'宫克门·宫迫':relation,doorControls,palaceControls};
}
