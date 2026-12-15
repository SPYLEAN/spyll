import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {expect,it} from 'vitest';
it('precaches every shell asset with bounded concurrency, even after a failed fetch',async()=>{
 const handlers:Record<string,(event:{waitUntil:(p:Promise<unknown>)=>void})=>void>={};
 const seen:string[]=[];let active=0,max=0;
 const context=createContext({self:{addEventListener:(name:string,handler:typeof handlers[string])=>{handlers[name]=handler},skipWaiting:()=>{}},caches:{open:async()=>({add:async(url:string)=>{seen.push(url);active++;max=Math.max(max,active);await Promise.resolve();active--;if(url==='/favicon.ico')throw Error('network');}})}});
 runInContext(readFileSync('public/sw.js','utf8'),context);
 const expected=Array.from(runInContext('new Set(SHELL_URLS)',context) as Set<string>);
 let pending:Promise<unknown>|undefined;
 handlers.install!({waitUntil:p=>{pending=p}});
 expect(pending).toBeDefined();await pending;
 expect(max).toBeLessThanOrEqual(4);expect(max).toBeGreaterThan(1);
 expect(seen.sort()).toEqual(expected.sort());expect(seen.some(url=>url.startsWith('/audio/'))).toBe(false);
});
