import type {PurposeId,PurposeVariant} from './purposes.mjs';
export interface PurposeItem {purpose:PurposeId;variant:PurposeVariant;label:string;aliases:string[];}
export interface PurposeCategory {id:string;name:string;scope:string;items:PurposeItem[];}
export const purposeCategories:PurposeCategory[];
export function canonicalPurposeRoute(purpose:PurposeId,variant?:PurposeVariant):{purpose:PurposeId;variant:PurposeVariant};
export function categoryFor(purpose:PurposeId,variant?:PurposeVariant):PurposeCategory;
export function taxonomyFocus(item:PurposeItem):{primary:string[];auxiliary:string[];preferred:string[];usable:string[];source:string;hint:string};
