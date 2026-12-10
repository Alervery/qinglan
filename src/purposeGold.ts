import type {Chart} from './domain';
import {factsForChart} from './scoring/chartFacts';
import {balancedScore} from './scoring/balanced';
import {chartScoringOptions} from './scoring/chartOptions';
import {effectivePurpose,focusFor,type PurposeId,type PurposeVariant} from './scoring/purposes.mjs';
import type {ScoreSupport} from './scoring/model';
import type {ScoreFacts} from './scoring/core.mjs';
import type {LiveScoreCalculation} from './scoring/model';
import type {ScoringSystem,QfdkPurpose} from './scoring/systemPreference';
import {nativeGold,primaryGoldKey} from './scoring/nativeGold';
export function purposeGold(chart:Chart,purpose:PurposeId,variant:PurposeVariant='general',system:ScoringSystem='comprehensive-beta',qPurpose:QfdkPurpose='综合'){
 const emptyRows: {facts:ScoreFacts;score:LiveScoreCalculation}[]=[];
 if(chart.timeBasis?.scene==='birth')return {purpose,variant,system,name:effectivePurpose(purpose,variant).name,actor:'client' as const,items:[] as ScoreSupport[],rows:emptyRows,primaryKeys:new Set<string>()};
 if(system!=='comprehensive-beta'){const plan=nativeGold(chart,system,purpose,variant,qPurpose);return {purpose,variant,system,name:plan.analysis.purposeName,actor:'client' as const,items:plan.items,rows:emptyRows,primaryKeys:plan.primaryKeys};}
 const rows=factsForChart(chart,'client',purpose,variant).map(f=>({facts:f,score:balancedScore(f,chartScoringOptions(chart,chart.palaces.find(p=>p.id===f.id)!))}));
 return {purpose,variant,system,name:effectivePurpose(purpose,variant).name,actor:'client' as const,items:rows.flatMap(r=>r.score.assessment?.supports||[]),rows,primaryKeys:new Set<string>()};
}
const clean=(s:string)=>s.replace(/〔[^〕]*〕/g,'').trim();
/** Explicit specialist doors keep their identity even when this chart lacks support. */
export function specialistFocusDoors(purpose:PurposeId,variant:PurposeVariant,system:ScoringSystem){
 if(system!=='comprehensive-beta')return [];
 const focus=focusFor(purpose,variant);
 return focus.preferred.filter(name=>focus.primary.includes(name));
}
/** Match only the actual term, its ring system and palace; no cross-palace glow. */
export function goldForTerm(items:ScoreSupport[],name:string,binding:string,system:string,palace:number){
 if(name.startsWith('寄'))return [];
 return items.filter(s=>s.palace===palace&&s.binding===(system||binding)&&clean(s.name)===clean(name.replace(/^寄/,'')));
}

/** Visual emphasis follows the existing purpose focus; it adds no score or support. */
export function isPrimaryGold(purpose:PurposeId,variant:PurposeVariant,name:string,binding:string){
 const primary=focusFor(purpose,variant).primary;
 const matches=primary.includes(clean(name));
 return matches&&(['door','star','deity','heaven','earth'].includes(binding));
}
export function isPlanPrimaryGold(plan:ReturnType<typeof purposeGold>,name:string,binding:string,palace:number){
 return plan.system==='comprehensive-beta'?isPrimaryGold(plan.purpose,plan.variant,name,binding):plan.primaryKeys.has(primaryGoldKey(palace,binding,clean(name)));
}
