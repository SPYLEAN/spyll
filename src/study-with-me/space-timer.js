// In-memory bridge between the mounted Study Space and the existing vanilla focus room.
let current=null,owner=null,toggle=null;
const listeners=new Set();
function notify(){for(const listener of listeners)listener(current);}
export function connectSpaceTimer(snapshot,onToggle){
 const token=Symbol('study space timer');
 owner=token;current=snapshot;toggle=onToggle;notify();
 return {
  update(next){if(owner===token&&next.id===current?.id){current=next;notify();}},
  disconnect(){if(owner===token){owner=null;current=null;toggle=null;notify();}}
 };
}
export function subscribeSpaceTimer(listener){listeners.add(listener);listener(current);return()=>listeners.delete(listener);}
export function toggleSpaceTimer(id){if(current?.id!==id||!current.canToggle||!toggle)return false;toggle();return true;}
