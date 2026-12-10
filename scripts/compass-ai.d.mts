export function promptFor(question:string,context:Record<string,unknown>):string;
export function providerConfig():Promise<Record<string,unknown>>;
export function matchesConfiguredModel(actual:string,config:{model:string;requestModel?:string}):boolean;
export function aiRequestTimeoutMs(context:Record<string,unknown>):number;
export function askConfigured(question:string,context:Record<string,unknown>,signal:AbortSignal,onStream?:(event:{type:string;text:string})=>void):Promise<{text:string;model:string}>;
export function compassAiMiddleware(req:unknown,res:unknown,next:()=>void):void;
