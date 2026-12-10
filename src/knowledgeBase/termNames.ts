/** Qualified display names retain the historical link identity. */
export function termFunctionKey(term:{name:string;system:string}){
 if(term.system==='十二生肖')return term.name+'〔生肖〕';
 if(term.system==='四象')return term.name+'〔四象〕';
 if(term.system==='八神')return term.name==='值符'?'八神值符':term.name+'〔八神〕';
 if(['十二天将','十二月将','十二建除','黄黑道十二神'].includes(term.system))return term.name+'〔'+(term.system==='十二月将'?'月将':term.system==='十二建除'?'建除':term.system)+'〕';
 return term.name;
}
