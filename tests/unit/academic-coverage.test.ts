import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {STUDY_VIDEOS,STUDY_EXTERNAL_VIDEOS} from '../../src/lib/studyVideos';
const manifest=JSON.parse(readFileSync('public/content/manifest.json','utf8'));
const source=readFileSync('src/components/VisualLesson.tsx','utf8');
const maps=JSON.parse(source.match(/const TOPIC_MAPS:Record<string,Diagram>=(\{[\s\S]*?\});/)![1]!);
describe('academic coverage',()=>{
 const allIds=new Set<string>();
 for(const entry of manifest.subjects){
  const pack=JSON.parse(readFileSync('public'+entry.url,'utf8'));
  const topics=pack.modules.flatMap((m:{topics:{id:string}[]})=>m.topics);
  for(const t of topics)allIds.add(t.id);
  it(entry.shortCode+' has exact topic practice, visuals and video/resource mappings',()=>{
   for(const topic of topics){
    expect(pack.questions.some((q:{topicId:string;type:string})=>q.topicId===topic.id&&q.type==='mcq'),topic.id).toBe(true);
    const video=STUDY_VIDEOS[topic.id],external=STUDY_EXTERNAL_VIDEOS[topic.id];
    expect(Boolean(video||external),topic.id).toBe(true);
    if(video){expect(video.id).toMatch(/^[A-Za-z0-9_-]{11}$/);expect(video.title).toBeTruthy();expect(video.focus).toBeTruthy();}
    if(external){expect(new URL(external.url).protocol).toBe('https:');expect(external.title).toBeTruthy();expect(external.focus).toBeTruthy();}
    const diagram=maps[topic.id];
    expect(diagram,topic.id).toBeDefined();
    expect(['flow','compare']).toContain(diagram[1]);
    expect(diagram[2].length).toBeGreaterThanOrEqual(2);
    expect(diagram[2].every((node:string)=>node.includes('|')&&node.split('|')[0]?.trim()&&node.split('|')[1]?.trim())).toBe(true);
   }
  });
 }
 it('does not orphan visual topic identifiers',()=>expect(Object.keys(maps).sort()).toEqual([...allIds].sort()));
});
