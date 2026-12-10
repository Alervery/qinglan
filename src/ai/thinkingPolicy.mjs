export function thinkingPolicy(model=''){
 const name=model.split('/').at(-1).toLowerCase();
 if(/^deepseek-(flash|v4)/.test(name))return {values:['none','low','high','max'],defaultValue:'high'};
 if(/^gpt-6(?:[.-]|$)/.test(name))return {values:/^gpt-6-(sol|luna)/.test(name)?['none','low','medium','high','xhigh','max']:['low','medium','high','xhigh','max'],defaultValue:'medium'};
 if(/^gpt-5\.1(?:-|$)/.test(name))return {values:['none','low','medium','high'],defaultValue:'medium'};
 if(/^gpt-5\.[24](?:-|$)/.test(name))return {values:['none','low','medium','high','xhigh'],defaultValue:'medium'};
 return {values:[],defaultValue:null};
}
export function resolveThinking(model,value){const policy=thinkingPolicy(model);return policy.values.includes(value)?value:policy.defaultValue;}
export function applyThinking(body,config,value){
 const effort=resolveThinking(config.model,value);if(!effort)return body;
 if(config.protocol==='responses')body.reasoning={effort};
 else if(config.protocol==='chat'){
  body.reasoning_effort=effort;
  if(config.model.split('/').at(-1).startsWith('deepseek'))body.thinking={type:effort==='none'?'disabled':'enabled'};
 }
 return body;
}
