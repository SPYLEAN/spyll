import {useEffect,useRef,type RefObject} from 'react';
import type {StudyReadingPosition} from '../lib/db';

type Checkpoint={taskId:string;position:StudyReadingPosition};
function scrollRoot(node:HTMLElement):HTMLElement|Window{
 for(let el=node.parentElement;el&&el!==document.body;el=el.parentElement){
  if(/auto|scroll/.test(getComputedStyle(el).overflowY)&&el.scrollHeight>el.clientHeight+1)return el;
 }
 return window;
}
function bounds(root:HTMLElement|Window){return root instanceof HTMLElement?{top:root.getBoundingClientRect().top,height:root.clientHeight}:{top:0,height:window.innerHeight};}
function anchors(node:HTMLElement){return Array.from(node.querySelectorAll<HTMLElement>('[data-reading-anchor]')).filter(el=>el.getClientRects().length>0);}
function capture(node:HTMLElement,packVersion:string):StudyReadingPosition|null{
 const root=scrollRoot(node),{top,height}=bounds(root),box=node.getBoundingClientRect();
 if(box.bottom<=top||box.top>=top+height)return null;
 const items=anchors(node);if(!items.length)return null;
 const anchor=items.reduce((best,el)=>el.getBoundingClientRect().top<=top+24?el:best,items[0]!);
 return {packVersion,anchor:anchor.dataset.readingAnchor!,offset:Math.round(anchor.getBoundingClientRect().top-top),openSections:Array.from(node.querySelectorAll<HTMLDetailsElement>('details[data-reading-key][open]')).map(el=>el.dataset.readingKey!).slice(0,100)};
}
export function useStudyReadingPosition(nodeRef:RefObject<HTMLElement|null>,taskId:string|undefined,packVersion:string|undefined,saved:StudyReadingPosition|undefined,onSave:(checkpoint:Checkpoint)=>void){
 const latest=useRef({saved,onSave});latest.current={saved,onSave};
 const snapshotRef=useRef<()=>Checkpoint|null>(()=>null);
 useEffect(()=>{
  const node=nodeRef.current;if(!node||!taskId||!packVersion){snapshotRef.current=()=>null;return;}
  const root=scrollRoot(node);let restoring=true,frame=0,secondFrame=0,timer:number|undefined,pending:Checkpoint|null=null;
  const snapshot=():Checkpoint|null=>{if(restoring)return null;const position=capture(node,packVersion);return position?{taskId,position}:null;};
  snapshotRef.current=snapshot;
  const flush=()=>{if(pending){const next=pending;pending=null;latest.current.onSave(next);}};
  const schedule=()=>{if(restoring)return;const next=snapshot();if(next)pending=next;clearTimeout(timer);timer=window.setTimeout(flush,650);};
  const position=latest.current.saved;
  if(position?.packVersion===packVersion){
   for(const detail of node.querySelectorAll<HTMLDetailsElement>('details[data-reading-key]'))detail.open=position.openSections.includes(detail.dataset.readingKey!);
  }
  frame=requestAnimationFrame(()=>{secondFrame=requestAnimationFrame(()=>{
   if(position?.packVersion===packVersion){
    const anchor=anchors(node).find(el=>el.dataset.readingAnchor===position.anchor);
    if(anchor){const currentRoot=scrollRoot(node),delta=anchor.getBoundingClientRect().top-bounds(currentRoot).top-position.offset;currentRoot.scrollBy({top:delta,behavior:'instant'});}
   }
   restoring=false;
  })});
  root.addEventListener('scroll',schedule,{passive:true});node.addEventListener('toggle',schedule,true);
  const pagehide=()=>{pending=snapshot()??pending;flush()};
  window.addEventListener('pagehide',pagehide);
  return()=>{cancelAnimationFrame(frame);cancelAnimationFrame(secondFrame);clearTimeout(timer);root.removeEventListener('scroll',schedule);node.removeEventListener('toggle',schedule,true);window.removeEventListener('pagehide',pagehide);snapshotRef.current=()=>null;flush();};
 },[nodeRef,taskId,packVersion]);
 return snapshotRef;
}
