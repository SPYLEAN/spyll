import type {TopicItem} from '../schema/contentPack';
const clipped=/(?:…|\.{3})\s*$/u;
/** Restore compiler-shortened headings only from matching original topic passages.
 * Do not invent summaries or infer missing academic facts. */
export function recallHeaders(topic:TopicItem):string[]{
 const headers=topic.headers.map(h=>h.trim()).filter(Boolean);
 const sources=[topic.meaning,topic.simpleExplanation,topic.detailedExplanation,topic.quickSummary,...topic.definitions];
 const restored=headers.map((h,i)=>{
  if(!clipped.test(h))return h;
  const prefix=h.replace(clipped,'').trimEnd();
  if(!prefix)return h;
  for(const source of sources){
   const start=source.indexOf(prefix);if(start<0)continue;
   const from=start+prefix.length;
   // A later heading identifies the next original sentence when available.
   const next=headers.slice(i+1).map(n=>source.indexOf(n.replace(clipped,'').trimEnd(),from)).filter(n=>n>=from);
   const following=source.slice(from);
   const sentence=following.search(/[.!?](?=\s|$)|\n/u);
   const end=Math.min(source.length,...next,sentence<0?source.length:from+sentence+1);
   return source.slice(start,end).trim();
  }
  return h; // Preserve honest source gap if a future imported pack has no match.
 });
 return [...new Set(restored.filter(Boolean))];
}
