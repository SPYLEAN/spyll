/** Local extractive retrieval over explicitly supplied notes. No network, no generated facts. */
const STOP=new Set('a an the is are was were of to in on for and or how what which who why when where does do did can could please explain tell me about give define list show from my notes this that it its'.split(' '));
const terms=(text:string)=>[...new Set(text.toLowerCase().match(/[a-z0-9]+/g)?.filter(t=>t.length>1&&!STOP.has(t))??[])];
export function searchSpilledNotes(notes:string,question:string):string[]{
 const chunks=notes.slice(0,24000).split(/\n+|(?<=[.!?])\s+(?=[A-Z])/).map(s=>s.trim()).filter(Boolean);
 const q=question.trim().toLowerCase().replace(/[.!?]+$/,'');
 if(/^(summari[sz]e( my notes| this| the notes)?|key points|revision points|main points)$/.test(q))return chunks.slice(0,5);
 const tokens=terms(question);if(!tokens.length)return [];
 const scored=chunks.map((text,index)=>{const found=new Set(terms(text));return {text,index,score:tokens.filter(t=>found.has(t)).length};}).filter(x=>x.score>=Math.max(1,Math.ceil(tokens.length*.6)));
 return scored.sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,4).map(x=>x.text);
}
