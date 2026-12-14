/** Topic-specific editorial video references. External enrichment, not exam-answer evidence.
 * Links selected using publisher/video descriptions on 2026-12-14; not all playback or transcripts audited.
 * No remote fetch or YouTube dependency in the study engine.
 */
export interface StudyVideo {id:string;title:string;channel:string;focus:string;start?:number}
const rm=(id:string,title:string,focus:string):StudyVideo=>({id,title,channel:'Grad Coach',focus});
const backend=(start:number,focus:string):StudyVideo=>({id:'KOutPbKc9UM',title:'Intro to Backend Web Development',channel:'freeCodeCamp.org',focus,start});
const mern=(start:number,focus:string):StudyVideo=>({id:'F9gB5b4jgOI',title:'MERN Stack Tutorial for Beginners',channel:'freeCodeCamp.org',focus,start});
const story:StudyVideo={id:'JOs-q7rXqdk',title:'4 ways to tell a great story',channel:'TED-Ed',focus:'Storytelling essentials'};
const interview:StudyVideo={id:'6H3dAFWHRnA',title:'Before the Interview',channel:'University of Toronto Scarborough Career Centre',focus:'Interview preparation · 5:38'};
export const STUDY_VIDEOS:Record<string,StudyVideo>={
 "rm-22hss203-m1-t8-scientific-method-c-114":{"id":"N6IAzlugWw0","title":"The scientific method","channel":"Khan Academy","focus":"Observation, hypotheses, experiments and refinement"},
 "bcst-22hss101-m1-t7-swot-and-goals":{"id":"PBOtnyt7BP4","title":"How to Carry Out a Personal SWOT Analysis","channel":"Mindtools Kineo","focus":"Personal SWOT and career opportunities"},
 "bcst-22hss101-m2-t2-letter-format":{"id":"7xUTguLaaXI","title":"Writing a Formal Business Letter","channel":"LearnFree","focus":"Business letter structure and format"},
 "bcst-22hss101-m2-t3-email-etiquette":{"id":"amJZXjxnhTI","title":"Writing an Effective Business Email","channel":"LearnFree","focus":"Professional email structure and revision"},
 "bcst-22hss101-m2-t4-memo-format":{"id":"eHZdnldGuls","title":"Writing a Clear Business Memo","channel":"LearnFree","focus":"Memo header, body and revision"},
 "bcst-22hss101-m3-t7-negotiation":{"id":"4HzZXoOPObg","title":"What the Best Negotiators Do Differently","channel":"Harvard Business Review","focus":"Collaborative negotiation and understanding the other party"},
 "bp-23csede11-m5-t3-connection-and-shell":{"id":"fbYExfeFsI0","title":"MongoDB & Node.js: Connecting & CRUD Operations (Part 1 of 4)","channel":"MongoDB","focus":"Node connection demonstration; shell commands remain in course notes","start":60},
 "bp-23csede11-m5-t6-mongoose-crud-workflow":{"id":"5E4YC-AyqCM","title":"Mongoose + Express CRUD: Perform Create, Read, Update, Delete in MongoDB","channel":"Thapa Technical","focus":"CRUD with Mongoose; Hindi-language walkthrough, use notes for exam syntax"},
 "dmnd-23csede21-m3-t6-consistency-transactions-availability":{"id":"bdS03tgD2QQ","title":"MongoDB & Node.js: Create an ACID Transaction (Part 3 of 4)","channel":"MongoDB","focus":"ACID transactions and sessions; availability and consistency trade-offs remain in notes","start":66},
 "dmnd-23csede21-m3-t7-use-cases-and-limitations":{"id":"fbYExfeFsI0","title":"MongoDB & Node.js: Connecting & CRUD Operations (Part 1 of 4)","channel":"MongoDB","focus":"Example document database application; limitations remain in notes","start":502},

 'rm-22hss203-m4-t6-sample-size':{id:'dRYKi6pIUaU',title:"Cochran's Formula for Sample Size",channel:'Stephanie Glen',focus:'Cochran formula and confidence-level assumptions; use course notes for finite-population adjustment'},

 "rm-22hss203-m1-t6-good-research-and-thinking-barriers":{"id":"TEqYnV6KWfY","title":"Research Methodology 101","channel":"Grad Coach","focus":"Justifying research choices; thinking barriers remain in course notes","start":3339},
 "rm-22hss203-m2-t6-evaluate-and-redesign":{"id":"TEqYnV6KWfY","title":"Research Methodology 101","channel":"Grad Coach","focus":"Aligning the question, approach and practical constraints","start":3339},
 "rm-22hss203-m4-t9-depth-interviews-and-projective-methods-c-085-c-":{"id":"TEqYnV6KWfY","title":"Research Methodology 101","channel":"Grad Coach","focus":"Interview and focus-group methods; projective techniques remain in the notes","start":1873},
 "rm-22hss203-m5-t3-skewness":{"id":"U0NZu6f5TMI","title":"Skewness - Right, Left & Symmetric Distribution","channel":"The Organic Chemistry Tutor","focus":"Skewness, mean, median, mode and boxplots"},
 "rm-22hss203-m5-t6-choose-the-analysis":{"id":"TEqYnV6KWfY","title":"Research Methodology 101","channel":"Grad Coach","focus":"Choosing qualitative and quantitative analysis methods","start":2408},
 "bp-23csede11-m4-t2-vite-and-jsx":{"id":"x4rFhThSX04","title":"Learn React JS - Full Beginner’s Tutorial & Practice Projects","channel":"freeCodeCamp.org","focus":"Section 1 covers Vite setup and JSX"},
 "bp-23csede11-m4-t7-styling-rendering-and-debugging":{"id":"x4rFhThSX04","title":"Learn React JS - Full Beginner’s Tutorial & Practice Projects","channel":"freeCodeCamp.org","focus":"React component styling and rendering in Section 1"},
 "bp-23csede11-m4-t8-10-mark-app-blueprint":{"id":"x4rFhThSX04","title":"Learn React JS - Full Beginner’s Tutorial & Practice Projects","channel":"freeCodeCamp.org","focus":"Travel Journal project; use course notes for the 10-mark answer structure","start":8279},
 "bp-23csede11-m5-t1-nosql-and-mongodb-hierarchy":{"id":"ayNI9Q84v8g","title":"Quick Start: How to Perform the CRUD Operations Using MongoDB & Node.js","channel":"MongoDB","focus":"Documents and collections; historical driver examples may differ from current versions","start":531},
 "bp-23csede11-m5-t4-crud-and-operators":{"id":"ayNI9Q84v8g","title":"Quick Start: How to Perform the CRUD Operations Using MongoDB & Node.js","channel":"MongoDB","focus":"Create/read/update/delete and query operators; check current driver syntax","start":661},
 "dmnd-23csede21-m3-t1-document-model":{"id":"ayNI9Q84v8g","title":"Quick Start: How to Perform the CRUD Operations Using MongoDB & Node.js","channel":"MongoDB","focus":"Document and collection storage model","start":531},
 "dmnd-23csede21-m3-t3-mongodb-features":{"id":"ayNI9Q84v8g","title":"Quick Start: How to Perform the CRUD Operations Using MongoDB & Node.js","channel":"MongoDB","focus":"Document operations and query features; not a complete feature survey","start":531},
 "dmnd-23csede21-m2-t1-distribution-models":{"id":"bI8Ry6GhMSE","title":"Database Replication Explained (in 5 Minutes)","channel":"Exponent","focus":"Replication as one distribution model; sharding is covered separately in notes"},
 "dmnd-23csede21-m2-t3-primary-secondary-replication":{"id":"bI8Ry6GhMSE","title":"Database Replication Explained (in 5 Minutes)","channel":"Exponent","focus":"Replication basics and leader-based examples"},

 "bcst-22hss101-m3-t5-cover-letter-and-video-r-sum":{"id":"3etzKSdtvxE","title":"How to Write a Cover Letter That Sounds Like YOU (and Gets Noticed)","channel":"Harvard Business Review","focus":"Cover letter preparation; video résumé requirements remain in the syllabus"},
 "bcst-22hss101-m4-t4-rapport-and-interpersonal-skills":{"id":"eIho2S0ZahI","title":"How to Speak So That People Want to Listen","channel":"TED","focus":"Speaking with empathy and building listener engagement"},
 "bcst-22hss101-m1-t5-verbal-and-nonverbal-communication":{"id":"eIho2S0ZahI","title":"How to Speak So That People Want to Listen","channel":"TED","focus":"Voice, delivery and verbal expression; nonverbal communication is covered in the notes"},

 "rm-22hss203-m4-t3-questionnaire-construction":{"id":"FkX-t0Pgzzs","title":"Designing a Questionnaire or Survey - statistics help","channel":"Dr Nic's Maths and Stats","focus":"Questionnaire planning, design and checking questions"},
 "rm-22hss203-m4-t4-pilot-study":{"id":"FkX-t0Pgzzs","title":"Designing a Questionnaire or Survey - statistics help","channel":"Dr Nic's Maths and Stats","focus":"Piloting and checking a survey before data collection"},
 "rm-22hss203-m3-t5-measurement-tool-cdii":{"id":"n34OnLnKzIg","title":"Writing Good Survey Questions - Statistics Help","channel":"Dr Nic's Maths and Stats","focus":"Writing effective questions for a measurement instrument; use the course notes for the CDII framework"},
 "dmnd-23csede21-m4-t1-column-family-model":{"id":"9jigJQ5y8qg","title":"Apache Cassandra NoSQL Database - Data Modeling and CQL (Full Course)","channel":"Caleb Curry","focus":"Keyspaces, partition keys and Cassandra tables","start":232},
 "dmnd-23csede21-m4-t2-cassandra-architecture":{"id":"8g-f9uPzW04","title":"Cassandra Tutorial - Complete NoSQL Database Course","channel":"Alpha Brains Courses","focus":"Distributed architecture, gossip, partitioning and replication; historical setup chapters may be outdated","start":1531},
 "dmnd-23csede21-m4-t3-write-path":{"id":"8g-f9uPzW04","title":"Cassandra Tutorial - Complete NoSQL Database Course","channel":"Alpha Brains Courses","focus":"Write methods, in-memory and disk storage overview","start":6391},
 "dmnd-23csede21-m4-t4-read-path":{"id":"HuDJBTPdaOA","title":"Cassandra Internals: The Read Path","channel":"DataStax","focus":"Advanced read path explanation; historical implementation details may vary by version"},
 "dmnd-23csede21-m4-t5-consistency-availability-and-transactions":{"id":"8g-f9uPzW04","title":"Cassandra Tutorial - Complete NoSQL Database Course","channel":"Alpha Brains Courses","focus":"Cassandra consistency and repair; transaction coverage remains in the notes","start":22547},
 "dmnd-23csede21-m4-t6-cql-and-query-driven-modelling":{"id":"9jigJQ5y8qg","title":"Apache Cassandra NoSQL Database - Data Modeling and CQL (Full Course)","channel":"Caleb Curry","focus":"CQL queries, secondary indexes and modelling for query patterns","start":885},
 "dmnd-23csede21-m4-t7-scaling-and-suitable-use":{"id":"8g-f9uPzW04","title":"Cassandra Tutorial - Complete NoSQL Database Course","channel":"Alpha Brains Courses","focus":"Cassandra use cases; scaling details in course notes","start":564},
 "dmnd-23csede21-m2-t4-peer-to-peer-replication":{"id":"8g-f9uPzW04","title":"Cassandra Tutorial - Complete NoSQL Database Course","channel":"Alpha Brains Courses","focus":"Example of peer-oriented replication and data distribution in Cassandra","start":2354},
 "dmnd-23csede21-m1-t6-schemaless-materialized-views":{"id":"9jigJQ5y8qg","title":"Apache Cassandra NoSQL Database - Data Modeling and CQL (Full Course)","channel":"Caleb Curry","focus":"Cassandra materialized views example; schemaless models remain in course notes","start":1315},

 "rm-22hss203-m5-t2-central-tendency-and-dispersion":{"id":"SzZ6GpcfoQY","title":"Calculating the Mean, Variance and Standard Deviation, Clearly Explained!!!","channel":"StatQuest with Josh Starmer","focus":"Mean, variance and standard deviation; consult course notes for other measures"},
 "bcst-22hss101-m3-t4-r-sum-components":{"id":"NcD3nufvA7Y","title":"How to Write a Resume That Stands Out","channel":"Harvard Business Review","focus":"Resume headlines, achievements and content"},
 "bcst-22hss101-m3-t3-r-sum-types":{"id":"NcD3nufvA7Y","title":"How to Write a Resume That Stands Out","channel":"Harvard Business Review","focus":"Supplementary resume preparation; prescribed resume types are in the notes"},
 "bp-23csede11-m4-t6-list-and-conditional-rendering":{"id":"6Ied4aZxUzc","title":"React Fundamentals - Full Course for Beginners","channel":"freeCodeCamp.org","focus":"Conditional rendering and lists","start":2403},
 "bp-23csede11-m4-t5-controlled-input-and-forms":{"id":"x4rFhThSX04","title":"Learn React JS - Full Beginner’s Tutorial & Practice Projects","channel":"freeCodeCamp.org","focus":"React forms and input handling; follow the course form chapter"},
 "bp-23csede11-m5-t2-data-modeling":{"id":"NQ1li804gWk","title":"11 Guidelines for Embedding or Referencing in MongoDB","channel":"MongoDB","focus":"Data relationship modelling and schema choices"},
 "dmnd-23csede21-m3-t5-embedding-vs-referencing":{"id":"NQ1li804gWk","title":"11 Guidelines for Embedding or Referencing in MongoDB","channel":"MongoDB","focus":"Choosing embedded documents or references"},
 "dmnd-23csede21-m1-t1-relational-databases-and-their-value":{"id":"Q5aTUc7c4jg","title":"SQL vs. NoSQL: What's the difference?","channel":"IBM Technology","focus":"Relational and non-relational data models"},
 "dmnd-23csede21-m1-t3-nosql-emergence-and-trade-offs":{"id":"Q5aTUc7c4jg","title":"SQL vs. NoSQL: What's the difference?","channel":"IBM Technology","focus":"Database selection trade-offs"},
 "dmnd-23csede21-m3-t2-document-vs-key-value-rdbms":{"id":"Q5aTUc7c4jg","title":"SQL vs. NoSQL: What's the difference?","channel":"IBM Technology","focus":"SQL versus NoSQL background; document/key-value differences remain in notes"},
 "dmnd-23csede21-m5-t3-neo4j-and-cypher":{"id":"K3nSwMheWng","title":"GraphAcademy Live: Cypher Fundamentals","channel":"Neo4j","focus":"Cypher query foundations"},
 "dmnd-23csede21-m5-t4-relationship-queries-and-indexing":{"id":"K3nSwMheWng","title":"GraphAcademy Live: Cypher Fundamentals","channel":"Neo4j","focus":"Querying graph relationships; indexing specifics remain in notes"},

 "bp-23csede11-m1-t7-basic-http-server":{"id":"Oe421EPjeBE","title":"Node.js and Express.js - Full Course","channel":"freeCodeCamp.org","focus":"HTTP module and basic server setup","start":5758},
 "bp-23csede11-m2-t1-node-js-runtime":{"id":"Oe421EPjeBE","title":"Node.js and Express.js - Full Course","channel":"freeCodeCamp.org","focus":"Node.js runtime and server-side JavaScript","start":101},
 "bp-23csede11-m2-t3-repl":{"id":"Oe421EPjeBE","title":"Node.js and Express.js - Full Course","channel":"freeCodeCamp.org","focus":"Node REPL demonstration","start":668},
 "bp-23csede11-m2-t6-modules-and-debugging":{"id":"Oe421EPjeBE","title":"Node.js and Express.js - Full Course","channel":"freeCodeCamp.org","focus":"Module setup and imports; debugging details remain in the notes","start":1774},
 "bp-23csede11-m2-t7-event-driven-execution":{"id":"Oe421EPjeBE","title":"Node.js and Express.js - Full Course","channel":"freeCodeCamp.org","focus":"Event loop and asynchronous execution","start":8858},
 "bp-23csede11-m3-t5-router-and-application-configuration":{"id":"Oe421EPjeBE","title":"Node.js and Express.js - Full Course","channel":"freeCodeCamp.org","focus":"Express Router setup and controllers","start":28205},
 "bp-23csede11-m3-t7-student-api-answer-framework":{"id":"Oe421EPjeBE","title":"Node.js and Express.js - Full Course","channel":"freeCodeCamp.org","focus":"Example GET/POST/PUT/DELETE API implementation; use notes for the exam answer framework","start":24206},

 "rm-22hss203-m1-t5-eleven-step-process":{"id":"1Ir9z_O4P3A","title":"How To Write A Dissertation Or Thesis - 8 Step Tutorial + Examples","channel":"Grad Coach","focus":"A complementary eight-step research workflow; use the notes for the prescribed eleven steps"},
 "rm-22hss203-m2-t7-research-plan":{"id":"Hs5qVavUjwI","title":"Research Proposal Examples & Samples","channel":"Grad Coach","focus":"Project planning and feasibility","start":811},
 "rm-22hss203-m2-t10-design-formulation-c-064-c-134":{"id":"oUiKwFNzKDM","title":"How To Write A Research Proposal 101","channel":"Grad Coach","focus":"Methodology choices when formulating a design","start":282},
 "rm-22hss203-m4-t1-primary-vs-secondary":{"id":"q17s84ADGfA","title":"Research Design: Choosing your Data Collection Methods","channel":"Scribbr","focus":"Primary collection compared with secondary data","start":239},
 "rm-22hss203-m4-t2-primary-methods":{"id":"q17s84ADGfA","title":"Research Design: Choosing your Data Collection Methods","channel":"Scribbr","focus":"Surveys, interviews and observations","start":31},
 "rm-22hss203-m4-t11-observation-and-interviews-c-090-c-091":{"id":"q17s84ADGfA","title":"Research Design: Choosing your Data Collection Methods","channel":"Scribbr","focus":"Interviews and observation","start":76},
 "rm-22hss203-m5-t9-coding-and-classification-c-106-c-107":{"id":"8MHkVtE_sVw","title":"Qualitative Coding Tutorial","channel":"Grad Coach","focus":"Qualitative coding example; course notes cover other classification methods"},
 "rm-22hss203-m5-t13-normal-distribution-skewness-and-kurtosis-c-112":{"id":"rzFX5NWojp0","title":"The Normal Distribution, Clearly Explained!!!","channel":"StatQuest with Josh Starmer","focus":"Normal distribution foundation; skewness and kurtosis remain in the notes"},

 'dmnd-23csede21-m5-t1-graph-database-model':{id:'gZEe-4cyA9c',title:'What Is a Graph Database?',channel:'Neo4j',focus:'Graph relationships and connected data; vendor introduction'},
 'dmnd-23csede21-m5-t2-graph-vs-relational':{id:'gZEe-4cyA9c',title:'What Is a Graph Database?',channel:'Neo4j',focus:'Graph vs relational approaches; vendor perspective'},

 'bcst-22hss101-m4-t1-public-speaking-and-elevator-pitch':{id:'1sOgYNgq88E',title:'What’s the best way to give a presentation?',channel:'TED-Ed',focus:'Planning a confident talk; elevator-pitch specifics are in the notes'},
 'bcst-22hss101-m5-t2-presentation-planning':{id:'1sOgYNgq88E',title:'What’s the best way to give a presentation?',channel:'TED-Ed',focus:'Plan your presentation around a clear idea'},
 'bcst-22hss101-m5-t4-delivery-and-audience-engagement':{id:'1uTRlM6MbMo',title:'How to present your ideas effectively',channel:'TED-Ed',focus:'Three strategies for presenting ideas to an audience'},
 'bcst-22hss101-m2-t7-speech-and-writing-structure':{id:'1sOgYNgq88E',title:'What’s the best way to give a presentation?',channel:'TED-Ed',focus:'Speech planning; writing structure remains in the notes'},

 'rm-22hss203-m3-t2-sound-measurement-vrp':{id:'clAJ1sXwzNQ',title:'What Are Validity & Reliability In Research?',channel:'Grad Coach',focus:'Validity and reliability of measurements'},
 'rm-22hss203-m3-t6-instrument-validation':{id:'clAJ1sXwzNQ',title:'What Are Validity & Reliability In Research?',channel:'Grad Coach',focus:'Instrument validation',start:92},
 'rm-22hss203-m3-t7-reliability-numericals':{id:'clAJ1sXwzNQ',title:'What Are Validity & Reliability In Research?',channel:'Grad Coach',focus:'Reliability concepts before numerical practice',start:276},

 'rm-22hss203-m1-t1-research-objectives-eddh':{id:'9d3JO-mCzfw',title:'Research Aims, Objectives & Research Questions',channel:'Grad Coach',focus:'Research aims, objectives and questions',start:394},
 'rm-22hss203-m1-t7-literature-discovery':{id:'LPLvMQCkZd4',title:'How to Write a Literature Review (The Smart Way)',channel:'Grad Coach',focus:'Find and evaluate relevant literature',start:151},
 'rm-22hss203-m2-t2-variables-and-hypotheses':{id:'9d3JO-mCzfw',title:'Research Aims, Objectives & Research Questions',channel:'Grad Coach',focus:'Research questions and hypotheses',start:986},
 'rm-22hss203-m5-t4-correlation-and-regression':{id:'xZ_z8KWkhXE',title:"Pearson's Correlation, Clearly Explained!!!",channel:'StatQuest with Josh Starmer',focus:'Pearson correlation; regression remains in the notes'},
 'rm-22hss203-m5-t15-measures-of-relationships-c-174':{id:'xZ_z8KWkhXE',title:"Pearson's Correlation, Clearly Explained!!!",channel:'StatQuest with Josh Starmer',focus:'Pearson correlation as one relationship measure'},
 'bp-23csede11-m4-t3-components-and-props':{id:'IYvD9oBCuJI',title:'React State Vs Props',channel:'Web Dev Simplified',focus:'Component props and state'},
 'bp-23csede11-m4-t4-state-and-events':{id:'IYvD9oBCuJI',title:'React State Vs Props',channel:'Web Dev Simplified',focus:'State versus props; event details in notes'},
 'dmnd-23csede21-m2-t2-sharding':{id:'WpXmMxIgzdU',title:'Database Sharding Explained for Beginners (with Hands-On Labs)',channel:'KodeKloud',focus:'Sharding and shard key selection',start:510},

 'rm-22hss203-m1-t2-types-and-approaches':rm('TEqYnV6KWfY','Research Methodology 101','Research approaches and methodology'),
 'rm-22hss203-m1-t3-methods-vs-methodology':rm('TEqYnV6KWfY','Research Methodology 101','Methods and methodology overview'),
 'rm-22hss203-m2-t1-research-problem-and-design':rm('VQbkw-SI8c4','Quantitative Research Design','Research design with examples'),
 'rm-22hss203-m2-t3-design-types':rm('VQbkw-SI8c4','Quantitative Research Design','Types of quantitative research design'),
 'rm-22hss203-m3-t1-measurement-scales-noir':{id:'KIBZUk39ncI',title:'Scales of Measurement',channel:'Quantitative Specialists',focus:'Nominal, ordinal, interval and ratio'},
 'rm-22hss203-m4-t5-sampling':rm('fSmedyVv-Us','Sampling Methods 101','Probability and non-probability sampling'),
 'bcst-22hss101-m1-t1-communication-and-storytelling':story,
 'bcst-22hss101-m1-t2-building-blocks-of-a-story':story,
 'bcst-22hss101-m1-t4-ethos-pathos-logos':{id:'3klMM9BkW5o',title:'How to use rhetoric to get what you want',channel:'TED-Ed',focus:'Ethos, pathos and logos'},
 'bcst-22hss101-m5-t5-interview-types-and-preparation':interview,
 'bcst-22hss101-m5-t6-interview-do-s-and-don-ts':{id:'jKOdf6uQtxQ',title:'During the Interview',channel:'University of Toronto Scarborough Career Centre',focus:'Interview behaviour · 6:13'},
 'bp-23csede11-m1-t1-back-end-responsibilities':backend(104,'What is a backend?'),
 'bp-23csede11-m1-t2-request-response-cycle':backend(4028,'The journey of a request'),
 'bp-23csede11-m1-t3-front-end-vs-back-end':backend(344,'How frontend connects to backend'),
 'bp-23csede11-m1-t4-server-database-middleware-api':backend(121,'Core backend components'),
 'bp-23csede11-m1-t6-http-and-status-codes':backend(4548,'HTTP methods and status codes'),
 'bp-23csede11-m2-t2-install-and-verify':backend(420,'Installing Node.js'),
 'bp-23csede11-m2-t4-npm-and-project-manifest':backend(570,'Git and npm initialization'),
 'bp-23csede11-m3-t1-express-setup':backend(1230,'Creating the Express app'),
 'bp-23csede11-m3-t2-routing-and-parameters':backend(3220,'Understanding routes'),
 'bp-23csede11-m3-t3-middleware':mern(5148,'Middleware and rate limiting'),
 'bp-23csede11-m3-t4-rest-crud':backend(6554,'Introduction to CRUD APIs'),
 'bp-23csede11-m4-t1-react-mental-model':mern(6352,'React frontend setup'),
 'bp-23csede11-m5-t5-mongoose-and-schema':backend(2786,'Creating the user model'),
 'bp-23csede11-m5-t7-express-mongodb-integration':backend(1515,'Connecting the database to Express'),
 'dmnd-23csede21-m2-t6-consistency-availability-quorum':{id:'eWMgsk7mpFc',title:'What is CAP Theorem?',channel:'IBM Technology',focus:'CAP trade-offs; quorum details remain in the notes'},
 'dmnd-23csede21-m3-t4-crud-and-query-features':backend(6554,'CRUD API walkthrough with MongoDB'),
};
export function videoSearchUrl(subject:string,topic:string){return 'https://www.youtube.com/results?search_query='+encodeURIComponent(subject+' '+topic+' explained');}
export function videoWatchUrl(v:StudyVideo){return 'https://www.youtube.com/watch?v='+v.id+(v.start?'&t='+v.start+'s':'');}
export function videoEmbedUrl(v:StudyVideo){return 'https://www.youtube-nocookie.com/embed/'+v.id+'?rel=0'+(v.start?'&start='+v.start:'');}
