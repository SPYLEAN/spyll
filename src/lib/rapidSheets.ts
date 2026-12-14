// Adapted from the supplied Semester V Last Minute Edition, rapid sheets 1–20.
// Supplementary student revision; not an official university answer key.
export interface RapidSheet { idea: string; flow: string[]; points: string[]; cue: string }
const sheet=(idea:string,flow:string,points:string[],cue:string):RapidSheet=>({idea,flow:flow.split(' > '),points,cue});
export const RAPID_SHEETS:Record<string,RapidSheet[]>={
'rm-22hss203':[
sheet('Research finds answers using evidence, not guesses.','Problem > Literature > Hypothesis > Design > Sample > Collect > Execute > Analyse > Test > Interpret > Report',[
'EDDH: exploratory discovers, descriptive describes, diagnostic investigates associations, hypothesis-testing tests proposed relationships.',
'Types: descriptive/analytical; applied/basic; quantitative/qualitative; conceptual/empirical.',
'Methods are tools; methodology explains why the chosen tools and approach fit.',
'Deduction derives specific implications; induction generalises observations; abduction proposes plausible explanations.',
'Good research uses clear objectives, evidence, a planned procedure, ethical safeguards, transparency and limitations.',
'Check confirmation bias, anchoring, groupthink and automation bias; independently verify AI references.'
],'Use the full 11-step process for a long answer. The exact sequence may vary by research design.'),
sheet('Design a fair investigation before collecting evidence.','Problem > H₀/H₁ > Variables > Design > Controls > Test',[
'Good problems are specific, feasible and ethical; identify gaps in literature, theory or practice.',
'IV: presumed input; DV: measured outcome; extraneous variables may influence it; control variables are deliberately held or accounted for.',
'H₀ usually states no difference/effect; H₁ states the alternative. > or < is directional; ≠ is two-sided.',
'Exploratory discovers; descriptive describes; experimental designs investigate effects under appropriate controls.',
'RRL: randomisation reduces systematic allocation bias; replication estimates variability; local control blocks similar units.',
'CRD: random allocation; RBD: one blocking factor; Latin square: two blocking factors; factorial: factors and interactions.',
'One-way ANOVA: F = MS between / MS within. Reject H₀ if F exceeds its critical value under the assumptions; follow-up comparisons may identify differences.'
],'For a design answer: name the design, justify the choice, identify variables, controls and analysis.'),
sheet('Measure the intended concept consistently, using the right scale.','Concept > Dimensions > Indicators > Index > Validate > Pilot',[
'NOIR: nominal labels; ordinal ranks; interval equal gaps with arbitrary zero; ratio has meaningful zero.',
'Validity: measures the intended construct; reliability: consistency; practicality: feasible use.',
'Rating: graphic, itemised, Likert, semantic differential; ranking: paired comparison and rank order.',
'Likert 1–5: reverse-code negatively keyed items with 6 − x before computing a consistently oriented score.',
'Scale construction: arbitrary, Thurstone (judges), Likert (item analysis), Guttman (cumulative), factor-based.',
'CDII: concept, dimensions, indicators, index; review, pilot and analyse items.',
'Cronbach α = k/(k−1) × (1−Σ item variances/total-score variance); CVR = (ne−N/2)/(N/2); Spearman–Brown equal-half correction = 2r/(1+r).'
],'Reliability alone does not establish validity.'),
sheet('Choose data sources and samples that fit the question.','Objective > Source > Sample > Tool > Pilot > Collect > Check',[
'Primary = firsthand; secondary = existing records, reports or journals; triangulate when appropriate.',
'Observation records behaviour; interviews gather detail; questionnaires are self-completed; schedules are typically enumerator-completed.',
'Questionnaire: neutral wording, one issue per item, clear options, logical sequence and pilot.',
'Probability: simple random, systematic, stratified, cluster. Nonprobability: convenience, purposive, quota, snowball.',
'For simple random proportion estimation: n₀ = Z²p(1−p)/e²; finite-population correction n = n₀/[1+(n₀−1)/N]; proportional allocation nh = nNh/N.',
'Systematic interval approximately N/n; invitations ≈ required responses / anticipated response rate, rounded up.',
'Consent, privacy, secure storage and verification of AI transcription are essential; synthetic responses are not actual respondent evidence.'
],'For secondary data, check reliability, relevance and adequacy.'),
sheet('Turn observations into evidence and justified conclusions.','Edit > Code > Classify > Tabulate > Analyse > Interpret',[
'Mean = Σx/n; median = middle sorted value (average middle two for even n); mode = most frequent; grouped mean = Σfx/Σf.',
'Population SD = √[Σ(x−μ)²/N]; sample SD commonly uses n−1. Grouped population SD = √[Σfx²/N−μ²]. Pearson mode skewness = (mean−mode)/SD.',
'Pearson r = Σdxdy/√(Σdx²Σdy²), with deviations from means; regression ŷ=a+bx, b=Σdxdy/Σdx², a=ȳ−bx̄.',
'Partial r₁₂.₃=(r₁₂−r₁₃r₂₃)/√[(1−r₁₃²)(1−r₂₃²)]; multiple R describes association with combined predictors.',
'Compare two means with an appropriate t-test; ANOVA can compare multiple means; chi-square can test categorical association. Check assumptions.',
'Time series: trend, seasonal, cyclical, irregular; index numbers compare relative change; CV = SD/mean × 100% where meaningful.',
'Correlation does not establish causation; check confounders, outliers, assumptions and sampling. Bonferroni uses α/m for m tests.'
],'Numericals: formula → substitution → working → interpretation. Match population/sample conventions to the question.')
],
'bp-23csede11':[
sheet('The backend receives requests, applies rules, handles data and returns responses.','Browser > HTTP request > Server/API > Logic > Database > Response',[
'Front end: browser UI (HTML/CSS/JS); backend: server logic, database, authentication and APIs; full stack spans both.',
'Responsibilities: routing, persistence, business rules, security, testing, debugging and performance.',
'HTTP GET retrieves; POST submits/commonly creates; PUT replaces; PATCH partially modifies; DELETE removes.',
'200 OK, 201 Created, 400 Bad Request, 401 Unauthorized (authentication), 403 Forbidden, 404 Not Found, 500 Internal Server Error.',
'Server handles requests; database stores data; middleware participates in request handling; API defines interactions.',
'Node HTTP server: createServer(callback), listen(port); set status, headers and body.'
],'Draw and explain the request–response cycle.'),
sheet('Node.js runs JavaScript outside the browser with event-driven asynchronous I/O.','JS file > Node/V8 > Async I/O > Event loop > Callback',[
'Verify node -v and npm -v; run node app.js.',
'REPL = Read, Eval, Print, Loop; enter node, evaluate expressions, exit with .exit.',
'npm init -y creates package.json; npm install <package> installs dependencies; npm run <name> runs a script.',
'CommonJS: require/module.exports; ES modules: import/export with the appropriate configuration.',
'process.argv includes executable, script path and then user arguments at index 2.',
'Built-ins: fs (files), path (paths), http (server); handle async errors.',
'Long synchronous CPU work can block the event loop; non-blocking I/O is not a guarantee that all code is non-blocking.'
],'Explain asynchronous I/O separately from CPU-intensive work.'),
sheet('Express maps HTTP requests to routes and middleware.','Client > express.json() > Route > Handler > JSON response',[
'npm init -y; npm install express; const app = express(); app.listen(3000).',
'app.use(express.json()) parses JSON bodies before relevant routes; express.static() serves static files.',
'req.params.id from /students/:id; req.query from ?key=value; req.body from parsed request.',
'app.get/post/put/delete map methods to handlers; res.json(data) sends JSON.',
'Middleware receives req,res,next; next() passes control; send a response only once.',
'express.Router() groups routes; error middleware (err,req,res,next) follows routes.',
'REST example: GET /students; POST /students; PUT /students/:id; DELETE /students/:id.'
],'Include method, path, validation, response status and error handling in API answers.'),
sheet('React builds interfaces from components, props and changing state.','App > Components > JSX > Props/State > Rendered UI',[
'React is a UI library; Vite can scaffold projects; npm install, npm run dev.',
'JSX expressions use { }; className for CSS; return one root or fragment.',
'Component names begin uppercase; props are read-only inputs from parents.',
'const [count,setCount]=useState(0); use the setter, not direct mutation.',
'onClick={handler}; controlled input value={name}, onChange={e=>setName(e.target.value)}.',
'Render lists with map and stable keys; conditional rendering uses ternaries or && where appropriate.'
],'Props flow down, events update state and React renders the resulting UI.'),
sheet('MongoDB stores flexible documents; Mongoose provides models and validation.','Express handler > Mongoose model > MongoDB collection > Document > Response',[
'Database > collection > BSON document; _id identifies documents within a collection.',
'Embed bounded data commonly read together; reference shared or independently growing data.',
'mongosh: use college; db.students.insertOne({...}); find({...}); updateOne(filter,{$set:{...}}); deleteOne(filter).',
'Filters include $gt, $lt, $in, $and; projection selects fields; indexes support query patterns.',
'npm install mongoose; await mongoose.connect(uri); define Schema; mongoose.model().',
'Model.create(), find(), findByIdAndUpdate(), findByIdAndDelete(); validate inputs and handle errors.',
'Schema types include String/Number; required and min validators; updates may require runValidators.'
],'CRUD code: connection, schema/model, operation, error handling and safe credentials.')
],
'dmnd-23csede21':[
sheet('Choose a model based on access patterns and consistency needs.','Application > Access pattern > Data model > Storage > Query',[
'RDBMS offers persistence, relational operations and concurrency; impedance mismatch is the object/relational representation difference.',
'NoSQL models include key-value, document, column-family and graph; many support cluster scaling.',
'Aggregate: related data treated as a unit, often a natural boundary for common reads and distribution.',
'Application database serves one application; integration database supports shared access.',
'Flexible schema still requires design; materialised views store precomputed results.',
'Polyglot persistence uses different stores for suitable workloads.',
'Compare relationships, joins, consistency and transaction needs.'
],'Do not claim NoSQL is universally better than relational databases.'),
sheet('Sharding partitions data; replication copies data.','Client > Router > Shards > Replica copies',[
'Single server is simple but limited; sharding partitions distinct data across nodes.',
'Primary-secondary copies writes from a primary; peer-to-peer architectures have no permanent single primary.',
'Key-value stores map unique keys to values; Riak is an example of a distributed key-value system.',
'CAP: under a network partition, a distributed system cannot simultaneously guarantee linearizable consistency and availability as formally defined.',
'For replica quorums, R+W>N creates overlap under standard assumptions; alone it does not guarantee linearizability.',
'Choose good shard keys; avoid hotspots; handle conflicts and failures.',
'Suitable for sessions, carts and lookups; less suitable for complex cross-key queries.'
],'Explain the difference between partitioning data and copying it, then discuss trade-offs.'),
sheet('Documents hold structured, queryable values.','Database > Collection > Document > Fields / Embedded data',[
'Document formats may include JSON/BSON/XML; MongoDB stores BSON documents in collections.',
'Document fields and nested arrays are queryable, unlike a basic opaque key-value store.',
'MongoDB CRUD: insertOne, find, updateOne with $set, deleteOne; filters, projection, sort, aggregation.',
'Embed bounded data read together; reference shared or growing data; design around queries.',
'Replica sets provide redundancy; sharding partitions; read/write settings affect consistency.',
'MongoDB supports transactions; avoid unnecessary cross-document coordination when appropriate.',
'Common uses: product catalogues, profiles and content.'
],'Provide a document example, CRUD, indexes, embedding/reference and trade-offs.'),
sheet('Cassandra models data around queries and distributed partitions.','Write > Commit log + Memtable > Flush > SSTable',[
'Keyspaces contain tables; partition keys determine logical grouping and placement; clustering columns order data within a partition.',
'Cassandra is peer-to-peer, with replication and tunable consistency.',
'Writes enter commit log and memtable; flush produces immutable SSTables; compaction merges SSTables.',
'Reads contact replicas as needed and reconcile data from relevant memtables/SSTables.',
'CQL resembles SQL, but design tables around access patterns; avoid unbounded partitions and unsupported joins.',
'Primary key = partition key plus optional clustering columns.',
'Useful for event logs, time-series and large write workloads; unsuitable for many ad hoc relational join queries.'
],'Separate partition placement from clustering order.'),
sheet('Graph databases make relationships first-class data.','Student > ENROLLED_IN > Course > TAUGHT_BY > Teacher',[
'Nodes represent entities; relationships are typed directed connections; properties store attributes; labels classify nodes.',
'Neo4j uses Cypher: MATCH (a)-[:KNOWS]->(b) RETURN b.',
'CREATE creates; MATCH finds; WHERE filters; RETURN projects; MERGE matches or creates a pattern.',
'MATCH (s:Student)-[:ENROLLED_IN]->(c:Course) RETURN s.name,c.name.',
'Graph traversal naturally represents multi-hop queries; relational implementations may use joins.',
'Transactions, constraints and indexes support integrity and lookup; scaling depends on architecture.',
'Use recommendations, fraud networks, knowledge graphs and social connections where relationships matter.'
],'Draw labelled nodes, arrows and example properties.')
],
'bcst-22hss101':[
sheet('Tell relevant stories that help audiences understand, feel and trust.','Purpose > Character > Conflict > Resolution > Audience takeaway',[
'Communication: sender, message, channel, receiver, feedback, context/noise; verbal and nonverbal signals.',
'Story: audience, character, challenge, action, outcome and message.',
'Ethos = credibility; pathos = emotion; logos = evidence and reasoning.',
'Personal brand: consistent values, skills, evidence and story.',
'SWOT: internal strengths/weaknesses, external opportunities/threats; translate into goals.',
'OCEAN: openness, conscientiousness, extraversion, agreeableness, neuroticism.',
'Prioritise time, set specific achievable goals and actively engage audiences.'
],'Give distinct examples for ethos, pathos and logos.'),
sheet('Professional writing clarifies purpose, evidence and requested action.','Purpose > Audience > Structure > Draft > Edit > Action',[
'Technical writing: accurate, concise, objective, clear and audience-aware.',
'AIDA: Attention, Interest, Desire, Action.',
'Formal letter: sender/date, inside address, salutation, subject as required, body, closing, signature and enclosures.',
'Email: recipient, meaningful subject, greeting, purpose, body, action, closing and signature.',
'Memo: To, From, Date, Subject, purpose, message/action.',
'Proposal: need, objectives, solution, plan, resources/budget, benefits, conclusion.',
'Speech: engaging opening, organised body, transitions, evidence and memorable conclusion.'
],'Match the exact requested document format.'),
sheet('Reports explain findings, résumés prove fit and negotiation seeks workable agreement.','Facts > Analysis > Findings > Recommendations > Action',[
'Reports: annual (yearly performance), sales (trends), technical (methods/findings).',
'Report structure: title, purpose, method, findings, discussion, conclusions, recommendations; add summary/references as appropriate.',
'MOM: date, attendees, agenda, decisions, actions, owners and deadlines.',
'Résumé: reverse chronological, functional or combination formats.',
'Contact, summary/objective, education, skills, projects/experience and evidence; tailor and proofread.',
'Portfolio/LinkedIn: headline, about, projects, achievements and supporting evidence; cover letter links fit to role.',
'Negotiation: prepare interests, listen, explore options, agree workable terms and follow up.'
],'Use correct format and evidence; never invent achievements.'),
sheet('Speak clearly, listen actively and adapt respectfully.','Listen > Understand > Respond > Check > Build rapport',[
'Elevator pitch: who you are, value, evidence, next step; prepared speech is planned; extempore is spontaneous.',
'GD is collaborative; panel has selected speakers; debate argues opposing positions.',
'GD: contribute evidence, invite others, avoid interruptions and summarise.',
'Rapport: trust and understanding; active listening, open questions, empathy and suitable body language.',
'Interpersonal skills include teamwork, feedback, respectful communication and conflict resolution.',
'Common emotional intelligence framework: self-awareness, self-regulation, motivation, empathy, social skills.',
'Cross-cultural communication: avoid assumptions, adapt language, check understanding and respect inclusion.'
],'For GD answers, include respectful participation, evidence, listening and summary.'),
sheet('Plan audience-focused presentations and demonstrate credible evidence in interviews.','Audience > Objective > Key points > Visuals > Rehearse > Deliver',[
'Influence: credible reasoning, rapport and mutual benefit; keep impression management authentic.',
'Presentation: purpose, audience, opening, main points, evidence, conclusion and questions.',
'Slides: readable type, short bullets, hierarchy, labelled visuals; visuals support rather than replace speech.',
'Delivery: eye contact, pace, vocal variety, gestures, rehearsal, timing and calm answers.',
'Interview preparation: research the role, tailor résumé, practise examples, arrive on time.',
'Interview types: structured, unstructured, panel, technical and behavioural.',
'STAR (supplementary): Situation, Task, Action, Result; ask thoughtful questions and follow up.'
],'STAR helps organise behavioural examples; it is not a guarantee of marks.')
]
};
export function getRapidSheet(subjectId:string,moduleNumber:number):RapidSheet|undefined{return RAPID_SHEETS[subjectId]?.[moduleNumber-1];}
