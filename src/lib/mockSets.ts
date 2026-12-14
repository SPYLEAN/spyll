import type {SubjectPack} from '../schema/contentPack';
import {generateDeterministicPaper, type ExamGenerationConfig} from '../engines/examEngine';
export const MOCK_SEEDS=[1201,2417,3691,4871,5987] as const;
export function fullMockTemplate(pack:SubjectPack){return pack.examTemplates.find(t=>t.totalMarks===100)??pack.examTemplates[0];}
export function mockSetConfig(pack:SubjectPack,seed:number):ExamGenerationConfig|null{
 const t=fullMockTemplate(pack);if(!t)return null;
 const n=MOCK_SEEDS.findIndex(s=>s===seed)+1;
 return {title:pack.subject.shortCode+' · Mock '+(n||'mix'),templateId:t.id,officialPattern:t.officialPattern,sections:t.sections,modules:pack.modules.map(m=>m.number),types:['descriptive','numerical','code','case_study'],timed:true,durationMinutes:t.durationMinutes,seed};
}
export function buildMockSets(pack:SubjectPack){
 return MOCK_SEEDS.flatMap((seed,i)=>{const config=mockSetConfig(pack,seed);return config?[{number:i+1,config,paper:generateDeterministicPaper(pack,config)}]:[];});
}
