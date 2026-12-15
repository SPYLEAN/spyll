import {describe,it,expect,vi} from 'vitest';
// @ts-ignore Existing vanilla Web Audio module is deliberately independent of React.
import {AmbienceMixer,TRACKS} from '../../src/study-with-me/audio.js';
const levels={lofi:.65,rain:.35,wind:.2,master:1};
const voice=()=>({source:{stop:vi.fn(),disconnect:vi.fn(),onended:null},gain:{disconnect:vi.fn(),gain:{setTargetAtTime:vi.fn()}},filter:null,started:0,offset:0,duration:100,procedural:false});
describe('ambience layer safety',()=>{
 it('stops only the disabled layer and cancels its pending decode',()=>{
  const m=new AmbienceMixer(),lofi=voice(),rain=voice(),wind=voice(),pending=new AbortController();
  m.ctx={currentTime:0};m.voices={lofi,rain,wind};m.pending.set('/audio/rain.mp3',pending);
  m.configure({...levels,rain:0},0);
  expect(rain.source.stop).toHaveBeenCalledOnce();expect(lofi.source.stop).not.toHaveBeenCalled();expect(wind.source.stop).not.toHaveBeenCalled();expect(m.voices.rain).toBeUndefined();expect(pending.signal.aborted).toBe(true);
 });
 it('does not attach a stale decoded buffer for a muted layer',()=>{
  const m=new AmbienceMixer();m.enabled=true;m.ctx={createBufferSource:vi.fn()};m.master={};m.levels={...levels,wind:0};
  m.attach('wind',{},false);expect(m.ctx.createBufferSource).not.toHaveBeenCalled();
 });
 it('pauses music without stopping ambience or letting a pending music request resume it',()=>{
  const m=new AmbienceMixer(),lofi=voice(),rain=voice(),pending=new AbortController();
  m.ctx={currentTime:3};m.voices={lofi,rain};m.pending.set(TRACKS[0],pending);
  m.pauseMusic();expect(m.musicPaused).toBe(true);expect(lofi.source.stop).toHaveBeenCalledOnce();expect(rain.source.stop).not.toHaveBeenCalled();expect(pending.signal.aborted).toBe(true);
 });
 it('silences active chimes on master mute or all-off mix',()=>{
  const m=new AmbienceMixer(),chime={osc:{stop:vi.fn(),disconnect:vi.fn()},gain:{disconnect:vi.fn()}};
  m.chimes.add(chime);m.configure({...levels,lofi:0,rain:0,wind:0},0);expect(chime.osc.stop).toHaveBeenCalledOnce();expect(m.chimes.size).toBe(0);
  m.chimes.add(chime);m.disable();expect(chime.osc.stop).toHaveBeenCalledTimes(2);expect(m.chime()).toBe(false);
 });
});