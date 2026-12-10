import {detailsFor,type PurposeId,type PurposeVariant} from './purposes.mjs';
export function PurposeDetailSelect({purpose,value,onChange,label='具体做什么'}:{purpose:PurposeId;value:PurposeVariant;onChange:(v:PurposeVariant)=>void;label?:string}){
 const details=detailsFor(purpose);if(details.length<2)return null;
 return <select className="purpose-detail-select" aria-label={label} title="具体做什么" value={details.some(d=>d.id===value)?value:'general'} onChange={e=>onChange(e.target.value as PurposeVariant)}>{details.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select>;
}
