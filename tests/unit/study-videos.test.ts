import fs from 'node:fs';
import {describe,expect,it} from 'vitest';
import {STUDY_VIDEOS,videoSearchUrl,videoWatchUrl,videoEmbedUrl} from '../../src/lib/studyVideos';
import type {ContentManifest,SubjectPack} from '../../src/schema/contentPack';
const manifest=JSON.parse(fs.readFileSync('public/content/manifest.json','utf8')) as ContentManifest;
const packs=manifest.subjects.map(e=>JSON.parse(fs.readFileSync('public'+e.url,'utf8')) as SubjectPack);
describe('Watch syllabus alignment',()=>{
 it('maps selected links only to real syllabus topics and valid video IDs',()=>{
  const all=new Set(packs.flatMap(p=>p.modules.flatMap(m=>m.topics.map(t=>t.id))));
  for(const [id,v] of Object.entries(STUDY_VIDEOS)){expect(all.has(id)).toBe(true);expect(v.id).toMatch(/^[A-Za-z0-9_-]{11}$/);expect(new URL(videoEmbedUrl(v)).hostname).toBe('www.youtube-nocookie.com');expect(new URL(videoWatchUrl(v)).searchParams.get('v')).toBe(v.id);}
 });
 it('offers an explicit topic search for every current syllabus topic',()=>{
  for(const p of packs)for(const m of p.modules)for(const t of m.topics){const u=new URL(videoSearchUrl(p.subject.name,t.title));expect(u.searchParams.get('search_query')).toContain(t.title);}
 });
});
