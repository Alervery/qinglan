import type {AiThinking} from './types';
export function thinkingPolicy(model?:string):{values:AiThinking[];defaultValue:AiThinking|null};
export function resolveThinking(model:string,value?:string|null):AiThinking|null;
export function applyThinking<T extends Record<string,unknown>>(body:T,config:{model:string;protocol:string},value?:string):T;
