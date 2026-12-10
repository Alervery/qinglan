import {resolveThinking} from './thinkingPolicy.mjs';
import type {AiThinking} from './types';
const key=(model:string)=>'qinglan-ai-thinking:'+model;
export function loadThinking(model:string):AiThinking|undefined{
 try{return resolveThinking(model,localStorage.getItem(key(model)))||undefined;}catch{return resolveThinking(model)||undefined;}
}
export function saveThinking(model:string,value:AiThinking){
 try{localStorage.setItem(key(model),value);}catch{}
 window.dispatchEvent(new Event('qinglan-ai-thinking-settings'));
}
