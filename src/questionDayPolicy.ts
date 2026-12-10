export const questionDayPolicyKey='qinglan-question-day-policy-v1';
export function readQuestionDayPolicy():'23'|'00'{try{return localStorage.getItem(questionDayPolicyKey)==='00'?'00':'23';}catch{return '23';}}
