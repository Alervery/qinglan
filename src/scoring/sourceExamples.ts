import type {ScoreFacts} from './core.mjs';

/** This exemption only applies to the complete example on p.195. Do not generalize to a door or a palace. */
export const huntingExample={
 source:'余书印195页完整实例',
 matches:(f:ScoreFacts)=>f.purpose==='hunting'&&f.id===2&&f.door==='伤门'&&f.star==='天任'
  &&['值符','直符'].includes(f.deity)&&f.sky==='己'&&f.earth==='丙'&&f.xun==='甲戌'
  &&f.xunStem==='己'&&f.ju===9&&f.yang===false&&f.hour==='壬午'&&f.dayStem==='庚'
} as const;
