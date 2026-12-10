import type {ReactNode} from 'react';
import {createPortal} from 'react-dom';
/** Move the same controls into mobile settings without another effect engine. */
export function CanvasEffectControls({target,children}:{target?:HTMLElement|null;children:ReactNode}){
 return target===undefined?children:target?createPortal(children,target):<div hidden aria-hidden="true">{children}</div>;
}
