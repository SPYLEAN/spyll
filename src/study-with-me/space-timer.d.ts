export interface SpaceTimerSnapshot {id:string;name:string;durationMs:number;remainingMs:number;running:boolean;canToggle:boolean}
export interface SpaceTimerConnection {update(snapshot:SpaceTimerSnapshot):void;disconnect():void}
export function connectSpaceTimer(snapshot:SpaceTimerSnapshot,onToggle:()=>void):SpaceTimerConnection;
export function subscribeSpaceTimer(listener:(snapshot:SpaceTimerSnapshot|null)=>void):()=>void;
export function toggleSpaceTimer(id:string):boolean;
