// Epoch-based timer: elapsed wall time never depends on browser interval frequency.
export const TIMER_KEY = 'spyll.studyWithMe.timer.v1';
export const MIX_KEY = 'spyll.studyWithMe.mix.v1';
export const AUDIO_OWNER_KEY = 'spyll.studyWithMe.audioOwner.v1';
export const MAX_MINUTES = 1800;
export function freshTimer(minutes=60, preset='60') {
  const duration = Math.max(1, Math.min(MAX_MINUTES, Math.round(Number(minutes)||60))) * 60000;
  return {duration, remaining:duration, endTime:null, isRunning:false, selectedPreset:String(preset), sessionId:null, completedAt:null, finalNotice:false};
}
export function normalizeTimer(value) {
  if(!value || !Number.isFinite(value.duration) || value.duration<60000 || value.duration>MAX_MINUTES*60000) return freshTimer();
  const duration=value.duration;
  const remaining=Number.isFinite(value.remaining)?Math.max(0,Math.min(duration,value.remaining)):duration;
  const isRunning=Boolean(value.isRunning && Number.isFinite(value.endTime) && value.endTime>0 && !value.completedAt);
  return {...freshTimer(duration/60000,value.selectedPreset??'custom'),duration,remaining,endTime:isRunning?value.endTime:null,isRunning,sessionId:typeof value.sessionId==='string'?value.sessionId:null,completedAt:Number.isFinite(value.completedAt)?value.completedAt:null,finalNotice:Boolean(value.finalNotice)};
}
export function remainingMs(s, now=Date.now()) {
  return s.isRunning?Math.max(0,Math.min(s.duration,s.endTime-now)):s.remaining;
}
export function startTimer(s,now=Date.now(),id=String(now)) {
  if(s.isRunning)return s;
  const remaining=s.remaining>0?s.remaining:s.duration;
  return {...s,remaining,endTime:now+remaining,isRunning:true,sessionId:s.completedAt||!s.sessionId?id:s.sessionId,completedAt:null,finalNotice:s.completedAt?false:s.finalNotice};
}
export function pauseTimer(s,now=Date.now()) {
  if(!s.isRunning)return s;
  return {...s,remaining:remainingMs(s,now),endTime:null,isRunning:false};
}
export function finishTimer(s,now=Date.now()) {
  if(!s.isRunning || remainingMs(s,now)>0)return s;
  return {...s,remaining:0,isRunning:false,completedAt:s.endTime,endTime:null};
}
export function phaseFor(s,now=Date.now()) {
  const ms=remainingMs(s,now);
  if(s.completedAt || (s.isRunning&&ms===0))return 'complete';
  if(!s.sessionId&&!s.isRunning)return 'flow';
  if(ms<=Math.max(s.duration*.05,300000))return 'crunch';
  if(ms<=s.duration*.2)return 'stretch';
  return 'flow';
}
export function formatCountdown(ms) {
  const sec=Math.ceil(Math.max(0,ms)/1000);
  return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':');
}
export function formatDuration(ms) {
  const mins=Math.round(ms/60000),h=Math.floor(mins/60),m=mins%60;
  return h?(h+'h'+(m?' '+m+'m':'')):m+'m';
}
