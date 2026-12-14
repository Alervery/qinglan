export const aiObject=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
export function parseAiJson(value:string):Record<string,unknown>{const cleaned=value.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');try{return aiObject(JSON.parse(cleaned));}catch{throw new Error('请按约定返回一个完整JSON对象，不要加入围栏或其他文字。');}}
