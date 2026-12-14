import {createContext,useContext} from 'react';

export type CanvasPreferences=Pick<Storage,'getItem'|'setItem'>&{readonly readOnly?:boolean};
export const PreferenceContext=createContext<CanvasPreferences|null>(null);
const browserPreferences:CanvasPreferences={
 getItem(key){try{return localStorage.getItem(key);}catch{return null;}},
 setItem(key,value){localStorage.setItem(key,value);}
};
export function useCanvasPreferences():CanvasPreferences{
 return useContext(PreferenceContext)??browserPreferences;
}
export function snapshotPreferences(values:Record<string,string|null>):CanvasPreferences{
 const snapshot={...values};
 return {readOnly:true,getItem:key=>snapshot[key]??null,setItem:()=>{}};
}
