/** Source-conformance evaluation. This is not a probability calibration model. */
export interface CaseLabel {
 id:string; group:string; profile:string; split:'calibration'|'holdout';
 kind:'author_teaching'|'author_rule_example'|'synthetic';
 expected:{recommendedPalaces:number[];rejectedPalaces:number[];explicitPairPreferences:[number,number][]};
}
export interface CasePrediction {caseId:string;profile:string;compatible:boolean;ranking:{palaceId:number;score:number}[];missing:string[];}
export function assertGroupIsolation(cases:CaseLabel[]){
 const groups=new Map<string,string>();
 for(const c of cases){const split=groups.get(c.group);if(split&&split!==c.split)throw new Error(`同一来源组跨校准/冻结集：${c.group}`);groups.set(c.group,c.split);}
}
export function evaluateCase(label:CaseLabel,prediction:CasePrediction,topK=3){
 if(!Number.isInteger(topK)||topK<1)throw new Error('topK须为正整数');
 if(label.id!==prediction.caseId)throw new Error('案例身份不一致');
 if(!prediction.compatible||label.profile!==prediction.profile||prediction.missing.length)return {status:'unsupported' as const,reason:prediction.missing.length?prediction.missing.join('；'):'作者/盘式不兼容'};
 const ranks=prediction.ranking;
 if(ranks.some(x=>!Number.isFinite(x.score))||new Set(ranks.map(x=>x.palaceId)).size!==ranks.length)throw new Error('候选分数或身份无效');
 const scores=new Map(ranks.map(x=>[x.palaceId,x.score]));
 const required=[...label.expected.recommendedPalaces,...label.expected.rejectedPalaces,...label.expected.explicitPairPreferences.flat()];
 if(required.some(id=>!scores.has(id)))return {status:'unsupported' as const,reason:'缺少作者明示对象的候选输出'};
 // Include all ties at the cutoff. Input/display order never breaks a tie.
 const sorted=[...ranks].sort((a,b)=>b.score-a.score),threshold=sorted[Math.min(topK,sorted.length)-1]?.score;
 const top=new Set(sorted.filter(x=>x.score>=threshold).map(x=>x.palaceId));
 return {status:'evaluated' as const,kind:label.kind,
  recommendation:label.expected.recommendedPalaces.length?{hits:label.expected.recommendedPalaces.filter(x=>top.has(x)).length,total:label.expected.recommendedPalaces.length}:null,
  rejection:label.expected.rejectedPalaces.length?{violations:label.expected.rejectedPalaces.filter(x=>top.has(x)).length,total:label.expected.rejectedPalaces.length}:null,
  pairs:label.expected.explicitPairPreferences.length?{correct:label.expected.explicitPairPreferences.filter(([a,b])=>scores.get(a)!>scores.get(b)!).length,total:label.expected.explicitPairPreferences.length}:null};
}
/** Every independent source group has one vote; a chart's 96 cells are not 96 cases. */
export function groupedMean(rows:{group:string;value:number}[]){
 if(!rows.length)return null;const groups=new Map<string,number[]>();
 for(const row of rows){if(!Number.isFinite(row.value))throw new Error('非有限验证值');const values=groups.get(row.group)||[];values.push(row.value);groups.set(row.group,values);}
 return [...groups.values()].reduce((s,v)=>s+v.reduce((a,b)=>a+b,0)/v.length,0)/groups.size;
}
export function parameterSensitivity<T extends {id:string;score:number}>(runs:{name:string;ranking:T[]}[],topK=3){
 return runs.map(run=>{if(run.ranking.some(x=>!Number.isFinite(x.score)))throw new Error('非有限评分');const sorted=[...run.ranking].sort((a,b)=>b.score-a.score);const cutoff=sorted[Math.min(topK,sorted.length)-1]?.score;return {name:run.name,top:sorted.filter(x=>x.score>=cutoff).map(x=>x.id),best:sorted.filter(x=>x.score===sorted[0]?.score).map(x=>x.id)};});
}
