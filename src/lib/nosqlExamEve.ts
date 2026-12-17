export const NOSQL_ID='dmnd-23csede21';
export const NOSQL_BASE='/subject/'+NOSQL_ID;
export const EXAM_START='2026-12-18T09:00:00+05:30';
export const EXAM_EVE_BLOCKS=[
 {time:'15:15–16:00',day:'17 Dec',title:'M1 · Foundations',detail:'Models, aggregates, impedance mismatch, materialised views. Draw one example.',module:1},
 {time:'16:00–17:00',day:'17 Dec',title:'M2 · Distribution & key-value',detail:'Sharding vs replication, CAP, quorum calculation, Riak. Practise a diagram.',module:2},
 {time:'17:00–17:15',day:'17 Dec',title:'Break',detail:'Water, walk, no screens.'},
 {time:'17:15–18:15',day:'17 Dec',title:'M3 · Documents',detail:'MongoDB CRUD, embedding vs referencing, indexes, transactions.',module:3},
 {time:'18:15–19:00',day:'17 Dec',title:'Dinner & reset',detail:'Take a proper break.'},
 {time:'19:00–20:00',day:'17 Dec',title:'M4 · Cassandra',detail:'Architecture, write/read paths, CQL, partition and clustering keys.',module:4},
 {time:'20:00–20:45',day:'17 Dec',title:'M5 · Graph databases',detail:'Property graph, Cypher, traversals, graph vs relational.',module:5},
 {time:'20:45–21:00',day:'17 Dec',title:'Break',detail:'Step away from your desk.'},
 {time:'21:00–21:40',day:'17 Dec',title:'One mock, selective writing',detail:'Attempt short definitions plus two long answers from one paper. Do not try all five full papers tonight.',route:'/mocks?subject='+NOSQL_ID},
 {time:'21:40–22:10',day:'17 Dec',title:'MCQ & error correction',detail:'Attempt 15–25 questions, review wrong answers, recall the correct reason.',route:NOSQL_BASE+'/quiz'},
 {time:'22:10–22:30',day:'17 Dec',title:'Five rapid sheets',detail:'Recall diagrams, syntax and comparisons without looking.',route:'/headers?subject='+NOSQL_ID},
 {time:'22:30–06:30',day:'Overnight',title:'Sleep',detail:'Protect eight hours for recall and concentration.'},
 {time:'06:30–07:00',day:'18 Dec',title:'Morning recall',detail:'Review only weak points, diagrams and commands. No new videos.',route:'/headers?subject='+NOSQL_ID},
 {time:'07:00–09:00',day:'18 Dec',title:'Breakfast, travel & exam arrival',detail:'Adjust to your commute and reporting time. Stop learning new material.'},
] as const;
export const NOSQL_EXAMPLES=[
 {module:1,focus:'Aggregates and model choice',flow:['Application order','Order + items as aggregate','Store together','Read order by ID'],example:'An order containing three line items can be stored as one document. A relational design instead separates Orders and OrderItems and joins them when needed.',exam:'Define impedance mismatch; compare relational and aggregate-oriented models; mention when joins and integrity still favour relational systems.'},
 {module:2,focus:'Sharding, replication and quorum',flow:['Client','Shard A / Shard B','Replica copies','Read / write quorum'],example:'For N=3 replicas, R=2 and W=2 give R+W=4>3, so read/write sets overlap under the stated assumptions. Overlap alone does not guarantee linearizability.',exam:'Draw distinct partitions and copies separately; explain CAP during a network partition; state the assumptions for quorum.'},
 {module:3,focus:'MongoDB document and CRUD',flow:['Database','Collection','Document','Nested fields'],example:'db.students.insertOne({name:"Asha", marks:80});\ndb.students.find({marks:{$gte:75}});\ndb.students.updateOne({name:"Asha"},{$set:{marks:85}});\ndb.students.deleteOne({name:"Asha"});',exam:'Explain BSON, collections, _id, indexes and embedding vs referencing. MongoDB supports transactions; avoid outdated blanket claims.'},
 {module:4,focus:'Cassandra write and read paths',flow:['Coordinator','Commit log + memtable','Flush to SSTable','Compaction'],example:'CREATE TABLE marks (student_id int, exam text, score int, PRIMARY KEY (student_id, exam));\nSELECT * FROM marks WHERE student_id=1;\nstudent_id is the partition key; exam is the clustering column.',exam:'Explain peer-to-peer architecture, tunable consistency, read reconciliation and query-driven modelling. Super columns are historical.'},
 {module:5,focus:'Property graph and Cypher',flow:['Student node','ENROLLED_IN edge','Course node','Pattern query'],example:'MATCH (s:Student)-[:ENROLLED_IN]->(c:Course) RETURN s.name, c.name;',exam:'Draw labelled nodes, typed relationships and properties; compare traversal with relational joins and mention use cases such as fraud or recommendations.'},
] as const;
