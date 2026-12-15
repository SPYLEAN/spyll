import fs from 'node:fs';
import {describe,expect,it} from 'vitest';
import {STUDY_VIDEOS,STUDY_EXTERNAL_VIDEOS,videoSearchUrl,videoWatchUrl,videoEmbedUrl} from '../../src/lib/studyVideos';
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

it('covers every published syllabus topic with exactly one selected resource',()=>{
 const all=new Set(packs.flatMap(p=>p.modules.flatMap(m=>m.topics.map(t=>t.id))));
 const youtube=Object.keys(STUDY_VIDEOS), external=Object.keys(STUDY_EXTERNAL_VIDEOS);
 expect(all.size).toBe(166);
 expect(youtube.length+external.length).toBe(all.size);
 expect(new Set([...youtube,...external])).toEqual(all);
 for(const v of Object.values(STUDY_EXTERNAL_VIDEOS)){const u=new URL(v.url);expect(u.protocol).toBe('https:');expect(['nptel.ac.in','www.nptel.ac.in','ebooks.inflibnet.ac.in','www.ateal.ca','neo4j.com','ed.ted.com','www.mindtools.com','www.youtube.com','stattrek.com']).toContain(u.hostname);expect(v.focus.trim()).not.toBe('');}
});

it('routes owner-restricted and unavailable embeds to direct publisher resources',()=>{
 const restricted='rm-22hss203-m5-t5-partial-multiple-correlation',unavailable='rm-22hss203-m3-t1-measurement-scales-noir';
 expect(STUDY_VIDEOS[restricted]).toBeUndefined();
 expect(STUDY_EXTERNAL_VIDEOS[restricted]?.url).toBe('https://www.youtube.com/watch?v=UyyWsctkXaw');
 expect(STUDY_VIDEOS[unavailable]).toBeUndefined();
 expect(STUDY_EXTERNAL_VIDEOS[unavailable]?.url).toBe('https://stattrek.com/video/measurement-scales.html');
});
