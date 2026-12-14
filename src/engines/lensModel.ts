/**
 * spyll. Lens v1: locally trained, extractive topic classifier.
 * Learns weighted term vectors from published source-backed topic documents.
 * No remote inference, model download, tracking, or generated academic claims.
 * Classifier output is a ranking signal only; retrieval still supplies the actual answer.
 */
import type {SubjectPack} from '../schema/contentPack';

const STOP=new Set('a an the of for to with and or in on by is are was were be been how what why when where which can could should would explain describe define give list tell me about write show compare difference between example examples please topic question answer notes marks module meaning good main key using use used'.split(' '));
export function lensTokens(input:string):string[]{
 return input.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(t=>t.length>=2&&!STOP.has(t)).map(t=>{
  if(t.length>5&&t.endsWith('ies'))return t.slice(0,-3)+'y';
  if(t.length>4&&t.endsWith('s')&&!t.endsWith('ss'))return t.slice(0,-1);
  return t;
 });
}
type Features=Map<string,number>;
function addTerms(target:Features,text:string,weight:number){for(const term of new Set(lensTokens(text)))target.set(term,(target.get(term)??0)+weight);}
export interface LensDocument {topicId:string;moduleNumber:number;title:string;features:Features;titleTerms:Set<string>;norm:number}
export interface LensModel {subjectId:string;contentVersion:string;documents:LensDocument[];idf:Map<string,number>}
export interface LensHit {topicId:string;moduleNumber:number;title:string;similarity:number;coverage:number;titleOverlap:number}
export interface LensPrediction {hits:LensHit[];strong:LensHit|null}
const modelCache=new WeakMap<SubjectPack,LensModel>();

export function trainLens(pack:SubjectPack):LensModel{
 const cached=modelCache.get(pack);if(cached)return cached;
 const documents:LensDocument[]=[];
 for(const mod of pack.modules)for(const topic of mod.topics){
  if(!['verified','reviewed_supplementary'].includes(topic.verificationStatus))continue;
  const features:Features=new Map();
  addTerms(features,topic.title,6);
  for(const h of topic.headers)addTerms(features,h,2);
  addTerms(features,topic.meaning,2);
  addTerms(features,topic.detailedExplanation,1);
  for(const q of pack.questions){
   if(q.topicId!==topic.id||q.type==='mcq'||q.origin==='generated_practice'||!['verified','reviewed_supplementary'].includes(q.verificationStatus))continue;
   addTerms(features,q.question,1);
  }
  documents.push({topicId:topic.id,moduleNumber:mod.number,title:topic.title,features,titleTerms:new Set(lensTokens(topic.title)),norm:0});
 }
 const df=new Map<string,number>();
 for(const d of documents)for(const token of d.features.keys())df.set(token,(df.get(token)??0)+1);
 const idf=new Map<string,number>();for(const [t,n] of df)idf.set(t,1+Math.log((documents.length+1)/(n+1)));
 for(const d of documents){
  for(const [t,w] of d.features)d.features.set(t,Math.log1p(w)*(idf.get(t)??1));
  d.norm=Math.sqrt([...d.features.values()].reduce((sum,w)=>sum+w*w,0));
 }
 const model={subjectId:pack.subject.id,contentVersion:pack.packVersion,documents,idf};
 modelCache.set(pack,model);return model;
}
export function predictLens(model:LensModel,query:string,scope?:{moduleNumber?:number;topicId?:string}):LensPrediction{
 const tokens=[...new Set(lensTokens(query))];
 if(tokens.length<2||tokens.length>40)return {hits:[],strong:null};
 const qWeights=tokens.map(t=>model.idf.get(t)??(1+Math.log(model.documents.length+1)));
 const qNorm=Math.sqrt(qWeights.reduce((s,w)=>s+w*w,0));
 const hits:LensHit[]=[];
 for(const d of model.documents){
  if(scope?.moduleNumber&&scope.moduleNumber!==d.moduleNumber||scope?.topicId&&scope.topicId!==d.topicId)continue;
  let dot=0,matched=0,titleOverlap=0;
  for(let i=0;i<tokens.length;i++){const t=tokens[i]!;const w=d.features.get(t);if(w){matched++;dot+=w*qWeights[i]!;}if(d.titleTerms.has(t))titleOverlap++;}
  if(!dot||!d.norm)continue;
  hits.push({topicId:d.topicId,moduleNumber:d.moduleNumber,title:d.title,similarity:dot/(d.norm*qNorm),coverage:matched/tokens.length,titleOverlap});
 }
 hits.sort((a,b)=>b.similarity-a.similarity||b.coverage-a.coverage||a.topicId.localeCompare(b.topicId));
 const top=hits[0],runner=hits[1];
 // These are conservative retrieval gates, not calibrated probabilities.
 const strong=top&&top.coverage>=0.67&&top.titleOverlap>=1&&top.similarity>=0.20&&(!runner||top.similarity-runner.similarity>=0.055)?top:null;
 return {hits:hits.slice(0,4),strong};
}
