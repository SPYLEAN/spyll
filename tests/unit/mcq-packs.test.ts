import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { generateDeterministicPaper, gradeObjectiveQuestions, createExamAttempt, type ExamGenerationConfig } from '../../src/engines/examEngine';
import { validateSubjectPack, type ContentManifest, type SubjectPack } from '../../src/schema/contentPack';
const manifest: ContentManifest=JSON.parse(fs.readFileSync('public/content/manifest.json','utf8'));
describe('Published MCQ practice packs',()=>{
  for(const entry of manifest.subjects){
    it(`${entry.code}: every topic covered, honest shortfalls, grading`,()=>{
      const pack: SubjectPack=JSON.parse(fs.readFileSync(path.join('public',entry.url.replace(/^\//,'')),'utf8'));
      expect(validateSubjectPack(pack).valid).toBe(true);
      const mcqs=pack.questions.filter(q=>q.type==='mcq');
      expect(mcqs).toHaveLength(entry.counts.mcqs!);
      expect(mcqs.length).toBeGreaterThan(25);
      for(const m of pack.modules)for(const t of m.topics)expect(mcqs.some(q=>q.topicId===t.id)).toBe(true);
      for(const q of mcqs){expect(q.origin).toBe('generated_practice');expect(q.paperRef).toBeNull();expect(q.options).toHaveLength(4);expect(new Set(q.options).size).toBe(4);expect(q.options?.[q.correctOptionIndex!]).toBe(q.conciseAnswer);}
      const cfg: ExamGenerationConfig={title:'Practice',templateId:'mcq-learn',officialPattern:false,sections:[{name:'MCQ',marksPerQuestion:1,count:50,perModuleSpread:true}],modules:[1],types:['mcq'],timed:false,durationMinutes:5,seed:7};
      const paper=generateDeterministicPaper(pack,cfg);
      expect(paper.questions).toHaveLength(mcqs.filter(q=>q.moduleNumber===1).length);expect(paper.satisfied).toBe(false);
      expect(new Set(paper.questions.map(q=>q.id)).size).toBe(paper.questions.length);
      const attempt=createExamAttempt(pack,paper,cfg);
      const q=paper.questions[0]!;
      attempt.answers[q.id]={questionId:q.id,selectedOptionIndex:q.correctOptionIndex,textAnswer:'',flagged:false,updatedAt:attempt.updatedAt};
      expect(gradeObjectiveQuestions(attempt,pack)[q.id]?.isCorrect).toBe(true);
    });
  }
});
