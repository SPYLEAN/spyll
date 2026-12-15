import {describe,it,expect,vi} from 'vitest';
import {connectSpaceTimer,subscribeSpaceTimer,toggleSpaceTimer,type SpaceTimerSnapshot} from '../../src/study-with-me/space-timer.js';
const space=(id:string):SpaceTimerSnapshot=>({id,name:'RM revision',durationMs:1800000,remainingMs:1800000,running:false,canToggle:true});
describe('linked focus timer',()=>{
 it('uses one owner, delivers the current countdown to late subscribers and delegates start/pause',()=>{
  const toggle=vi.fn(),connection=connectSpaceTimer(space('a'),toggle),listener=vi.fn(),off=subscribeSpaceTimer(listener);
  try{expect(listener).toHaveBeenLastCalledWith(space('a'));expect(toggleSpaceTimer('a')).toBe(true);expect(toggle).toHaveBeenCalledTimes(1);
   connection.update({...space('a'),remainingMs:1799000,running:true});expect(listener).toHaveBeenLastCalledWith(expect.objectContaining({remainingMs:1799000,running:true}));
   connection.update({...space('a'),remainingMs:0,canToggle:false});expect(toggleSpaceTimer('a')).toBe(false);
  }finally{connection.disconnect();off()}expect(listener).toHaveBeenLastCalledWith(null);
 });
 it('ignores stale connections and restores no active owner after leaving',()=>{
  const a=connectSpaceTimer(space('a'),vi.fn()),toggle=vi.fn(),b=connectSpaceTimer(space('b'),toggle),listener=vi.fn(),off=subscribeSpaceTimer(listener);
  try{a.disconnect();a.update(space('a'));expect(toggleSpaceTimer('a')).toBe(false);expect(toggleSpaceTimer('b')).toBe(true);expect(toggle).toHaveBeenCalledOnce();}
  finally{b.disconnect();off()}expect(listener).toHaveBeenLastCalledWith(null);expect(toggleSpaceTimer('b')).toBe(false);
 });
});