import {useLayoutEffect,type RefObject} from 'react';

/** CSS container units expressed as pixels for older Android WebViews. */
export function useMeasuredContainerUnits(ref:RefObject<HTMLElement|null>,enabled=true,ancestor?:string,onMeasure?:(element:HTMLElement)=>void){
 useLayoutEffect(()=>{
  const element=ref.current;if(!enabled||!element)return;
  const container=ancestor?element.closest<HTMLElement>(ancestor):element;if(!container)return;
  let previous='';
  const measure=()=>{const css=getComputedStyle(container),width=parseFloat(css.width)||container.clientWidth,height=parseFloat(css.height)||container.clientHeight,key=width+'x'+height;if(previous===key)return;previous=key;element.style.setProperty('--measured-cqw',width/100+'px');element.style.setProperty('--measured-cqh',height/100+'px');onMeasure?.(element);};
  measure();const observer=new ResizeObserver(measure);observer.observe(container);return()=>observer.disconnect();
 },[ref,enabled,ancestor,onMeasure]);
}
