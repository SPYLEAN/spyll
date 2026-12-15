import {spawnSync} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';
const base=process.env.SPYLL_AUDIT_URL||'http://127.0.0.1:4173';
const parsed=new URL(base);
if(!['127.0.0.1','localhost','spyll-sooty.vercel.app'].includes(parsed.hostname))throw Error('Use the local preview or production spyll domain.');
mkdirSync('quality-reports',{recursive:true});
const failures=[];
for(const route of ['/','/dashboard']){
 for(const device of ['mobile','desktop'])for(const sample of route==='/'&&device==='mobile'?[1,2,3]:[1]){
  const prefix='quality-reports/'+(route==='/'?'landing':'dashboard')+'-'+device+(sample>1?'-'+sample:'');
  const categories=['performance','accessibility','best-practices',...(route==='/'?['seo']:[])];
  const args=['--yes','lighthouse@12.8.2',new URL(route,base).href,'--quiet','--chrome-flags=--headless --no-sandbox','--output=json','--output-path='+prefix+'.json','--only-categories='+categories.join(',')];
  if(device==='desktop')args.push('--preset=desktop');
  const run=spawnSync('npx',args,{stdio:'inherit',timeout:180000});
  if(run.status!==0){failures.push(prefix+': audit execution failed');continue;}
  const report=JSON.parse(readFileSync(prefix+'.json','utf8'));
  if(report.runtimeError){failures.push(prefix+': '+report.runtimeError.message);continue;}
  for(const key of ['first-contentful-paint','largest-contentful-paint','speed-index','total-blocking-time','cumulative-layout-shift']){
   const a=report.audits[key];if(a)console.log(prefix+' '+key+': '+a.displayValue);
  }
  for(const key of ['bootup-time','mainthread-work-breakdown','long-tasks']){const a=report.audits[key];if(a)console.log(prefix+' '+key+': '+(a.displayValue??'')+' '+JSON.stringify(a.details?.items?.slice(0,5)??[]));}
  const shifts=report.audits['layout-shifts']?.details?.items??[];
  for(const shift of shifts.slice(0,5))console.log(prefix+' layout shift: '+(shift.node?.selector??shift.node?.snippet??'unknown')+' '+(shift.score??''));
  const opportunities=Object.values(report.audits).filter(a=>a.details?.type==='opportunity'&&a.details.overallSavingsMs>0).sort((a,b)=>b.details.overallSavingsMs-a.details.overallSavingsMs).slice(0,5);
  for(const a of opportunities)console.log(prefix+' opportunity: '+a.title+' '+Math.round(a.details.overallSavingsMs)+'ms');
  for(const category of categories){
   const value=report.categories[category]?.score;
   console.log(prefix+' '+category+': '+(value==null?'unmeasured':Math.round(value*100)));
   if(value==null||value<0.9)failures.push(prefix+' '+category+' below 90');
  }
 }
}
if(failures.length){console.error('QUALITY GATE NOT MET:\n'+failures.join('\n'));process.exitCode=1;}
