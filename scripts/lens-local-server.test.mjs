import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateRequest,validateResponse,createLensServer} from './lens-local-server.mjs';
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
 const mock=async(url,options)=>{assert.ok(url.startsWith('http://127.0.0.1:11434/'));if(url.endsWith('/api/tags'))return new Response(JSON.stringify({models:[{name:'qwen2.5:1.5b'}]}));const body=JSON.parse(options.body);assert.equal(body.model,'qwen2.5:1.5b');return new Response(JSON.stringify({message:{content:'{"steps":[{"label":"Definition","evidenceId":1}]}'}}));};
 const server=createLensServer(mock);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{const base='http://127.0.0.1:'+server.address().port;
 assert.deepEqual(await (await fetch(base+'/api/lens-local/status')).json(),{available:true});
 const result=await fetch(base+'/api/lens-local/guide',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:'Define primary key',evidence})});
 assert.equal(result.status,200);assert.deepEqual(await result.json(),{steps:[{label:'Definition',evidenceId:1}]});
 }finally{await new Promise(resolve=>server.close(resolve));}
});
