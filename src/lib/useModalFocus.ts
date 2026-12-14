import {useEffect,useRef} from 'react';

const FOCUSABLE='a[href],button,input,select,textarea,summary,[tabindex],[contenteditable="true"]';
function focusable(root:HTMLElement):HTMLElement[]{
 return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el=>el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[hidden],[inert],[aria-hidden="true"]')&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden');
}
const openRoots:HTMLElement[]=[];
let originalOverflow:string|null=null;

/** Focus containment and restoration for the two custom overlays. Native dialog is used elsewhere. */
export function useModalFocus(active:boolean,onClose:()=>void){
 const ref=useRef<HTMLDivElement>(null);
 const closeRef=useRef(onClose);
 closeRef.current=onClose;
 useEffect(()=>{
  const root=ref.current;
  if(!active||!root)return;
  const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
  if(openRoots.length===0){originalOverflow=document.body.style.overflow;document.body.style.overflow='hidden';}
  openRoots.push(root);
  root.focus({preventScroll:true});
  const first=focusable(root).find(el=>el.getAttribute('aria-label')?.startsWith('Close'))??focusable(root)[0];
  first?.focus({preventScroll:true});
  const isTop=()=>openRoots[openRoots.length-1]===root&&!document.querySelector('dialog[open]');
  const onKey=(e:KeyboardEvent)=>{
   if(!isTop())return;
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeRef.current();return;}
   if(e.key!=='Tab')return;
   const all=focusable(root),first=all[0],last=all[all.length-1];
   if(!first||!last){e.preventDefault();root.focus();return;}
   if(!root.contains(document.activeElement)||document.activeElement===root||(e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){
    e.preventDefault();(e.shiftKey?last:first).focus();
   }
  };
  const onFocus=(e:FocusEvent)=>{if(isTop()&&e.target instanceof Node&&!root.contains(e.target))(focusable(root)[0]??root).focus({preventScroll:true});};
  document.addEventListener('keydown',onKey,true);document.addEventListener('focusin',onFocus,true);
  return ()=>{
   document.removeEventListener('keydown',onKey,true);document.removeEventListener('focusin',onFocus,true);
   const wasTop=openRoots[openRoots.length-1]===root;const index=openRoots.indexOf(root);if(index>=0)openRoots.splice(index,1);
   if(openRoots.length===0&&originalOverflow!==null){document.body.style.overflow=originalOverflow;originalOverflow=null;}
   if(wasTop&&previous?.isConnected&&previous.getClientRects().length>0)previous.focus({preventScroll:true});
  };
 },[active]);
 return ref;
}
