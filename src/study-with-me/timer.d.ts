export interface FocusTimer {duration:number;remaining:number;endTime:number|null;isRunning:boolean;selectedPreset:string;sessionId:string|null;completedAt:number|null;finalNotice:boolean}
export const TIMER_KEY:string;
export const MIX_KEY:string;
export const AUDIO_OWNER_KEY:string;
export const MAX_MINUTES:number;
export function freshTimer(minutes?:number,preset?:string):FocusTimer;
export function normalizeTimer(value:unknown):FocusTimer;
export function remainingMs(s:FocusTimer,now?:number):number;
export function startTimer(s:FocusTimer,now?:number,id?:string):FocusTimer;
export function pauseTimer(s:FocusTimer,now?:number):FocusTimer;
export function finishTimer(s:FocusTimer,now?:number):FocusTimer;
export function phaseFor(s:FocusTimer,now?:number):'flow'|'stretch'|'crunch'|'complete';
export function formatCountdown(ms:number):string;
export function formatDuration(ms:number):string;
