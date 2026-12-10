import layers from '../data/term-teaching-backfill-1.json';
import relations from '../data/term-teaching-backfill-2.json';
import timeAndActions from '../data/term-teaching-backfill-3.json';
import type {TermFunction} from './termFunctions';

/** Reviewed explanatory text only; chart rules and scores do not consume this map. */
export function applyTeachingBackfill(terms:Record<string,TermFunction>){
 for(const [id,teaching] of Object.entries({...layers,...relations,...timeAndActions} as Record<string,TermFunction>)){
  terms[id.slice(id.indexOf(':')+1)]=teaching;
 }
}
