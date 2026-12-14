import {useEffect,useRef,useState} from 'react';
import {useRouter} from '../lib/router';
import {createClientSubmissionId,submitSpillToBackend} from '../lib/spillStore';
import {readReviewState,saveReviewState,reviewMessage,REVIEW_AFTER_MS} from '../lib/studentReview';
import {Icon} from './Icon';
import {useApp} from '../context/AppContext';

export default function StudentReview(){
 const {pathname}=useRouter();const {settings}=useApp();
 const dialog=useRef<HTMLDialogElement>(null);
 const [prompt,setPrompt]=useState(false),[stars,setStars]=useState(0),[comment,setComment]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[sent,setSent]=useState(false),[shareStatus,setShareStatus]=useState('');
 const id=useRef(createClientSubmissionId());
 const eligible=!pathname.startsWith('/studio')&&!pathname.startsWith('/exam/')&&pathname!=='/'&&pathname!=='/index.html'&&settings.mode!=='stress';
 useEffect(()=>{
  if(!eligible){dialog.current?.close();setPrompt(false);return;}
  let last=Date.now(),lastInteraction=Date.now();
  const activity=()=>{lastInteraction=Date.now()};
  const evaluate=()=>{
   const now=Date.now(),delta=Math.min(5000,Math.max(0,now-last));last=now;
   const state=readReviewState();
   if(state.submitted||now<state.dismissedUntil)return;
   if(document.visibilityState!=='visible'||!document.hasFocus()||now-lastInteraction>120000)return;
   state.activeMs=Math.min(REVIEW_AFTER_MS,state.activeMs+delta);
   if(!saveReviewState(state))return;
   if(state.activeMs>=REVIEW_AFTER_MS&&!document.querySelector('[aria-modal="true"],dialog[open]'))setPrompt(true);
  };
  const timer=window.setInterval(evaluate,5000);
  for(const event of ['pointerdown','keydown','scroll','touchstart'])window.addEventListener(event,activity,{passive:true});
  const manual=()=>{if(!document.querySelector('[aria-modal="true"],dialog[open]')){setPrompt(true);dialog.current?.showModal()}};
  window.addEventListener('spyll:review',manual);
  return()=>{clearInterval(timer);for(const event of ['pointerdown','keydown','scroll','touchstart'])window.removeEventListener(event,activity);window.removeEventListener('spyll:review',manual)};
 },[eligible]);
 useEffect(()=>{if(prompt&&eligible&&!dialog.current?.open&&!document.querySelector('[aria-modal="true"],dialog[open]'))dialog.current?.showModal()},[prompt,eligible]);
 function dismiss(){const s=readReviewState();saveReviewState({...s,dismissedUntil:Date.now()+7*86400000});dialog.current?.close();setPrompt(false)}
 async function submit(){
  if(!stars||busy||sent)return;setBusy(true);setStatus('');
  try{const result=await submitSpillToBackend({clientSubmissionId:id.current,category:'website_feedback',message:reviewMessage(stars,comment),isAnonymous:true,includeContext:false,attachments:[]});
   if(result.outcome==='validation_error'){setStatus(result.errors.join(' '));return}
   const s=readReviewState();saveReviewState({...s,submitted:true});
   setSent(true);setStatus(result.outcome==='delivered'?'Thanks! Your review reached the spyll. team.':'Review saved on this device. It has not reached the team yet.');
  }catch{setStatus('Unable to save your review. Please retry.')}finally{setBusy(false)}
 }
 async function share(){
  const url='https://spyll-sooty.vercel.app/';setShareStatus('');
  try{if(navigator.share){await navigator.share({title:'spyll. | Your syllabus. Decoded.',text:'Study for JAIN Semester 5 with me on spyll.',url});setShareStatus('Thanks for sharing!');return}if(navigator.clipboard){await navigator.clipboard.writeText(url);setShareStatus('Link copied. Send it to your friends.');return}}catch(e){if(e instanceof Error&&e.name==='AbortError')return}
  setShareStatus('Share this link: '+url);
 }
 return <dialog ref={dialog} className="student-review-dialog" aria-labelledby="student-review-title" onCancel={e=>{e.preventDefault();dismiss()}}>
  <div className="student-review-body">
   <div className="row-between"><span className="badge badge-pink">YOUR VOICE MATTERS</span><button type="button" className="btn-icon" aria-label="Close review" onClick={dismiss}><Icon name="close" size={18}/></button></div>
   <img src="/assets/mascots/spyll-chat-bubble-v1.webp" width={74} height={74} alt="" className="review-mascot"/>
   <h2 id="student-review-title">{sent?'Thank you for helping us grow.':'How is spyll. treating you?'}</h2>
   <p>Good, bad, or somewhere in between. Help us make studying better.</p>
   {!sent&&<><div className="review-stars" role="group" aria-label="Rate spyll out of five stars">{[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={n+' out of 5 stars'} aria-pressed={stars===n} onClick={()=>setStars(n)} className={n<=stars?'filled':''}><svg viewBox="0 0 24 24" width="31" height="31" aria-hidden="true"><path d="M12 2.6 15 8.7l6.7 1-4.8 4.7 1.1 6.6-6-3.1-6 3.1 1.1-6.6L2.3 9.7l6.7-1z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/></svg></button>)}</div>
   <label className="label" htmlFor="student-review-text">Anything you want us to improve? (optional)</label><textarea id="student-review-text" className="textarea" maxLength={1500} value={comment} onChange={e=>setComment(e.target.value)} placeholder="Tell us what worked or what didn't."/>
   <p className="review-privacy">Anonymous. No study answers or browsing history are sent with your review.</p>
   <button type="button" className="btn btn-primary" disabled={!stars||busy} onClick={()=>void submit()}>{busy?'Saving…':'Send review'}</button></>}
   {status&&<div role="status" className="notice-box info">{status}</div>}
   <button type="button" className="btn btn-secondary" onClick={()=>void share()}>Share spyll. with friends <Icon name="arrow-right" size={16}/></button>
   {shareStatus&&<p role="status" className="review-privacy">{shareStatus}</p>}
   <button type="button" className="btn btn-sm btn-soft" onClick={dismiss}>{sent?'Back to studying':'Maybe later'}</button>
  </div>
 </dialog>
}
