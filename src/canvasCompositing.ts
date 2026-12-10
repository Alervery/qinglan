/** Suspend backdrop passes only while real content is moving. An independent
 * rule per owner lets sensor following and chart motion overlap safely. */
export function suspendCanvasBackdrops(){
 if(typeof document==='undefined'||typeof document.createElement!=='function')return ()=>{};
 const selectors=new Set<string>();
 const walk=(rules:CSSRuleList)=>{for(const rule of Array.from(rules)){if(rule.type===CSSRule.STYLE_RULE){const item=rule as CSSStyleRule;if(['backdrop-filter','-webkit-backdrop-filter'].some(name=>{const value=item.style.getPropertyValue(name);return value&&value!=='none';}))selectors.add(item.selectorText);}else if('cssRules' in rule)walk((rule as CSSGroupingRule).cssRules);}};
 for(const sheet of Array.from(document.styleSheets||[])){try{walk(sheet.cssRules);}catch{/* Other-origin sheets do not own this canvas UI. */}}
 if(!selectors.size)return ()=>{};
 const style=document.createElement('style');style.dataset.ui='canvas-moving-backdrops';
 // A universal rule also recalculates every SVG descendant when following
 // starts/stops. Restrict it to the UI selectors that actually use a backdrop.
 style.textContent=[...selectors].join(',')+'{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}';document.head.appendChild(style);
 return ()=>style.remove();
}
