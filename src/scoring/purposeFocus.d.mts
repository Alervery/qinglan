import type {PurposeId,PurposeVariant,PurposeFocus} from './purposes.mjs';
export const purposeDetails:Record<PurposeId,PurposeFocus[]>;
export function detailsFor(id:PurposeId):PurposeFocus[];
export function focusFor(id?:PurposeId,variant?:PurposeVariant):PurposeFocus;
