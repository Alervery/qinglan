export function normalizedAiProviderUrl(value:unknown):string;
export function canReuseAiProviderKey(previous:unknown,next:unknown):boolean;
export function readAiProviderSettings():Promise<{provider:string;baseUrl:string;model:string;protocol:string;hasKey:boolean}>;
export function saveAiProviderSettings(input:unknown):Promise<{provider:string;baseUrl:string;model:string;protocol:string;hasKey:boolean}>;
export function personalAiProviderConfig():Promise<Record<string,unknown>|null>;

export function applyAiProviderDefaults(input:Record<string,unknown>):Record<string,unknown>;
