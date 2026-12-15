import {useState} from 'react';
import {readGuideMemory} from '../engines/guideV2';
import {LensCharacter} from './LensCompanion';
import './guide-v2.css';
const KEY='spyll.guide.inline.v2';
function seen(id:string){try{return (JSON.parse(localStorage.getItem(KEY)??'[]') as string[]).includes(id)}catch{return false}}
function mark(id:string){try{const old=JSON.parse(localStorage.getItem(KEY)??'[]');localStorage.setItem(KEY,JSON.stringify([...new Set([...(Array.isArray(old)?old:[]),id])]))}catch{}}
export function GuideInline({id,steps}:{id:string;steps:string[]}){
 const [open,setOpen]=useState(()=>readGuideMemory().enabled&&!seen(id));
 const [index,setIndex]=useState(0);
 if(import.meta.env.VITE_V2_WELCOME!=='true'||!steps.length)return null;
 function finish(){mark(id);setOpen(false);setIndex(0)}
 return <aside className="v2-inline-guide" aria-label="Lens contextual help">
  {!open?<button className="btn btn-secondary btn-sm" type="button" onClick={()=>setOpen(true)}>Show me how</button>:<div className="stack-sm"><div className="row" style={{alignItems:'center',gap:8}}><LensCharacter size={42} mood={index===steps.length-1?'explaining':'guide'}/><div><strong>Lens tip · {index+1}/{steps.length}</strong><p style={{margin:'4px 0'}} aria-live="polite">{steps[index]}</p></div></div><div className="row-wrap"><button className="btn btn-secondary btn-sm" type="button" disabled={!index} onClick={()=>setIndex(i=>i-1)}>Back</button><button className="btn btn-primary btn-sm" type="button" onClick={()=>index===steps.length-1?finish():setIndex(i=>i+1)}>{index===steps.length-1?'Got it':'Next tip'}</button><button className="btn btn-secondary btn-sm" type="button" onClick={finish}>Skip tips</button></div></div>}
 </aside>
}
