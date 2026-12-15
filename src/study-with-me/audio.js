// Local tracks first when available; lightweight generated audio works without any assets or network.
import {LIBRARY} from './audio-library.generated.js';
const pathFor=name=>LIBRARY[name]?.path||'/audio/'+name;
export const TRACKS = Array.from({length:9},(_,i)=>pathFor(`lofi-${i+1}.mp3`));
export const TRACK_TITLES = ["Chapter By Lamplight","2 AM Debug Loop","Terminal Rain","Coffee Ring Notebook","Almost Floating","Midnight Window Glow","Stacks of Quiet Books","Window Seat Daydream","Moon Through Bamboo"];
const PATHS={rain:pathFor('rain.mp3'),wind:pathFor('wind.mp3')};
const DEFAULTS={lofi:.65,rain:.35,wind:.20};
const CHORDS=[
  [[48,55,59,64],[45,52,55,60],[50,57,60,65],[43,50,53,59]],
  [[45,52,55,59],[41,48,52,57],[48,55,59,64],[43,50,53,57]],
  [[50,57,60,65],[46,53,57,62],[48,55,58,62],[45,52,55,60]]
];
function synth(ctx,channel,track=0){
  const rate=22050,seconds=channel==='lofi'?16:12;
  const buffer=ctx.createBuffer(1,rate*seconds,rate),a=buffer.getChannelData(0);
  if(channel==='lofi'){
    const chords=CHORDS[track%CHORDS.length];
    const twoPi=2*Math.PI;
    for(let c=0;c<4;c++){
      const notes=chords[c].map(m=>440*Math.pow(2,(m-69)/12));
      const offset=c*4*rate;
      for(let i=0;i<4*rate;i++){
        const t=i/rate;
        const envelope=Math.min(1,t/.24)*Math.min(1,(4-t)/.7);
        let y=0;
        for(let k=0;k<notes.length;k++){const p=twoPi*notes[k]*t;y+=Math.sin(p)*.075+Math.sin(2*p)*.012*Math.exp(-t*.6);}
        const beat=t%1, kick=Math.sin(twoPi*(48*beat+2*(1-Math.exp(-beat*25))))*Math.exp(-beat*22)*.035;
        a[offset+i]=(y*(.65+.35*Math.exp(-t*.8))+kick)*envelope;
      }
    }
  }else{
    let pink=0,slow=0;
    for(let i=0;i<a.length;i++){
      const t=i/rate,white=Math.random()*2-1;
      pink=.94*pink+.06*white;slow=.998*slow+.002*white;
      if(channel==='rain'){
        const drops=Math.pow(Math.max(0,Math.sin(t*2.3)+.4*Math.sin(t*11.7)),4)*.04;
        a[i]=(white*.21+pink*.42)*( .78+.12*Math.sin(t*2*Math.PI/6)+drops);
      }else a[i]=(pink*.34+slow*2.4)*(.66+.30*Math.sin(t*2*Math.PI/12));
    }
    // Crossfade loop boundary to avoid a click.
    const n=rate/10;for(let i=0;i<n;i++){const mix=i/n;a[a.length-n+i]=a[a.length-n+i]*(1-mix)+a[i]*mix;}
  }
  return buffer;
}
export class AmbienceMixer {
  constructor(onStatus=()=>{}){
    this.onStatus=onStatus;this.ctx=null;this.master=null;this.voices={};this.cache=new Map();this.files=new Map();this.pending=new Map();this.chimes=new Set();this.generation=0;this.enabled=false;this.levels={...DEFAULTS};this.track=0;this.musicPaused=false;this.offset=0;this.masterLevel=1;this.repeat=false;this.onTrackEnd=()=>{};
  }
  async unlock(){
    try{
      const C=window.AudioContext||window.webkitAudioContext;
      if(!C){this.onStatus('Audio is unavailable in this browser.');return false;}
      if(!this.ctx||this.ctx.state==='closed'){
        try{this.ctx=new C({sampleRate:24000});}catch{this.ctx=new C();}
        this.master=this.ctx.createGain();this.master.gain.value=.38*this.masterLevel;this.master.connect(this.ctx.destination);
      }
      if(this.ctx.state!=='running')await this.ctx.resume();
      return this.ctx.state==='running';
    }catch{this.onStatus('Tap sound again to enable audio.');return false;}
  }
  configure(levels,track){
    this.levels={...levels};this.masterLevel=Number.isFinite(levels.master)?Math.max(0,Math.min(1,levels.master)):1;this.repeat=Boolean(levels.repeat);if(this.master&&this.ctx){this.master.gain.cancelScheduledValues(this.ctx.currentTime);this.master.gain.setValueAtTime(.38*this.masterLevel,this.ctx.currentTime);}if(!this.masterLevel||!['lofi','rain','wind'].some(k=>this.levels[k]>0))this.stopChimes();const old=this.track;this.track=track;
    if(old!==track){this.offset=0;this.files.delete(TRACKS[old]);const pending=this.pending.get(TRACKS[old]);pending?.abort();this.pending.delete(TRACKS[old]);if(this.enabled){this.stopVoice('lofi');this.ensureVoice('lofi');}}
    for(const key of ['lofi','rain','wind']){
      const voice=this.voices[key];if(this.levels[key]<=0){if(key==='lofi'&&voice)this.offset=this.position().elapsed;this.stopVoice(key);const path=key==='lofi'?TRACKS[this.track]:PATHS[key];this.pending.get(path)?.abort();this.pending.delete(path);continue;}
      if(voice&&this.ctx)voice.gain.gain.setTargetAtTime(this.levels[key],this.ctx.currentTime,.08);
      if(this.enabled&&this.levels[key]>0&&!voice)this.ensureVoice(key);
    }
  }
  async enable(){
    const ok=await this.unlock();if(!ok)return false;
    this.enabled=true;this.master.gain.setTargetAtTime(.38*this.masterLevel,this.ctx.currentTime,.06);
    for(const key of ['lofi','rain','wind'])if(this.levels[key]>0)this.ensureVoice(key);
    this.onStatus('Sound on · built-in ambience works offline.');return true;
  }
  stopVoice(key){
    const v=this.voices[key];if(!v)return;
    try{v.source.onended=null;v.source.stop();v.source.disconnect();v.filter?.disconnect();v.gain.disconnect();}catch{}
    delete this.voices[key];
  }
  stopChimes(){for(const v of this.chimes){try{v.osc.onended=null;v.osc.stop();v.osc.disconnect();v.gain.disconnect();}catch{}}this.chimes.clear();}
  disable(){
    this.stopChimes();this.offset=this.position().elapsed;this.enabled=false;this.generation++;
    for(const key of Object.keys(this.voices))this.stopVoice(key);
    for(const controller of this.pending.values())controller.abort();
    this.pending.clear();
    this.onStatus('Sound off. Your timer continues.');
  }
  attach(key,buffer,procedural){
    if(!this.enabled||!this.ctx||!this.master||!(this.levels[key]>0)||(key==='lofi'&&this.musicPaused))return;
    this.stopVoice(key);
    const source=this.ctx.createBufferSource();source.buffer=buffer;source.loop=key!=='lofi'||procedural;
    const gain=this.ctx.createGain();gain.gain.value=0;
    let filter=null;
    if(procedural&&key!=='lofi'){
      filter=this.ctx.createBiquadFilter();filter.type=key==='rain'?'bandpass':'lowpass';filter.frequency.value=key==='rain'?3200:420;filter.Q.value=key==='rain'?.6:.45;source.connect(filter);filter.connect(gain);
    }else source.connect(gain);
    gain.connect(this.master);const offset=key==='lofi'?Math.min(this.offset,Math.max(0,buffer.duration-.05)):0;source.start(0,offset);
    gain.gain.setTargetAtTime(this.levels[key]||0,this.ctx.currentTime,.1);
    this.voices[key]={source,gain,filter,started:this.ctx.currentTime,offset,duration:buffer.duration,procedural};
    if(key==='lofi'&&!procedural)source.onended=()=>{if(this.voices.lofi?.source!==source||!this.enabled||this.musicPaused)return;this.stopVoice('lofi');this.offset=0;this.onTrackEnd();};
  }
  ensureVoice(key){
    if(!this.enabled||!this.ctx||this.voices[key]||!(this.levels[key]>0)||(key==='lofi'&&this.musicPaused))return;
    const track=this.track,path=key==='lofi'?TRACKS[track]:PATHS[key],cacheKey=key==='lofi'?key+track:key;
    if(this.files.has(path)){this.attach(key,this.files.get(path),false);return;}
    if(!this.cache.has(cacheKey))this.cache.set(cacheKey,synth(this.ctx,key,track));
    this.attach(key,this.cache.get(cacheKey),true);
    if(this.pending.has(path))return;
    const gen=this.generation,controller=new AbortController();
    this.pending.set(path,controller);
    const timeout=setTimeout(()=>controller.abort(),45000);
    fetch(path,{signal:controller.signal}).then(async response=>{
      if(!response.ok||!/^(audio\/|application\/octet-stream)/i.test(response.headers.get('content-type')||''))return;
      const length=Number(response.headers.get('content-length')||0);if(length>25*1024*1024)return;
      const buf=await response.arrayBuffer();
      if(buf.byteLength>25*1024*1024||!this.ctx)return;
      const decoded=await this.ctx.decodeAudioData(buf);
      if(controller.signal.aborted||gen!==this.generation||(key==='lofi'&&track!==this.track))return;
      this.files.set(path,decoded);
      if(this.enabled&&gen===this.generation){this.attach(key,decoded,false);this.onStatus('Sound on · self-hosted audio ready.');}
    }).catch(()=>{}).finally(()=>{clearTimeout(timeout);if(this.pending.get(path)===controller)this.pending.delete(path);});
  }
  position(){
    const v=this.voices.lofi;
    const duration=v?.duration||this.files.get(TRACKS[this.track])?.duration||0;
    const raw=v&&this.ctx?v.offset+Math.max(0,this.ctx.currentTime-v.started):this.offset;
    return {elapsed:duration?(v?.procedural?raw%duration:Math.min(raw,duration)):0,duration,fallback:Boolean(v?.procedural)};
  }
  pauseMusic(){this.offset=this.position().elapsed;this.musicPaused=true;this.stopVoice('lofi');const path=TRACKS[this.track];this.pending.get(path)?.abort();this.pending.delete(path);}
  resumeMusic(){this.musicPaused=false;if(this.enabled)this.ensureVoice('lofi');}
  seek(seconds){
    const {duration}=this.position();if(!duration||!Number.isFinite(seconds))return;
    this.offset=Math.max(0,Math.min(seconds,Math.max(0,duration-.05)));
    this.stopVoice('lofi');if(this.enabled&&!this.musicPaused)this.ensureVoice('lofi');
  }
  restart(){this.offset=0;this.stopVoice('lofi');if(this.enabled&&!this.musicPaused)this.ensureVoice('lofi');}
  chime(){
    if(!this.enabled||!this.ctx||this.ctx.state!=='running'||!this.master||!this.masterLevel||!['lofi','rain','wind'].some(k=>this.levels[k]>0))return false;
    const t=this.ctx.currentTime;
    for(const [i,f] of [523.25,659.25,783.99].entries()){
      const osc=this.ctx.createOscillator(),gain=this.ctx.createGain();
      osc.type='sine';osc.frequency.value=f;gain.gain.setValueAtTime(0,t+i*.13);
      gain.gain.linearRampToValueAtTime(.11,t+i*.13+.08);gain.gain.exponentialRampToValueAtTime(.001,t+i*.13+2.4);
      osc.connect(gain);gain.connect(this.master);osc.start(t+i*.13);osc.stop(t+i*.13+2.45);
      const voice={osc,gain};this.chimes.add(voice);osc.onended=()=>{this.chimes.delete(voice);osc.disconnect();gain.disconnect();};
    }return true;
  }
  destroy(){this.disable();const ctx=this.ctx;this.ctx=null;this.master=null;if(ctx)ctx.close().catch(()=>{});}
}
