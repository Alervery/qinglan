import {useCallback,useMemo,useState,type SetStateAction} from 'react';
import type {CanvasDesign} from './canvasModel';

export type ProjectedDesignState={value:CanvasDesign;key:string|null};
export function resolveProjectedDesign(state:ProjectedDesignState,key:string,project:(value:CanvasDesign)=>CanvasDesign){
 const projected=project(state.value);
 // Geometry/custom notes may stay edited within a chart. Bound terms may not:
 // they must always be projected from the current chart/mode, even at the same key.
 return state.key===key?{...state.value,rings:projected.rings}:projected;
}
export function editProjectedDesign(state:ProjectedDesignState,key:string,project:(value:CanvasDesign)=>CanvasDesign,update:SetStateAction<CanvasDesign>):ProjectedDesignState{
 const current=resolveProjectedDesign(state,key,project),next=typeof update==='function'?update(current):update;
 // Added/removed/reordered rings need the same projection as a fresh chart.
 const changed=current.rings.map(r=>r.id).join('|')!==next.rings.map(r=>r.id).join('|');
 return {key,value:changed?project(next):next};
}
/** Project chart data before rendering. Avoid committing an obsolete chart,
 * then rebuilding the entire SVG again in a synchronous layout effect. Edits
 * retain custom notes/geometry; bound ring names and values always follow the chart. */
export function useProjectedCanvasDesign(initial:()=>CanvasDesign,key:string,project:(value:CanvasDesign)=>CanvasDesign){
 const [state,setState]=useState<ProjectedDesignState>(()=>({value:initial(),key:null}));
 const value=useMemo(()=>resolveProjectedDesign(state,key,project),[state,key,project]);
 const setValue=useCallback((update:SetStateAction<CanvasDesign>)=>setState(current=>editProjectedDesign(current,key,project,update)),[key,project]);
 return [value,setValue] as const;
}
