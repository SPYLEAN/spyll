import {describe,it,expect} from 'vitest';
import {freshTimer,normalizeTimer,startTimer,pauseTimer,finishTimer,remainingMs,phaseFor,formatCountdown} from '../../src/study-with-me/timer.js';
describe('Study With Me persistent countdown',()=>{
 it('uses absolute end time across reloads and delayed ticks',()=>{const s=startTimer(freshTimer(60),1000,'a');const restored=normalizeTimer(JSON.parse(JSON.stringify(s)));expect(remainingMs(restored,61000)).toBe(3540000);expect(formatCountdown(remainingMs(restored,61000))).toBe('00:59:00');});
 it('pauses and resumes without consuming paused time',()=>{const s=pauseTimer(startTimer(freshTimer(120),1000,'a'),61000);expect(remainingMs(s,999999)).toBe(7140000);const r=startTimer(s,1000000,'b');expect(r.sessionId).toBe('a');expect(remainingMs(r,1060000)).toBe(7080000);});
 it('uses the final five percent or five minutes, whichever comes first',()=>{const s=startTimer(freshTimer(180),0,'a');expect(phaseFor(s,0)).toBe('flow');expect(phaseFor(s,144*60000)).toBe('stretch');expect(phaseFor(s,171*60000)).toBe('crunch');const one=startTimer(freshTimer(60),0,'b');expect(phaseFor(one,55*60000)).toBe('crunch');});
 it('finishes once, persists completion and restarts safely',()=>{const s=startTimer(freshTimer(1,'custom'),1000,'a');const f=finishTimer(s,61000);expect(f.isRunning).toBe(false);expect(f.completedAt).toBe(61000);expect(phaseFor(f,80000)).toBe('complete');expect(finishTimer(f,80000)).toEqual(f);const r=startTimer(f,90000,'b');expect(r.sessionId).toBe('b');expect(remainingMs(r,90000)).toBe(60000);});
 it('handles invalid storage and clamps invalid duration',()=>{expect(normalizeTimer({duration:-1}).duration).toBe(3600000);expect(freshTimer(0).duration).toBe(3600000);expect(formatCountdown(-100)).toBe('00:00:00');});
});
