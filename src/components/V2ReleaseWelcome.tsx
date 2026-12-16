import {useEffect,useRef,useState} from 'react';
import {useApp} from '../context/AppContext';
import {useRouter} from '../lib/router';
import {readGuideMemory,writeGuideMemory,requestGuide} from '../engines/guideV2';
import {LensCharacter} from './LensCompanion';
import './v2-release-welcome.css';

export const V2_WELCOME_KEY='spyll.release.v2.seen';
// The final release build enables the host. Keep the showcase accurate to verified features.
const highlights=[
 {tag:'01',title:'Meet Lens',body:'Ask syllabus questions, find matching answers and shortlist questions by marks.'},
 {tag:'02',title:'A simpler study desk',body:'Learn, revise and practise with fewer distractions.'},
 {tag:'03',title:'Your Study Spaces',body:'Build a study plan, save your materials and continue from the same step.'},
 {tag:'04',title:'Your focus, your way',body:'Nine lo-fi tracks, a floating radio, independent rain and wind volumes, and a saved countdown.'},
 {tag:'05',title:'Review your exam',body:'Compare available post-exam model answers and estimate your marks.'},
 {tag:'06',title:'Study your way',body:'Light, Dark, Reading and Stress modes, plus separate ASK learning styles.'},
 {tag:'07',title:'Let Lens guide you',body:'Follow highlighted controls, explore the focus room, skip steps or replay guidance.'},
];
function seen(){try{return localStorage.getItem(V2_WELCOME_KEY)==='1'}catch{return false}}
export default function V2ReleaseWelcome(){
 const {ready,attempts,settings}=useApp();
 const {pathname,search,navigate}=useRouter();
 const replayRequested=new URLSearchParams(search).get('welcome')==='replay';
 const [requested,setRequested]=useState(()=>!seen());
 const show=requested||replayRequested;
 const dialog=useRef<HTMLDialogElement>(null);
 const allowed=ready&&!pathname.startsWith('/exam/')&&!pathname.startsWith('/studio')&&!attempts.some(a=>a.timed&&a.phase==='in_progress');
 useEffect(()=>{const replay=()=>setRequested(true);window.addEventListener('spyll:v2-replay',replay);return()=>window.removeEventListener('spyll:v2-replay',replay)},[]);
 useEffect(()=>{
  const node=dialog.current;
  if(!show||!allowed||!node)return;
  let timer:number|undefined;
  const present=()=>{if(!node.isConnected||node.open)return;const blocker=Array.from(document.querySelectorAll<HTMLElement>('dialog[open],[aria-modal="true"]')).some(el=>el!==node&&!el.closest('[hidden],[aria-hidden="true"],[inert]')&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden');if(blocker){timer=window.setTimeout(present,150);return;}try{node.showModal()}catch{timer=window.setTimeout(present,150)}};
  const frame=requestAnimationFrame(present);
  return()=>{cancelAnimationFrame(frame);if(timer!==undefined)clearTimeout(timer);if(node.open)node.close()};
 },[show,allowed,pathname]);
 function finish(tour:boolean){try{localStorage.setItem(V2_WELCOME_KEY,'1');}catch{}
  dialog.current?.close();setRequested(false);
  if(replayRequested&&!tour){const params=new URLSearchParams(search);params.delete('welcome');navigate(pathname+(params.size?'?'+params.toString():''),{replace:true})}
  if(tour){writeGuideMemory({...readGuideMemory(),enabled:true,seen:[],positions:{}});requestGuide('enable');navigate('/dashboard')}
 }
 if(!allowed||!show)return null;
 return <dialog ref={dialog} className="v2-welcome" aria-labelledby="v2-welcome-title" data-reduced={settings.reducedMotion||settings.mode==='reading'||settings.mode==='stress'} onCancel={e=>{e.preventDefault();finish(false)}}>
  <div className="v2-welcome-inner">
   <header className="v2-welcome-top"><span className="signature-eyebrow">SPYLL. / RELEASE 02</span><button type="button" className="btn btn-secondary btn-sm v2-skip" onClick={()=>finish(false)}>Skip intro</button></header>
   <div className="v2-welcome-scroll" tabIndex={0} aria-label="V2 introduction and features">
   <div className="v2-welcome-art"><div className="v2-orbit" aria-hidden="true"/><div className="v2-mascot"><LensCharacter size={152} mood="welcome"/></div><span className="v2-stamp">VERSION 02</span></div>
   <div className="v2-welcome-copy"><span className="signature-eyebrow">A NEW CHAPTER / SPYLL.</span><h1 id="v2-welcome-title">Welcome to<br/>spyll. <span>V2</span></h1><p>Less confusion. More learning. Same you.</p></div>
   <section className="v2-highlights" aria-label="What's new in V2">{highlights.map(item=><article key={item.tag}><span>{item.tag}</span><div><h2>{item.title}</h2><p>{item.body}</p></div></article>)}</section>
   </div>
   <footer className="v2-welcome-footer"><div className="v2-actions"><button type="button" className="btn btn-primary" onClick={()=>finish(true)}>Show me around</button><button type="button" className="btn btn-secondary" onClick={()=>finish(false)}>Start studying</button></div>
   <small className="v2-note">Replay the welcome from Coming Soon. Your study progress stays yours.</small></footer>
  </div>
 </dialog>;
}
