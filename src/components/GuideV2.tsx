import {useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import {useApp} from '../context/AppContext';
import {useRouter} from '../lib/router';
import {guideFor,readGuideMemory,writeGuideMemory,TOUR_EVENT,takeGuideRequest,type GuideMemory} from '../engines/guideV2';
import {LensCharacter} from './LensCompanion';
import './guide-v2.css';

type Rect={left:number;top:number;width:number;height:number};
function visibleTarget(selector:string){return Array.from(document.querySelectorAll<HTMLElement>(selector)).find(el=>el.getClientRects().length>0&&!el.closest('[hidden]')&&getComputedStyle(el).visibility!=='hidden');}
export default function GuideV2(){
 const {pathname,search,navigate}=useRouter();
 const {ready,attempts,settings,manifest}=useApp();
 const [memory,setMemory]=useState(readGuideMemory);
 const [manual,setManual]=useState('');
 const [rect,setRect]=useState<Rect|null>(null),[blocked,setBlocked]=useState(false),[missing,setMissing]=useState(false);
 const [viewport,setViewport]=useState(()=>({w:window.innerWidth,h:window.innerHeight,top:0,left:0}));
 const panel=useRef<HTMLElement>(null),targetRef=useRef<HTMLElement|null>(null),[panelH,setPanelH]=useState(245);
 const subject=new URLSearchParams(search).get('subject')??pathname.match(/^\/subject\/([^/]+)/)?.[1]??manifest?.subjects[0]?.id??'rm-22hss203';
 const page=useMemo(()=>guideFor(pathname,search,subject),[pathname,search,subject]);
 const index=page?Math.min(memory.positions[page.id]??0,page.steps.length-1):0;
 const step=page?.steps[index];
 const allowed=ready&&!pathname.startsWith('/exam/')&&!pathname.startsWith('/studio')&&!attempts.some(a=>a.timed&&a.phase==='in_progress');
 const active=Boolean(allowed&&page&&step&&(manual===page.id||(memory.enabled&&!memory.seen.includes(page.id))));
 const reduced=settings.reducedMotion||settings.mode==='reading'||settings.mode==='stress'||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const commit=(fn:(m:GuideMemory)=>GuideMemory)=>setMemory(m=>{const next=fn(m);writeGuideMemory(next);return next});
 useEffect(()=>{
  // Retain a replay only on the page where the user explicitly requested it.
  setManual(previous=>previous===page?.id?previous:'');
  const request=()=>{
   const pending=takeGuideRequest();
   if(!pending)return;
   if(pending.mode!=='replay'){setManual('');setMemory(readGuideMemory());return;}
   if(page&&pending.pathname===pathname){
    setManual(page.id);
    commit(m=>({...m,positions:{...m.positions,[page.id]:0}}));
   }
  };
  window.addEventListener(TOUR_EVENT,request);
  request();
  return()=>window.removeEventListener(TOUR_EVENT,request);
 },[page,pathname]);
 function finish(next=false){if(!page)return;commit(m=>({...m,seen:[...new Set([...m.seen,page.id])],positions:{...m.positions,[page.id]:0}}));setManual('');if(next&&page.next)navigate(page.next);}
 function move(delta:number){if(!page)return;commit(m=>({...m,positions:{...m.positions,[page.id]:Math.min(page.steps.length-1,Math.max(0,index+delta))}}));}
 const actionRef=useRef(()=>{});actionRef.current=()=>{if(!page)return;if(index<page.steps.length-1)move(1);else finish();};
 useEffect(()=>{
  if(!active||!step)return;
  let frame=0,found=false,previous:HTMLElement|undefined,openedAt=Date.now();
  let interactionTimer:number|undefined;
  const interaction=()=>{if(step.advance){clearTimeout(interactionTimer);interactionTimer=window.setTimeout(()=>actionRef.current(),0)}};
  function measure(){
   frame=0;
   const vv=window.visualViewport,w=vv?.width??innerWidth,h=vv?.height??innerHeight,top=vv?.offsetTop??0,left=vv?.offsetLeft??0;
   setViewport(v=>v.w===w&&v.h===h&&v.top===top&&v.left===left?v:{w,h,top,left});
   const modal=Array.from(document.querySelectorAll<HTMLElement>('dialog[open],[aria-modal="true"]:not([hidden])')).some(el=>!el.closest('[hidden],[aria-hidden="true"],[inert]')&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden');
   setBlocked(modal);if(modal){setRect(null);return;}
   const el=visibleTarget(step!.target);
   if(el!==previous){previous?.removeEventListener(step!.advance??'click',interaction);previous=el;targetRef.current=el??null;if(el&&step!.advance)el.addEventListener(step!.advance,interaction,{once:true});}
   if(!el){setRect(null);setMissing(Date.now()-openedAt>1800);return;}
   setMissing(false);
   if(!found){found=true;el.scrollIntoView({block:'center',inline:'nearest',behavior:'auto'});}
   // In short landscape viewports annotate the primary action rather than the wide action group.
   const anchor=step!.id==='desk-actions'&&w>=640&&h<=520
    ?Array.from(el.querySelectorAll<HTMLElement>('a[href],button:not([disabled])')).find(node=>node.getClientRects().length>0&&getComputedStyle(node).visibility!=='hidden')??el:el;
   const b=anchor.getBoundingClientRect(),l=Math.max(left+4,b.left-5),t=Math.max(top+4,b.top-5),r=Math.min(left+w-4,b.right+5),bottom=Math.min(top+h-4,b.bottom+5);
   if(r<=l||bottom<=t){setRect(null);return;}
   const next={left:l,top:t,width:r-l,height:bottom-t};
   setRect(old=>old&&Object.keys(next).every(k=>Math.abs(old[k as keyof Rect]-next[k as keyof Rect])<1)?old:next);
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure)};
  const observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','hidden','aria-hidden','class']});
  window.addEventListener('scroll',schedule,true);window.addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);window.visualViewport?.addEventListener('scroll',schedule);
  const retry=window.setTimeout(schedule,1900);schedule();
  return()=>{observer.disconnect();cancelAnimationFrame(frame);clearTimeout(retry);clearTimeout(interactionTimer);previous?.removeEventListener(step.advance??'click',interaction);window.removeEventListener('scroll',schedule,true);window.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('scroll',schedule);targetRef.current=null;};
 },[active,step,reduced]);
 useLayoutEffect(()=>{const node=panel.current;if(!node||!active||blocked)return;const resize=()=>setPanelH(Math.max(node.getBoundingClientRect().height,node.scrollHeight+node.offsetHeight-node.clientHeight));resize();const ob=new ResizeObserver(resize);ob.observe(node);return()=>ob.disconnect()},[active,blocked,step]);
 useEffect(()=>{if(!active||blocked)return;const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.defaultPrevented){setManual('');commit(m=>({...m,enabled:false}));}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[active,blocked]);
 if(!active||!page||!step||blocked)return null;
 const pad=12,gap=18,safeTop=viewport.top+pad,safeBottom=viewport.top+viewport.h-(viewport.w<768?78:16);
 const fullHeight=Math.max(80,safeBottom-safeTop);
 const below=rect?Math.max(0,safeBottom-rect.top-rect.height-gap):fullHeight,above=rect?Math.max(0,rect.top-gap-safeTop):0;
 const roomRight=rect?viewport.left+viewport.w-pad-rect.left-rect.width-gap:0,roomLeft=rect?rect.left-viewport.left-pad-gap:0;
 // A narrower side annotation is preferable to covering the feature in landscape.
 const side=Boolean(rect&&viewport.w>=640&&Math.max(roomRight,roomLeft)>=268);
 const onRight=roomRight>=roomLeft;
 const width=Math.min(viewport.w-2*pad,side?Math.min(340,Math.max(roomRight,roomLeft)):340);
 const useBelow=below>=panelH||below>=above;
 const available=side?fullHeight:Math.max(below,above);
 const maxHeight=Math.min(fullHeight,Math.max(available,panelH));
 const actualHeight=Math.min(panelH,maxHeight);
 const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
 const left=side&&rect?(onRight?rect.left+rect.width+gap:rect.left-width-gap):clamp(rect?rect.left+rect.width/2-width/2:viewport.left+viewport.w-width-pad,viewport.left+pad,viewport.left+viewport.w-width-pad);
 const desiredTop=side&&rect?rect.top+rect.height/2-actualHeight/2:!rect?safeTop:useBelow?rect.top+rect.height+gap:rect.top-actualHeight-gap;
 const top=clamp(desiredTop,safeTop,safeBottom-actualHeight);
 const panelStyle:CSSProperties={left,top,width,maxHeight};
 // Connect the closest edges only when separated. Never draw through content.
 let connector:{x1:number;y1:number;x2:number;y2:number}|null=null;
 if(rect){
  if(left>=rect.left+rect.width+4||left+width<=rect.left-4){
   const right=left>=rect.left+rect.width+4;
   const y=clamp(rect.top+rect.height/2,top+12,top+actualHeight-12);
   connector={x1:right?rect.left+rect.width:rect.left,y1:clamp(y,rect.top,rect.top+rect.height),x2:right?left:left+width,y2:y};
  }else if(top>=rect.top+rect.height+4||top+actualHeight<=rect.top-4){
   const down=top>=rect.top+rect.height+4;
   const x=clamp(rect.left+rect.width/2,left+12,left+width-12);
   connector={x1:clamp(x,rect.left,rect.left+rect.width),y1:down?rect.top+rect.height:rect.top,x2:x,y2:down?top:top+actualHeight};
  }
 }
 return <div className="v2-guide-layer" data-reduced={reduced}>
 {rect&&<div key={step.id} className="v2-guide-spot" style={rect} aria-hidden="true"/>}
 {connector&&<svg key={'line-'+step.id} className="v2-guide-connector" aria-hidden="true" focusable="false" width="100%" height="100%">
  <path d={`M ${connector.x1} ${connector.y1} L ${connector.x2} ${connector.y2}`} pathLength={1}/>
  <circle cx={connector.x1} cy={connector.y1} r={3}/>
 </svg>}
 <section ref={panel} className="v2-guide-panel" style={panelStyle} role="region" aria-label="Lens interactive guide">
  <div className="v2-guide-head"><LensCharacter size={36} mood="guide"/><div><span className="v2-guide-eyebrow">LENS GUIDE <span>· {index+1}/{page.steps.length}</span></span><h2 key={step.id}>{step.title}</h2></div><button className="btn btn-secondary btn-sm" type="button" aria-label="Pause guide" onClick={()=>{setManual('');commit(m=>({...m,enabled:false}))}}>×</button></div>
  <div className="v2-guide-description" aria-live="polite" aria-atomic="true"><p key={step.id}>{step.body}</p></div>
  {!rect&&<small>{missing?'This control is not available on this screen yet. You can skip this step.':'Finding the control…'}</small>}
  {step.id==='desk-focus'&&<button type="button" className="btn btn-secondary btn-sm" onClick={()=>window.dispatchEvent(new Event('spyll:focus-guide-open'))}>Open focus tour</button>}
 <div className="v2-guide-progress" aria-hidden="true">{page.steps.map((x,i)=><span key={x.id} data-active={i<=index}/>)}</div>
  <div className="row-wrap v2-guide-actions"><button type="button" className="btn btn-secondary btn-sm" disabled={index===0} onClick={()=>move(-1)}>Back</button>{rect&&<button type="button" className="btn btn-secondary btn-sm" onClick={()=>{const el=targetRef.current;if(!el)return;const selector='button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),summary,[tabindex="0"]';const focusable=el.matches(selector)?el:el.querySelector<HTMLElement>(selector);(focusable??el).focus({preventScroll:true})}}>Focus control</button>}<button type="button" className="btn btn-primary btn-sm" onClick={()=>index===page.steps.length-1?finish(Boolean(page.next)):move(1)}>{index===page.steps.length-1?(page.next?'Next feature':'Finish'):'Next'}</button>{index===page.steps.length-1&&page.next&&<button type="button" className="btn btn-secondary btn-sm" onClick={()=>finish()}>Finish here</button>}</div>
  <div className="row-between"><button type="button" className="v2-guide-text" onClick={()=>finish()}>Skip this guide</button><button type="button" className="v2-guide-text" onClick={()=>{setManual('');commit(m=>({...m,enabled:false}))}}>Turn off guides</button></div>
 </section></div>
}
