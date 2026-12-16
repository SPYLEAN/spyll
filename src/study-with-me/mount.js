import {TIMER_KEY,MIX_KEY,AUDIO_OWNER_KEY,MAX_MINUTES,freshTimer,normalizeTimer,remainingMs,startTimer,pauseTimer,finishTimer,phaseFor,formatCountdown,formatDuration} from './timer.js';
import {AmbienceMixer,TRACK_TITLES} from './audio.js';
import {subscribeSpaceTimer,toggleSpaceTimer} from './space-timer.js';
const ICONS={
 play:'<path d="M9 5l11 7-11 7z" fill="currentColor" stroke="none"/>',
 pause:'<path d="M8 5v14M16 5v14"/>',
 sound:'<path d="M3 9v6h4l5 4V5L7 9zM15 9q4 3 0 6M18 6q7 6 0 12"/>',
 mute:'<path d="M3 9v6h4l5 4V5L7 9zM16 9l5 6m0-6-5 6"/>',
 expand:'<path d="M5 15l7-7 7 7"/>',
 next:'<path d="M6 5l10 7-10 7z" fill="currentColor" stroke="none"/><path d="M18 5v14"/>',
 previous:'<path d="M18 5L8 12l10 7z" fill="currentColor" stroke="none"/><path d="M6 5v14"/>',
 music:'<path d="M9 18V5l11-2v13M9 18c0 4-7 4-7 1s7-4 7-1M20 16c0 4-7 4-7 1s7-4 7-1"/>',
 close:'<path d="M6 6l12 12M18 6L6 18"/>'
};
const icon=(name)=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[name]+'</svg>';
const LABELS={flow:'DEEP FOCUS FLOW',stretch:'FINAL STRETCH',crunch:'WRAPPING UP · REVIEW MISTAKES',complete:'SESSION COMPLETE'};
const safeRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}};
const safeWrite=(key,val)=>{try{localStorage.setItem(key,JSON.stringify(val));return true}catch{return false}};
const safeOwner=()=>{try{return localStorage.getItem(AUDIO_OWNER_KEY)}catch{return null}};
const clamp=(v,def)=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):def;
const CHANNELS=['lofi','rain','wind'];
const PRESETS={music:{lofi:.65,rain:0,wind:0},rain:{lofi:0,rain:.55,wind:0},calm:{lofi:.4,rain:.35,wind:.15},focus:{lofi:.65,rain:.12,wind:0},silent:{lofi:0,rain:0,wind:0}};
function readMix(){const m=safeRead(MIX_KEY,{});return {enabled:Object.fromEntries(CHANNELS.map(k=>[k,m.enabled?.[k]!==false])),custom:m.custom&&typeof m.custom==='object'?m.custom:null,lofi:clamp(m.lofi,.65),rain:clamp(m.rain,.35),wind:clamp(m.wind,.20),track:Number.isInteger(m.track)&&m.track>=0&&m.track<TRACK_TITLES.length?m.track:0,master:clamp(m.master,1),shuffle:m.shuffle===true,repeat:m.repeat===true,chime:m.chime!==false};}
function effectiveMix(m){return {...m,...Object.fromEntries(CHANNELS.map(k=>[k,m.enabled[k]?m[k]:0]))};}
const template=`
<div class="swm-bar" role="group" aria-label="Study With Me timer">
  <button type="button" class="swm-expand swm-clock-button" data-action="expand" aria-label="Open Study With Me" aria-expanded="false"><i class="swm-dot" aria-hidden="true"></i><span class="swm-mini-text"><span class="swm-mini-title">Study with me</span><span class="swm-mini-clock">01:00:00</span></span></button>
  <button type="button" class="swm-icon" data-action="toggle" aria-label="Start study timer">${icon('play')}</button>
  <button type="button" class="swm-icon" data-action="sound" aria-label="Enable ambience" aria-pressed="false">${icon('mute')}</button>
  <button type="button" class="swm-icon swm-radio-open" data-action="radio-show" aria-label="Show floating music player" hidden>${icon('music')}</button>
  <button type="button" class="swm-icon" data-action="expand" aria-label="Expand Study With Me" aria-expanded="false">${icon('expand')}</button>
</div>
<section class="swm-floating" role="region" aria-label="Floating music player" hidden>
  <div class="swm-float-head"><button type="button" class="swm-drag" aria-label="Move floating music player with arrow keys" title="Drag to move; arrow keys to move; Home to reset"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor"><circle cx="6" cy="4" r="1.3"/><circle cx="12" cy="4" r="1.3"/><circle cx="6" cy="9" r="1.3"/><circle cx="12" cy="9" r="1.3"/><circle cx="6" cy="14" r="1.3"/><circle cx="12" cy="14" r="1.3"/></svg></button>
    <div class="swm-float-art" aria-hidden="true">${icon('music')}</div>
    <div class="swm-float-info"><span class="swm-kicker">SPYLL. RADIO</span><strong class="swm-float-title"></strong><span class="swm-float-meta"></span></div>
    <button type="button" class="swm-icon" data-action="radio-size" aria-label="Expand floating music player" aria-expanded="false">${icon('expand')}</button>
    <button type="button" class="swm-icon" data-action="radio-hide" aria-label="Hide floating music player" title="Hide player; music continues">${icon('close')}</button>
  </div>
  <div class="swm-float-transport">
    <button type="button" class="swm-icon" data-action="previous" aria-label="Previous song">${icon('previous')}</button>
    <button type="button" class="swm-icon swm-float-play" data-action="music" aria-label="Play music">${icon('play')}</button>
    <button type="button" class="swm-icon" data-action="next" aria-label="Next song">${icon('next')}</button>
    <button type="button" class="swm-icon" data-action="sound" aria-label="Enable ambience" aria-pressed="false">${icon('mute')}</button>
    <button type="button" class="swm-button swm-float-settings" data-action="expand" aria-label="Open full music and timer settings">Sounds</button>
  </div>
  <div class="swm-float-extra" hidden>
    <div class="swm-time-row"><span class="swm-float-elapsed">0:00</span><span class="swm-float-duration">0:00</span></div>
    <input type="range" id="swm-float-seek" aria-label="Floating player playback position" min="0" max="1" value="0" step=".1" disabled/>
    <div class="swm-channel"><label for="swm-float-master">Volume</label><output id="swm-float-master-value"></output><input type="range" id="swm-float-master" data-channel="master" min="0" max="100" step="1"/></div>
    <div class="swm-float-switches"><button type="button" class="swm-button" data-action="shuffle" aria-pressed="false">Shuffle</button><button type="button" class="swm-button" data-action="repeat" aria-pressed="false">Repeat</button></div>
  </div>
</section>
<div class="swm-toast" role="status" hidden><span>Final stretch! Lock in your key headings &amp; formulas.</span><button class="swm-icon" data-action="dismiss" aria-label="Dismiss final stretch">${icon('close')}</button></div>
<dialog class="swm-dialog" aria-labelledby="swm-title">
  <div class="swm-sheet">
    <header class="swm-header"><div><span class="swm-kicker">SPYLL. / FOCUS ROOM</span><h2 id="swm-title">Study with me.</h2><p>One thing at a time.</p></div><button class="swm-icon" data-action="close" aria-label="Close Study With Me">${icon('close')}</button></header>
    <button type="button" class="swm-button swm-tour-launch" data-action="tour-start" hidden>Show me how · focus room</button>
    <section class="swm-tour" aria-label="Focus room guide" hidden>
      <div class="swm-tour-heading"><img src="/assets/mascots/spyll-cloud-guide.svg" alt="" width="48" height="32"/><div><span class="swm-kicker swm-tour-count"></span><h3 class="swm-tour-title"></h3></div></div>
      <p class="swm-tour-copy" aria-live="polite"></p><div class="swm-tour-progress" aria-hidden="true"></div>
      <div class="swm-tour-actions"><button type="button" class="swm-button" data-action="tour-back">Back</button><button type="button" class="swm-button" data-action="tour-skip">Skip guide</button><button type="button" class="swm-button swm-primary" data-action="tour-next">Next</button></div>
    </section>
    <section class="swm-completion" hidden><span class="swm-kicker">SESSION COMPLETE</span><h3>Session Complete!</h3><img class="swm-celebration-art" src="/assets/mascots/spyll-mascot-blue.svg" alt="" width="104" height="66" loading="lazy"/><p class="swm-celebration-copy">Small win. Big progress.</p><p class="swm-summary"></p><button class="swm-button swm-primary" data-action="retry">Retry Mistakes →</button><button class="swm-button" data-action="reset">New session</button></section>
    <section class="swm-timer"><p class="swm-linked-note swm-note" hidden role="status"></p>
      <div class="swm-ring"><svg viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="62" class="swm-track"/><circle cx="70" cy="70" r="62" class="swm-progress" pathLength="100"/></svg><div class="swm-ring-content"><span class="swm-phase">DEEP FOCUS FLOW</span><strong class="swm-clock" role="timer" aria-live="off">01:00:00</strong><span class="swm-subtitle">Ready when you are.</span></div></div>
      <div class="swm-presets" role="group" aria-label="Study duration presets"><button class="swm-button" data-preset="60">1 Hour</button><button class="swm-button" data-preset="120">2 Hours</button><button class="swm-button" data-preset="180">3 Hours</button></div>
      <form class="swm-custom"><label for="swm-minutes">Custom minutes</label><div><input id="swm-minutes" type="number" min="1" max="${MAX_MINUTES}" value="60" required inputmode="numeric"/><button class="swm-button" type="submit">Set</button></div></form>
      <div class="swm-controls"><button class="swm-button swm-primary" data-action="toggle">Start</button><button class="swm-button" data-action="reset">Reset</button></div>
      <p class="swm-note">Your countdown stays saved on this browser. Pause whenever you need a break.</p>
    </section>
    <section class="swm-mixer"><div class="swm-mixer-heading"><div><span class="swm-kicker">YOUR SOUNDSPACE</span><h3>Your sounds</h3></div><button class="swm-button" data-action="sound" aria-pressed="false">Enable sound</button></div>
      <div class="swm-player" role="group" aria-label="Music player">
      <span class="swm-kicker">NOW PLAYING · SPYLL. RADIO</span>
      <strong class="swm-song-title"></strong><span class="swm-song-count"></span>
      <div class="swm-time-row"><span class="swm-elapsed">0:00</span><span class="swm-duration">0:00</span></div>
      <input type="range" id="swm-seek" aria-label="Music playback position" min="0" max="1" value="0" step="0.1" disabled/>
      <div class="swm-transport">
        <button type="button" class="swm-button" data-action="shuffle" aria-label="Shuffle tracks" aria-pressed="false">Shuffle</button>
        <button type="button" class="swm-icon" data-action="previous" aria-label="Previous track">|◀</button>
        <button type="button" class="swm-button swm-primary" data-action="music" aria-label="Play music">${icon('play')}</button>
        <button type="button" class="swm-icon" data-action="next" aria-label="Next track">▶|</button>
        <button type="button" class="swm-button" data-action="repeat" aria-label="Repeat track" aria-pressed="false">Repeat</button>
      </div>
      <div class="swm-channel"><label for="swm-master">Master volume</label><output id="swm-master-value" for="swm-master"></output><input id="swm-master" data-channel="master" type="range" min="0" max="100" step="1"/></div>
      </div>
      <details class="swm-sound-options"><summary>Customise sounds</summary><div class="swm-sound-presets" role="group" aria-label="Sound presets">${Object.entries({music:'Music only',rain:'Rain only',calm:'Calm ambience',focus:'Deep focus',silent:'Silent study',custom:'Custom mix'}).map(([k,l])=>'<button type="button" class="swm-button" data-mix-preset="'+k+'">'+l+'</button>').join('')}</div>
      <div class="swm-track-choice"><label class="swm-track-label" for="swm-track">Choose a track · 9 songs</label><select id="swm-track">${TRACK_TITLES.map((title,i)=>'<option value="'+i+'">'+title+'</option>').join('')}</select></div>
      ${[['lofi','Lo-fi beats'],['rain','Soft rain'],['wind','Soft wind']].map(([k,l])=>'<div class="swm-channel swm-sound-channel"><label for="swm-'+k+'">'+l+'</label><button type="button" class="swm-button" data-sound-layer="'+k+'" aria-label="Toggle '+l+'" aria-pressed="true">On</button><output id="swm-'+k+'-value" for="swm-'+k+'"></output><input id="swm-'+k+'" data-channel="'+k+'" type="range" min="0" max="100" step="1"/></div>').join('')}
      <label class="swm-check"><input type="checkbox" id="swm-chime"/> Gentle completion chime (when sound is enabled)</label></details>
      <p class="swm-note swm-audio-status" role="status">Sound is off. Tap Enable sound to start.</p>
      <p class="swm-note">Self-hosted tracks load on demand; built-in ambience plays while loading or offline. Mobile browsers may suspend audio when backgrounded or locked.</p>
    </section>
    <p class="swm-note swm-storage-warning" role="status" hidden>Browser storage is unavailable. This session works now but may not survive refresh.</p>
  </div>
</dialog>`;
export function mountStudyWithMe(host,options={}){
  host.classList.add('swm-root');host.innerHTML=template;
  const $=s=>host.querySelector(s), all=s=>Array.from(host.querySelectorAll(s));
  const dialog=$('.swm-dialog'),toast=$('.swm-toast'),minutes=$('#swm-minutes');
  let state=normalizeTimer(safeRead(TIMER_KEY,null)),mix=readMix(),sound=false,destroyed=false,route='/',isExam=false,visible=false,seenCompletion=state.completedAt,pendingSummary=false,toastSession=null,interval=null,soundBusy=false,previousOverflow=null;
  let radioHidden=false,radioExpanded=false,space=null,spaceSnapshot=null;
  const radio=$('.swm-floating'),dragHandle=$('.swm-drag');
  const positionKey='spyll.radio.position.v1';
  let radioPosition=safeRead(positionKey,null),drag=null,layoutFrame=0;
  if(!radioPosition||!Number.isFinite(radioPosition.x)||!Number.isFinite(radioPosition.y))radioPosition=null;
  const owner=globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random();
  let audioRequest=0;
  const mixer=new AmbienceMixer(msg=>{if(!destroyed)$('.swm-audio-status').textContent=msg;});
  mixer.configure(effectiveMix(mix),mix.track);
  function save(){if(!safeWrite(TIMER_KEY,state))$('.swm-storage-warning').hidden=false;}
  function saveMix(){if(!safeWrite(MIX_KEY,mix))$('.swm-storage-warning').hidden=false;}
  function syncControls(){
    minutes.value=String(state.duration/60000);
    all('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===state.selectedPreset)));
    $('#swm-track').value=String(mix.track);
    for(const k of ['lofi','rain','wind','master']){$('#swm-'+k).value=String(Math.round(mix[k]*100));$('#swm-'+k+'-value').textContent=Math.round(mix[k]*100)+'%';}
    all('[data-sound-layer]').forEach(b=>{const enabled=mix.enabled[b.dataset.soundLayer];b.setAttribute('aria-pressed',String(enabled));b.textContent=enabled?'On':'Off';});
    $('#swm-chime').checked=mix.chime;
    all('[data-action="shuffle"]').forEach(b=>b.setAttribute('aria-pressed',String(mix.shuffle)));all('[data-action="repeat"]').forEach(b=>b.setAttribute('aria-pressed',String(mix.repeat)));
    $('#swm-float-master').value=String(Math.round(mix.master*100));$('#swm-float-master-value').textContent=Math.round(mix.master*100)+'%';
  }
  const timeLabel=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
  let seeking=null;
  function chooseTrack(index){mix.track=(index+TRACK_TITLES.length)%TRACK_TITLES.length;mixer.configure(effectiveMix(mix),mix.track);saveMix();syncControls();draw();}
  function nextTrack(){if(mix.shuffle){const offset=1+Math.floor(Math.random()*(TRACK_TITLES.length-1));chooseTrack(mix.track+offset);}else chooseTrack(mix.track+1);}
  mixer.onTrackEnd=()=>{if(mix.repeat)mixer.restart();else nextTrack();};
  function positionRadio(desired=radioPosition){
    if(radio.hidden)return;
    const rect=radio.getBoundingClientRect(),w=rect.width,h=rect.height;
    if(!w||!h)return;
    const mobile=window.innerWidth<1024,pad=10;
    const nav=document.querySelector('.mobile-nav')||document.querySelector('[aria-label="Mobile navigation"]');
    const navTop=mobile&&nav&&nav.getBoundingClientRect().height?nav.getBoundingClientRect().top:window.innerHeight;
    const minY=mobile?64:72,maxX=Math.max(pad,window.innerWidth-w-pad),maxY=Math.max(minY,Math.min(window.innerHeight,navTop)-h-pad);
    const clamp=(x,y)=>({x:Math.min(maxX,Math.max(pad,x)),y:Math.min(maxY,Math.max(minY,y))});
    const blockers=[...document.querySelectorAll('.spill-launcher,.swm-bar')].filter(el=>el.getClientRects().length).map(el=>el.getBoundingClientRect()).filter(b=>b.width&&b.height);
    const overlaps=(p,b)=>p.x<b.right+8&&p.x+w>b.left-8&&p.y<b.bottom+8&&p.y+h>b.top-8;
    const requested=clamp(desired?desired.x*maxX:maxX,desired?desired.y*maxY:maxY);
    const candidates=[requested,clamp(maxX,maxY),clamp(pad,maxY),clamp(maxX,minY),clamp(pad,minY)];
    for(const b of blockers){candidates.push(clamp(requested.x,b.top-h-8),clamp(b.left-w-8,requested.y),clamp(b.right+8,requested.y),clamp(requested.x,b.bottom+8));}
    const safe=candidates.filter(p=>!blockers.some(b=>overlaps(p,b)));
    const p=(safe.length?safe:candidates).sort((a,b)=>Math.hypot(a.x-requested.x,a.y-requested.y)-Math.hypot(b.x-requested.x,b.y-requested.y))[0];
    radio.style.left=p.x+'px';radio.style.top=p.y+'px';radio.style.right='auto';radio.style.bottom='auto';
    return {x:p.x/maxX,y:p.y/maxY};
  }
  function scheduleRadioLayout(){if(layoutFrame||radio.hidden||drag)return;layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;positionRadio();});}
  function moveRadio(e){if(!drag||e.pointerId!==drag.id)return;e.preventDefault();const x=drag.x+e.clientX-drag.startX,y=drag.y+e.clientY-drag.startY;const w=radio.offsetWidth,h=radio.offsetHeight;radio.style.left=Math.max(10,Math.min(window.innerWidth-w-10,x))+'px';radio.style.top=Math.max(64,Math.min(window.innerHeight-h-10,y))+'px';radio.style.right='auto';radio.style.bottom='auto';}
  function saveRadioPosition(){const rect=radio.getBoundingClientRect();const nav=document.querySelector('[aria-label="Mobile navigation"]');const bottom=window.innerWidth<1024&&nav&&nav.getClientRects().length?nav.getBoundingClientRect().top:window.innerHeight;radioPosition={x:rect.left/Math.max(10,window.innerWidth-rect.width-10),y:rect.top/Math.max(window.innerWidth<1024?64:72,bottom-rect.height-10)};radioPosition=positionRadio(radioPosition)??radioPosition;safeWrite(positionKey,radioPosition);}
  function startRadioDrag(e){if(e.button!==0||radio.hidden)return;const r=radio.getBoundingClientRect();drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:r.left,y:r.top};dragHandle.setPointerCapture(e.pointerId);radio.dataset.dragging='true';e.preventDefault();dragHandle.focus({preventScroll:true});}
  function endRadioDrag(e){if(!drag||e.pointerId!==drag.id)return;drag=null;delete radio.dataset.dragging;saveRadioPosition();}
  function radioKeys(e){if(e.key==='Home'){e.preventDefault();radioPosition=null;safeWrite(positionKey,null);positionRadio();return;}const delta={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key];if(!delta)return;e.preventDefault();const r=radio.getBoundingClientRect();radio.style.left=r.left+delta[0]+'px';radio.style.top=r.top+delta[1]+'px';saveRadioPosition();}
  function drawPlayer(){
    const pos=mixer.position(),playing=sound&&mix.enabled.lofi&&mix.lofi>0&&!mixer.musicPaused;
    $('.swm-song-title').textContent=TRACK_TITLES[mix.track];
    $('.swm-song-count').textContent=(mix.track+1)+' of '+TRACK_TITLES.length+' · '+(pos.fallback?'Offline / loading preview':'Open Lo-Fi');
    const label=playing?'Pause music':'Play music';
    all('[data-action="music"]').forEach(button=>{if(button.getAttribute('aria-label')!==label){button.setAttribute('aria-label',label);button.innerHTML=icon(playing?'pause':'play');}button.disabled=soundBusy;});
    for(const seek of [$('#swm-seek'),$('#swm-float-seek')]){seek.disabled=!pos.duration||pos.fallback;if(seeking!==seek.id){seek.max=String(pos.duration||1);seek.value=String(pos.elapsed);}}
    $('.swm-elapsed').textContent=timeLabel(pos.elapsed);$('.swm-duration').textContent=timeLabel(pos.duration);
    $('.swm-float-title').textContent=TRACK_TITLES[mix.track];
    $('.swm-float-meta').textContent=(playing?'Playing':sound?'Paused':'Sound off')+' · '+(mix.track+1)+' / '+TRACK_TITLES.length;
    $('.swm-float-elapsed').textContent=timeLabel(pos.elapsed);$('.swm-float-duration').textContent=timeLabel(pos.duration);
    const floating=visible&&!isExam&&!dialog.open&&(sound||soundBusy)&&!radioHidden;
    const wasHidden=radio.hidden;radio.hidden=!floating;if(floating&&wasHidden)scheduleRadioLayout();
    $('.swm-radio-open').hidden=!(visible&&!isExam&&!dialog.open&&(sound||soundBusy)&&radioHidden);
    $('.swm-float-extra').hidden=!radioExpanded;
    const size=$('[data-action="radio-size"]');size.setAttribute('aria-expanded',String(radioExpanded));size.setAttribute('aria-label',radioExpanded?'Collapse floating music player':'Expand floating music player');
    host.dataset.radio=String(floating);host.dataset.radioExpanded=String(floating&&radioExpanded);document.documentElement.dataset.swmRadio=String(floating);document.documentElement.dataset.swmRadioExpanded=String(floating&&radioExpanded);
  }
  function draw(){
    drawPlayer();
    const display=space?{duration:space.durationMs,remaining:space.remainingMs,isRunning:false,sessionId:space.id,completedAt:space.remainingMs===0?1:null}:state;
    const running=space?space.running:state.isRunning;
    const ms=remainingMs(display),phase=phaseFor(display),complete=Boolean(display.completedAt);
    host.dataset.spaceLinked=String(Boolean(space));
    const linkedNote=$('.swm-linked-note');linkedNote.hidden=!space;linkedNote.textContent=space?'Linked to '+space.name+' · one countdown, saved in your Study Space. Duration and reset are managed there.':'';
    const clock=formatCountdown(ms);
    host.dataset.phase=phase;host.dataset.running=String(running);host.dataset.tick=String(running&&ms>0&&ms<=60000);
    dialog.dataset.phase=phase;dialog.dataset.running=String(running);dialog.dataset.tick=host.dataset.tick;
    $('.swm-clock').textContent=clock;$('.swm-mini-clock').textContent=clock;
    $('.swm-phase').textContent=LABELS[phase];$('.swm-mini-title').textContent=space?'Study Space':complete?'Session complete':'Study with me';
    $('.swm-progress').style.strokeDashoffset=String(100-100*ms/display.duration);
    $('.swm-subtitle').textContent=complete?'Time for a break.':running?'Focus on the next concept.':display.sessionId?'Paused · resume when ready.':'Ready when you are.';
    all('[data-action="toggle"]').forEach(b=>{
      const label=running?'Pause':display.sessionId&&!complete?'Resume':'Start';b.disabled=Boolean(space&&!space.canToggle);
      const nextLabel=label+' study timer';if(b.getAttribute('aria-label')!==nextLabel||!b.textContent&& !b.querySelector('svg')){b.setAttribute('aria-label',nextLabel);b.innerHTML=b.classList.contains('swm-icon')?icon(running?'pause':'play'):label;}
    });
    all('[data-action="sound"]').forEach(b=>{const label=sound?'Master mute':'Enable ambience';if(b.getAttribute('aria-label')!==label||b.getAttribute('aria-pressed')!==String(sound)){b.setAttribute('aria-pressed',String(sound));b.setAttribute('aria-label',label);b.innerHTML=b.classList.contains('swm-icon')?icon(sound?'sound':'mute'):sound?'Master mute':'Enable sound';}b.disabled=soundBusy;});
    all('[data-action="expand"]').forEach(b=>b.setAttribute('aria-expanded',String(dialog.open)));
    // No accidental duration change while an active/paused session is underway.
    const active=Boolean(state.sessionId&&!complete&&state.remaining>0);
    const docked=Boolean(space||state.sessionId||sound||soundBusy);
    host.dataset.docked=String(docked);
    document.documentElement.dataset.swmDocked=String(visible&&docked);
    all('[data-preset],.swm-custom input,.swm-custom button').forEach(b=>b.disabled=Boolean(space)||active);
    all('[data-action="reset"]').forEach(b=>b.disabled=Boolean(space));
    $('.swm-completion').hidden=Boolean(space)||!complete;
    $('.swm-summary').textContent='Your '+formatDuration(state.duration)+' focus session is complete. Take a short break, then revisit your mistakes.';
    $('[data-action="retry"]').hidden=isExam;
  }
  // Native dialog owns this guide: never put a second modal or external coach mark above it.
  const tourSteps=[
    ['.swm-timer','Time yourself','Choose 1, 2 or 3 hours, or enter custom minutes. Start, pause and resume. In a saved Study Space, this follows its countdown.'],
    ['.swm-mixer-heading','Sound is your choice','Tap Enable sound when ready. Music and ambience never start just because you open this guide.'],
    ['.swm-player','Your lo-fi radio','Play or pause, skip tracks, shuffle or repeat. Use the master volume for the entire sound mix.'],
    ['.swm-track-choice','Nine songs to explore','Choose from nine lo-fi tracks, from Chapter By Lamplight to Moon Through Bamboo. Tracks load on demand.'],
    ['.swm-sound-presets','Pick a soundscape','Try Music only, Rain only, Calm ambience, Deep focus, Silent study or your saved custom mix.'],
    ['.swm-sound-channel:has(#swm-lofi)','Mix your music','The Lo-fi beats slider changes only the music layer. Toggle it off to keep rain or wind playing.'],
    ['.swm-sound-channel:has(#swm-rain)','Add a little rain','The Soft rain slider sets the rain level independently of your music. Turn it on or off here.'],
    ['.swm-sound-channel:has(#swm-wind)','Make room for wind','The Soft wind slider is its own layer. Adjust it separately, or turn it off. Master volume controls the whole mix.'],
    ['.swm-mixer-heading','Take your radio with you','Close this drawer after enabling sound to see the floating player. Drag its handle, play or skip, expand volume controls, or hide it while music continues.']
  ];
  const tour=$('.swm-tour'),tourLaunch=$('.swm-tour-launch');
  let tourIndex=0,tourTarget=null;
  function stopTour(remember=false){
    tourTarget?.classList.remove('swm-tour-target');tourTarget=null;tour.hidden=true;
    tourLaunch.after(tour);
    if(remember)safeWrite('spyll.guide.focus.controls.v2',true);
  }
  function showTourStep(index,scroll=true){
    if(!dialog.open||isExam)return;
    tourIndex=Math.max(0,Math.min(tourSteps.length-1,index));
    tourTarget?.classList.remove('swm-tour-target');
    const [selector,title,copy]=tourSteps[tourIndex];
    let target=$(selector);
    if(!target||target.closest('[hidden]'))target=$('.swm-mixer-heading');
    const details=target.closest('details');if(details)details.open=true;
    // The inline card sits before the live control, never over it.
    target.before(tour);tourTarget=target;target.classList.add('swm-tour-target');
    $('.swm-tour-count').textContent='LENS GUIDE · '+(tourIndex+1)+'/'+tourSteps.length;
    $('.swm-tour-title').textContent=title;$('.swm-tour-copy').textContent=copy;
    $('.swm-tour-progress').replaceChildren(...tourSteps.map((_,i)=>{const item=document.createElement('span');item.dataset.active=String(i<=tourIndex);return item;}));
    tour.querySelector('[data-action="tour-back"]').disabled=tourIndex===0;
    tour.querySelector('[data-action="tour-next"]').textContent=tourIndex===tourSteps.length-1?'Done':'Next';
    tour.hidden=false;
    if(scroll){tour.scrollIntoView({block:'start',behavior:'auto'});tour.querySelector('[data-action="tour-next"]').focus({preventScroll:true});}
  }
  function open(forceGuide=false){
    if(!visible||dialog.open||document.querySelector('[aria-modal="true"]:not([hidden]),dialog[open]'))return;
    try{
      const available=import.meta.env.VITE_V2_WELCOME==='true'&&!isExam;
      tourLaunch.hidden=!available;stopTour();
      dialog.showModal();previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';draw();
      if(available&&(forceGuide===true||(safeRead('spyll.guide.v2',{}).enabled&&!safeRead('spyll.guide.focus.controls.v2',false))))showTourStep(0,false);
    }catch{}
  }
  function openGuide(){if(import.meta.env.VITE_V2_WELCOME==='true'&&!isExam)open(true);}
  function close(){if(dialog.open)dialog.close();draw();}
  function notifyFinish(){
    if(seenCompletion===state.completedAt)return;
    seenCompletion=state.completedAt;
    toast.hidden=true;pendingSummary=true;
    if(sound&&mix.chime&&CHANNELS.some(k=>mix.enabled[k]&&mix[k]>0)&&!isExam&&(safeOwner()===owner||safeOwner()===null))mixer.chime();
  }
  function tick(){
    if(destroyed)return;
    if(space){toast.hidden=true;draw();return;}
    if(state.isRunning&&remainingMs(state)<=0){
      const latest=normalizeTimer(safeRead(TIMER_KEY,state));
      // Do not overwrite a concurrent pause, reset or new session in another tab.
      if(latest.sessionId!==state.sessionId||!latest.isRunning||latest.endTime!==state.endTime){state=latest;if(state.completedAt)notifyFinish();}
      else{state=finishTimer(state);save();notifyFinish();}
    }
    const phase=phaseFor(state);
    if(state.isRunning&&phase==='stretch'&&!state.finalNotice&&visible&&!isExam&&document.visibilityState==='visible'){ 
      state={...state,finalNotice:true};save();toastSession=state.sessionId;if(visible&&!isExam)toast.hidden=false;
    }
    if(phase!=='stretch'||!visible||isExam||toastSession!==state.sessionId)toast.hidden=true;
    if(pendingSummary&&state.completedAt&&visible&&!isExam&&document.visibilityState==='visible'&&(dialog.open||!document.querySelector('[aria-modal="true"]:not([hidden]),dialog[open]'))){open();pendingSummary=false;}
    draw();
  }
  function selectDuration(n,preset){
    if(space||state.sessionId&&!state.completedAt&&state.remaining>0)return;
    state=freshTimer(n,preset);seenCompletion=null;pendingSummary=false;toast.hidden=true;save();syncControls();draw();
  }
  function reset(){
    if(space)return;
    state=freshTimer(state.duration/60000,state.selectedPreset);seenCompletion=null;pendingSummary=false;toast.hidden=true;save();syncControls();draw();
  }
  async function toggleSound(){
    if(soundBusy)return;
    const request=++audioRequest;
    if(sound){sound=false;mixer.disable();draw();return;}
    radioHidden=false;soundBusy=true;draw();
    // Claim sound output only on explicit interaction; another tab releases its audio.
    try{localStorage.setItem(AUDIO_OWNER_KEY,owner)}catch{}
    mixer.configure(effectiveMix(mix),mix.track);
    const ok=await mixer.enable();
    soundBusy=false;
    if(destroyed||request!==audioRequest||(safeOwner()&&safeOwner()!==owner)){if(!destroyed){mixer.disable();draw();}return;}
    sound=ok;draw();
  }
  function rememberCustom(){mix.custom={levels:Object.fromEntries(CHANNELS.map(k=>[k,mix[k]])),enabled:{...mix.enabled}};}
  function onClick(e){
    const button=e.target.closest('button');if(!button||button.disabled)return;
    const layer=button.dataset.soundLayer;if(CHANNELS.includes(layer)){mix.enabled[layer]=!mix.enabled[layer];if(mix.enabled[layer]&&mix[layer]===0)mix[layer]=.35;if(layer==='lofi'&&mix.enabled[layer])mixer.resumeMusic();rememberCustom();mixer.configure(effectiveMix(mix),mix.track);saveMix();syncControls();draw();return;}
    const preset=button.dataset.mixPreset;if(preset){if(preset==='custom'){if(mix.custom){for(const k of CHANNELS){mix[k]=clamp(mix.custom.levels?.[k],mix[k]);mix.enabled[k]=mix.custom.enabled?.[k]!==false;}}}else if(PRESETS[preset]){if(!mix.custom)rememberCustom();for(const k of CHANNELS){mix.enabled[k]=PRESETS[preset][k]>0;if(PRESETS[preset][k]>0)mix[k]=PRESETS[preset][k];}}mixer.configure(effectiveMix(mix),mix.track);saveMix();syncControls();draw();return;}
    if(button.dataset.preset){selectDuration(Number(button.dataset.preset),button.dataset.preset);return;}
    switch(button.dataset.action){
      case 'tour-start':showTourStep(0);break;
      case 'tour-back':showTourStep(tourIndex-1);break;
      case 'tour-next':if(tourIndex<tourSteps.length-1)showTourStep(tourIndex+1);else{stopTour(true);tourLaunch.focus({preventScroll:true});tourLaunch.scrollIntoView({block:'nearest',behavior:'auto'});}break;
      case 'tour-skip':stopTour(true);tourLaunch.focus({preventScroll:true});tourLaunch.scrollIntoView({block:'nearest',behavior:'auto'});break;
      case 'expand':open();break;
      case 'close':close();break;
      case 'radio-hide':radioHidden=true;draw();$('.swm-radio-open').focus();break;
      case 'radio-show':radioHidden=false;draw();$('[data-action="radio-hide"]').focus();break;
      case 'radio-size':radioExpanded=!radioExpanded;draw();break;
      case 'dismiss':toast.hidden=true;toastSession=null;break;
      case 'toggle':
        if(space){toggleSpaceTimer(space.id);break;}
        if(state.isRunning){state=pauseTimer(state);}
        else{void mixer.unlock();state=startTimer(state,Date.now(),globalThis.crypto?.randomUUID?.()||String(Date.now()));}
        save();draw();break;
      case 'reset':reset();break;
      case 'sound':void toggleSound();break;
      case 'music':if(sound&&mix.enabled.lofi&&mix.lofi>0&&!mixer.musicPaused){mixer.pauseMusic();}else{mix.enabled.lofi=true;if(mix.lofi===0)mix.lofi=.65;mixer.configure(effectiveMix(mix),mix.track);mixer.resumeMusic();rememberCustom();saveMix();syncControls();if(!sound)void toggleSound();}draw();break;
      case 'previous':if(mixer.position().elapsed>3)mixer.restart();else chooseTrack(mix.track-1);draw();break;
      case 'next':nextTrack();break;
      case 'shuffle':mix.shuffle=!mix.shuffle;saveMix();syncControls();draw();break;
      case 'repeat':mix.repeat=!mix.repeat;saveMix();syncControls();draw();break;
      case 'retry':if(!isExam){close();options.navigate?.('/loop');}break;
    }
  }
  function onInput(e){
    const key=e.target.dataset.channel;
    if(e.target.id==='swm-seek'||e.target.id==='swm-float-seek'){seeking=e.target.id;return;}
    if(!['lofi','rain','wind','master'].includes(key))return;
    mix[key]=Math.max(0,Math.min(1,Number(e.target.value)/100));
    $('#swm-'+key+'-value').textContent=Math.round(mix[key]*100)+'%';
    if(key==='master'){const value=String(Math.round(mix.master*100));$('#swm-master').value=value;$('#swm-float-master').value=value;$('#swm-float-master-value').textContent=value+'%';}
    if(key!=='master')rememberCustom();mixer.configure(effectiveMix(mix),mix.track);saveMix();
  }
  function onChange(e){
    if(e.target.id==='swm-seek'||e.target.id==='swm-float-seek'){seeking=null;mixer.seek(Number(e.target.value));draw();}
    if(e.target.id==='swm-track'){chooseTrack(Number(e.target.value));}
    if(e.target.id==='swm-chime'){mix.chime=e.target.checked;saveMix();}
  }
  function applySpace(){
    const next=route==='/study-spaces'&&!isExam?spaceSnapshot:null;
    if(next&&!space&&state.isRunning){state=pauseTimer(state);save();}
    if(next&&(!space||next.id!==space.id)){pendingSummary=false;toast.hidden=true;}
    const finished=space&&next&&space.id===next.id&&space.running&&space.remainingMs>0&&next.remainingMs===0;
    space=next;
    if(finished&&sound&&mix.chime&&CHANNELS.some(k=>mix.enabled[k]&&mix[k]>0)&&(safeOwner()===owner||safeOwner()===null))mixer.chime();
    draw();
  }
  function onStorage(e){
    if(e.key===TIMER_KEY){const previous=state.sessionId;state=normalizeTimer(safeRead(TIMER_KEY,null));if(state.completedAt&&state.sessionId===previous)notifyFinish();else{seenCompletion=state.completedAt;pendingSummary=false;}syncControls();tick();}
    if(e.key===MIX_KEY){mix=readMix();mixer.configure(effectiveMix(mix),mix.track);syncControls();draw();}
    if(e.key===AUDIO_OWNER_KEY&&e.newValue!==owner){audioRequest++;sound=false;soundBusy=false;mixer.disable();draw();}
  }
  function onSubmit(e){e.preventDefault();if(minutes.checkValidity())selectDuration(Number(minutes.value),'custom');}
  function onDialogClose(){stopTour();if(previousOverflow!==null){document.body.style.overflow=previousOverflow;previousOverflow=null;}draw();}
  function onVisibility(){tick();}
  host.addEventListener('click',onClick);host.addEventListener('input',onInput);host.addEventListener('change',onChange);
  $('.swm-custom').addEventListener('submit',onSubmit);dialog.addEventListener('close',onDialogClose);
  window.addEventListener('storage',onStorage);document.addEventListener('visibilitychange',onVisibility);window.addEventListener('focus',onVisibility);
  window.addEventListener('spyll:focus-open',open);
  window.addEventListener('spyll:focus-guide-open',openGuide);
  dragHandle.addEventListener('pointerdown',startRadioDrag);dragHandle.addEventListener('pointermove',moveRadio);dragHandle.addEventListener('pointerup',endRadioDrag);dragHandle.addEventListener('pointercancel',endRadioDrag);dragHandle.addEventListener('lostpointercapture',endRadioDrag);dragHandle.addEventListener('keydown',radioKeys);window.addEventListener('resize',scheduleRadioLayout);const radioObserver=typeof ResizeObserver==='function'?new ResizeObserver(scheduleRadioLayout):null;radioObserver?.observe(radio);
  document.documentElement.dataset.swmReady='true';
  const unsubscribeSpace=subscribeSpaceTimer(snapshot=>{spaceSnapshot=snapshot;applySpace();});
  syncControls();tick();interval=setInterval(tick,250);
  return {
    setRoute(path){
      const changed=route!==path;route=path;isExam=path.startsWith('/exam/')&&!path.endsWith('/results');
      visible=path!=='/'&&path!=='/index.html'&&path!=='/roadmap'&&path!=='/studio'&&!path.startsWith('/studio/');
      host.hidden=!visible;host.dataset.exam=String(isExam);if(changed)close();if(!visible||isExam)toast.hidden=true;applySpace();
    },
    destroy(){unsubscribeSpace();close();onDialogClose();destroyed=true;window.removeEventListener('resize',scheduleRadioLayout);radioObserver?.disconnect();if(layoutFrame)cancelAnimationFrame(layoutFrame);window.removeEventListener('spyll:focus-open',open);window.removeEventListener('spyll:focus-guide-open',openGuide);delete document.documentElement.dataset.swmReady;delete document.documentElement.dataset.swmDocked;delete document.documentElement.dataset.swmRadio;delete document.documentElement.dataset.swmRadioExpanded;clearInterval(interval);window.removeEventListener('storage',onStorage);window.removeEventListener('focus',onVisibility);document.removeEventListener('visibilitychange',onVisibility);host.removeEventListener('click',onClick);host.removeEventListener('input',onInput);host.removeEventListener('change',onChange);dialog.removeEventListener('close',onDialogClose);$('.swm-custom').removeEventListener('submit',onSubmit);mixer.destroy();host.replaceChildren();}
  };
}
