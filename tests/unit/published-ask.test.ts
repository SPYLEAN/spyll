import fs from 'node:fs';
import {webcrypto} from 'node:crypto';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {fetchPublishedAskPack} from '../../src/lib/packManager';
import type {ContentManifest} from '../../src/schema/contentPack';
const manifest=JSON.parse(fs.readFileSync('public/content/manifest.json','utf8')) as ContentManifest;
const entry=manifest.subjects.find(e=>e.id==='rm-22hss203')!;
const raw=fs.readFileSync('public'+entry.url,'utf8');
afterEach(()=>vi.unstubAllGlobals());
describe('ASK published source integrity',()=>{
 it('loads a verified current pack without offline installation',async()=>{
  vi.stubGlobal('crypto',webcrypto);
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(raw)));
  const pack=await fetchPublishedAskPack(entry);
  expect(pack.subject.id).toBe(entry.id);
  expect(pack.packVersion).toBe(entry.packVersion);
 });
 it('refuses a modified response',async()=>{
  vi.stubGlobal('crypto',webcrypto);
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(raw+' ')));
  await expect(fetchPublishedAskPack(entry)).rejects.toThrow('integrity');
 });
 it('refuses an unavailable source',async()=>{
  vi.stubGlobal('fetch',vi.fn(async()=>new Response('',{status:503})));
  await expect(fetchPublishedAskPack(entry)).rejects.toThrow('unavailable');
 });
});
