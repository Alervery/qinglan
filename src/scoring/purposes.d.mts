export type PurposeId='wealth'|'debt'|'hunting'|'career'|'exam'|'relationship'|'cooperation'|'health'|'travel'|'legal'|'lost'|'home'|'games'|'other';
export type PurposeVariant='general'|'overview'|'stock'|'trade'|'shopping'|'debt'|'wait_payment'|'interview'|'appointment'|'study'|'ceremony'|'separation'|'confidential'|'recovery'|'moving'|'settlement'|'accountability'|'mitigation'|'person'|'theft'|'literary'|'gambling';
export interface PurposeFocus {id:PurposeVariant;name:string;primary:string[];auxiliary:string[];preferred:string[];usable:string[];pages:string;note:string;}
export function detailsFor(id:PurposeId):PurposeFocus[];
export function focusFor(id?:PurposeId,variant?:PurposeVariant):PurposeFocus;
export const wealthDetails:{id:PurposeVariant;name:string}[];
export interface PurposeProfile {id:PurposeId;name:string;doors:string[];stars:string[];gods:string[];source:string;scope:string;keywords:string[];parameterStatus:'uncalibrated';}
export interface PurposeClassification {purpose:PurposeId;variant:PurposeVariant;actor:'client'|'master'|'unknown';needsClarification:boolean;clarification:string;confidence:number;}
export const purposeProfiles:PurposeProfile[];
export function purposeById(id:string):PurposeProfile;
export function effectivePurpose(id?:PurposeId,variant?:PurposeVariant):PurposeProfile;
export const classificationGuide:string;
export function classificationPrompt(question:string,context?:Record<string,unknown>):string;
export function parseClassification(text:string):PurposeClassification;
