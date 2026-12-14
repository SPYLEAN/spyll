// Opt-in real-model smoke check. Start Ollama and npm run lens:local first.
// Uses synthetic text only. Does not install models or contact external hosts.
import assert from 'node:assert/strict';
const base='http://127.0.0.1:8788/api/lens-local';
const evidence=[{id:1,text:'The median is the middle value of an ordered dataset.'},{id:2,text:'For an even number of observations, average the two middle values.'}];
const status=await fetch(base+'/status',{signal:AbortSignal.timeout(5000)});
assert.ok(status.ok,'Local bridge status request failed');
assert.equal((await status.json()).available,true,'Local Ollama model is not available; install the documented model first');
const res=await fetch(base+'/guide',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:'How do I calculate the median?',evidence}),signal:AbortSignal.timeout(22000)});
assert.ok(res.ok,'Local inference failed: '+res.status);
const {steps}=await res.json();
assert.ok(Array.isArray(steps)&&steps.length>0&&steps.length<=5,'Invalid guide size');
assert.equal(new Set(steps.map(x=>x.evidenceId)).size,steps.length,'Duplicate evidence');
for(const s of steps){assert.ok(evidence.some(e=>e.id===s.evidenceId),'Unknown evidence ID');assert.ok(['Definition','How it works','Example','Exam focus','Key point'].includes(s.label),'Unknown label');assert.deepEqual(Object.keys(s).sort(),['evidenceId','label']);}
console.log('PASS: live local model returned a source-constrained guide.');
