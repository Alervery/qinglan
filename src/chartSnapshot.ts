import type {Chart} from './domain';
import {validPlace} from './timeBasis';
export function chartSnapshot(value:unknown):Chart|null{
 const c=value as Chart;
 if(!c||typeof c.fingerprint!=='string'||!Number.isFinite(Date.parse(c.inputTime))||!Number.isFinite(Date.parse(c.calculatedAt))||!Number.isFinite(Date.parse(c.nextRelevantBoundary))||!Array.isArray(c.palaces)||c.palaces.length!==9||new Set(c.palaces.map(p=>p.id)).size!==9||!c.palaces.every(p=>Number.isInteger(p.id)&&p.id>=1&&p.id<=9&&Array.isArray(p.results))||!Array.isArray(c.pillars)||c.pillars.length!==4||!Array.isArray(c.results)||!Array.isArray(c.trace)||!Array.isArray(c.warnings)||!['23','00'].includes(c.dayPolicy))return null;
 if(c.timeBasis&&(!['question','birth'].includes(c.timeBasis.scene)||!['self','reader','event'].includes(c.timeBasis.reference)||typeof c.timeBasis.solar!=='boolean'||![c.timeBasis.longitudeMinutes,c.timeBasis.equationMinutes,c.timeBasis.correctionMinutes,c.timeBasis.utcOffsetMinutes].every(Number.isFinite)||!Number.isFinite(Date.parse(c.timeBasis.originalTime))||!Number.isFinite(Date.parse(c.timeBasis.effectiveWall+'Z'))||!Number.isFinite(Date.parse(c.timeBasis.localWall+'Z'))))return null;
 if(c.timeBasis&&(c.timeBasis.version!=='noaa-fractional-v1'||(c.timeBasis.solar&&!validPlace(c.timeBasis.place))))return null;
 // A snapshot is a record, not an instruction to re-run the current engine.
 return JSON.parse(JSON.stringify(c)) as Chart;
}
