import type {Chart} from '../domain';
import {factsForChart,type ActionRole} from './chartFacts';
import type {ScoreFacts} from './core.mjs';
import {balancedScore} from './balanced';
import {chartScoringOptions} from './chartOptions';
import {analyzeOpenSource,nativeCalculation} from './openSource';
import type {PurposeId,PurposeVariant} from './purposes.mjs';
import type {ScoringSystem,QfdkPurpose} from './systemPreference';

function evaluate(chart:Chart,actor:ActionRole,purpose:PurposeId,variant:PurposeVariant,system:ScoringSystem,qPurpose:QfdkPurpose,subjectRole?:ScoreFacts['subjectRole']){
 const native=system==='comprehensive-beta'?null:analyzeOpenSource(chart,system,purpose,variant,actor,qPurpose);
 const rows=factsForChart(chart,actor,purpose,variant).map(facts=>{
  if(subjectRole)facts.subjectRole=subjectRole;
  const score=native?nativeCalculation(native,native.palaces.find(p=>p.id===facts.id)!)
   :balancedScore(facts,chartScoringOptions(chart,chart.palaces.find(p=>p.id===facts.id)!));
  return {facts,score};
 });
 return {native,rows};
}

// Snapshots are immutable. The cache cannot share two distinct replay objects,
// even if time or display metadata happens to produce the same fingerprint.
const analyses=new WeakMap<Chart,Map<string,ReturnType<typeof evaluate>>>();
export function chartAnalysis(chart:Chart,actor:ActionRole,purpose:PurposeId,variant:PurposeVariant,system:ScoringSystem='comprehensive-beta',qPurpose:QfdkPurpose='综合',subjectRole?:ScoreFacts['subjectRole']){
 const key=[actor,purpose,variant,system,system==='qfdk'?qPurpose:'',subjectRole??''].join('|');
 let saved=analyses.get(chart);
 if(!saved){saved=new Map();analyses.set(chart,saved);}
 const prior=saved.get(key);if(prior)return prior;
 const value=evaluate(chart,actor,purpose,variant,system,qPurpose,subjectRole);
 if(saved.size>=6)saved.delete(saved.keys().next().value!);
 saved.set(key,value);
 return value;
}
