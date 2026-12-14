import type {Chart} from '../domain';
import type {TimeOptions} from '../timeBasis';
import type {ActionRole} from '../scoring/chartFacts';
import type {PurposeId,PurposeVariant} from '../scoring/purposes.mjs';
import type {ScoringSystem,QfdkPurpose} from '../scoring/systemPreference';
export type {TimelineWindow,TimelinePreview} from '../dayTimeline/model';
import type {buildPalaceReadings} from '../palaceReadingModel';
import type {purposeGold} from '../purposeGold';

export type ChartInput = {
  ms:number; policy:'23'|'00'; options?:TimeOptions;
  teaching?:{yang:boolean;ju:number;timePillar:string};
};
export type AnalysisInput = {
  chart:ChartInput; fingerprint:string; purpose:PurposeId; variant:PurposeVariant;
  actor:ActionRole; system:ScoringSystem; qfdkPurpose:QfdkPurpose;
};
export type Readings = ReturnType<typeof buildPalaceReadings>;
export type GoldPlan = ReturnType<typeof purposeGold>;
export type CloudAnalysis = {
  readings:Array<[number,Readings extends Map<number,infer R>?R:never]>;
  best:number[];
  nativeEvents?:import('../chartEventCollection').CollectedEvent[];
  gold:Pick<GoldPlan,'purpose'|'variant'|'system'|'name'|'actor'|'items'> & {primaryKeys:string[]};
};
export type CloudChart = Chart;
export type {ChartWire} from '../chartWire';
