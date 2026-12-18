/** Schedule only. Answer content is published separately after the corresponding exam. */
export const REVIEW_PAPERS={
 'rm-dec-2026':{id:'rm-dec-2026',subjectId:'rm-22hss203',code:'22HSS203',title:'Research Methodology · December 2026',examDate:'15 December 2026',releaseAt:'2026-12-15T12:00:00+05:30'},
 'nosql-dec-2026':{id:'nosql-dec-2026',subjectId:'dmnd-23csede21',code:'23CSEDE21',title:'Data Modelling with NoSQL Databases · December 2026',examDate:'18 December 2026',releaseAt:'2026-12-18T12:00:00+05:30'}
} as const;
export type ReviewPaperId=keyof typeof REVIEW_PAPERS;
