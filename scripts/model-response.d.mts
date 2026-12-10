export function readModelResponse(response:Response,protocol:'chat'|'responses'|'anthropic',onStream?:(event:{type:'text'|'reasoning';text:string})=>void):Promise<{text:string;actual:string}>;
