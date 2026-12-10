import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {knowledgeEntries,noteEntries,libraryBooks} from '../src/coreKnowledge';
import {stemPairEvents,authorPairReading} from '../src/stemPairReadings';
import {computeChart} from '../src/engine';

describe('公开资料与未配置状态',()=>{
 it('只提供自写说明，不伪装为私有书库全文',()=>{
  expect(knowledgeEntries).toHaveLength(0);expect(noteEntries).toHaveLength(3);
  expect(libraryBooks.every(b=>b.author==='Alervery contributors')).toBe(true);
  const pages=JSON.parse(readFileSync('src/ai/bookSources.json','utf8'));
  expect(pages.entries.every((p:{pdfUnit:string;author:string})=>p.pdfUnit==='project-note'&&p.author==='Alervery contributors')).toBe(true);
 });
 it('缺少现代书籍对照时不崩溃、不制造作者原文',()=>{
  expect(authorPairReading('乙乙','A')).toBeNull();
  expect(stemPairEvents(computeChart(Date.parse('2026-01-01T10:00:00+08:00')))).toEqual([]);
 });
 it('没有设置 API 时不能自动连接开发者代理',async()=>{
  const {providerConfig}=await import('../scripts/compass-ai.mjs');
  await expect(providerConfig()).rejects.toThrow('请先在设置中填写自己的模型 API');
 });
});
