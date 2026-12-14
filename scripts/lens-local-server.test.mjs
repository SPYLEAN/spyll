import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateRequest,validateResponse,validateSelection,createLensServer} from './lens-local-server.mjs';
const evidence=[{id:1,text:'A primary key uniquely identifies a row.'}];
test('rejects invalid evidence and hallucinated IDs',()=>{
 assert.ok(validateRequest({query:'Define primary key',evidence}));
 assert.equal(validateRequest({query:'',evidence}),null);
 assert.equal(validateRequest({query:'x',evidence:[...evidence,...evidence]}),null);
 assert.equal(validateResponse('{"steps":[{"label":"Definition","evidenceId":2}]}',evidence),null);
 assert.equal(validateResponse('{"steps":[{"label":"Definition","evidenceId":1,"text":"new fact"}]}',evidence),null);
 assert.deepEqual(validateResponse('{"steps":[{"label":"Definition","evidenceId":1}]}',evidence),[{label:'Definition',evidenceId:1}]);
});
test('local HTTP bridge validates model result and sends no request to outside hosts',async()=>{
 const mock=async(url,options)=>{assert.ok(url.startsWith('http://127.0.0.1:11434/'));if(url.endsWith('/api/tags'))return new Response(JSON.stringify({models:[{name:'qwen2.5:1.5b'}]}));const body=JSON.parse(options.body);assert.equal(body.model,'qwen2.5:1.5b');return new Response(JSON.stringify({message:{content:'{"ids":[1]}'}}));};
 const server=createLensServer(mock);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{const base='http://127.0.0.1:'+server.address().port;
 assert.deepEqual(await (await fetch(base+'/api/lens-local/status')).json(),{available:true});
 const result=await fetch(base+'/api/lens-local/guide',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:'Define primary key',evidence})});
 assert.equal(result.status,200);assert.deepEqual(await result.json(),{steps:[{label:'Key point',evidenceId:1}]});
 }finally{await new Promise(resolve=>server.close(resolve));}
});

test('model can only select original IDs, never labels or text',()=>{
 assert.deepEqual(validateSelection('{"ids":[1]}',evidence),[{label:'Key point',evidenceId:1}]);
 assert.deepEqual(validateSelection('{"ids":[]}',evidence),[]);
 for(const raw of ['{"ids":[2]}','{"ids":[1,1]}','{"ids":["1"]}','{"ids":[1],"text":"invented"}','null'])assert.equal(validateSelection(raw,evidence),null);
});
test('invalid model output is retried once and rejected if still invalid',async()=>{
 let attempts=0;
 const server=createLensServer(async()=>{attempts++;return new Response(JSON.stringify({message:{content:'{"ids":[999]}'}}));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/lens-local/guide',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:'Define primary key',evidence})});
  assert.equal(r.status,422);assert.equal(attempts,2);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
