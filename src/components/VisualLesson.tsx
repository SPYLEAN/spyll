import {useState} from 'react';
import {Link} from '../lib/router';
import type {SubjectPack,TopicItem,QuestionItem} from '../schema/contentPack';
type Diagram=[string,'flow'|'compare',string[]];
const MODULE_MAPS:Record<string,Diagram>={"rm-22hss203:1":["Research in one picture","flow",["Question|Choose a problem you can investigate","Evidence|Review what is known and collect data","Analysis|Test ideas against the evidence","Conclusion|Explain results and limits"]],"rm-22hss203:2":["A research design is a blueprint","flow",["Problem|Define the question","Variables|Identify what changes and what is measured","Design|Choose comparisons, sampling and controls","Evidence|Collect data consistently"]],"rm-22hss203:3":["From an idea to a measurement","flow",["Concept|Digital literacy","Dimensions|Information evaluation and technical skills","Indicators|Observable tasks or questionnaire items","Index|Combine scores by a stated rule"]],"rm-22hss203:4":["Who and what will you measure?","flow",["Population|Everyone you want to describe","Sample|The selected subset","Collection|Survey, interview or observation","Quality check|Pilot, revise and verify"]],"rm-22hss203:5":["Turn raw data into findings","flow",["Edit|Find missing or invalid values","Code|Assign consistent labels","Classify|Group observations","Tabulate|Summarise in tables","Analyse|Interpret patterns and uncertainty"]],"bcst-22hss101:1":["How a message travels","flow",["Sender|Encode the idea","Channel|Carry the message; noise may distort it","Receiver|Interpret the meaning","Feedback|Confirm or correct understanding"]],"bcst-22hss101:2":["Make writing easy to act on","flow",["Purpose|Decide what the reader needs","Structure|Lead with the main point","Evidence|Add essential facts","Action|State the next step"]],"bcst-22hss101:3":["Professional evidence and decisions","compare",["Report|Findings and recommendations","Résumé|Relevant skills and achievements","Meeting minutes|Decisions, owners and deadlines","Negotiation|Interests and workable agreements"]],"bcst-22hss101:4":["A conversation that builds trust","flow",["Listen|Understand the other person's point","Respond|Offer a clear, respectful contribution","Check|Confirm shared understanding","Agree|Find a useful next step"]],"bcst-22hss101:5":["A presentation with purpose","flow",["Audience|Who needs to understand?","Objective|What should they know or do?","Visuals|Show relevant evidence clearly","Delivery|Explain, pause and invite questions"]],"bp-23csede11:1":["What happens when you open a website?","flow",["Browser|Sends an HTTP request","Server|Validates and processes it","Database|Reads or changes stored data when needed","Response|Returns a status and body to the browser"]],"bp-23csede11:2":["Node.js asynchronous execution","flow",["JavaScript|Starts an asynchronous operation","Runtime / OS|Handles supported I/O outside the current JS callback","Event loop|Schedules a ready callback","JavaScript|Runs the callback when the stack is free"]],"bp-23csede11:3":["An Express request pipeline","flow",["Request|HTTP method and path","Middleware|Parse, authenticate or validate","Route handler|Perform the operation","Response|Send status and JSON"]],"bp-23csede11:4":["React's state-to-screen cycle","flow",["State / props|Data used by a component","Render|Calculate JSX","Screen|Display the current UI","User event|Handler calls a state setter to schedule a new render"]],"bp-23csede11:5":["From application to database","flow",["Express handler|Validate incoming data","Mongoose model|Use the schema and CRUD methods","MongoDB collection|Store BSON documents","Response|Return the result or handle errors"]],"dmnd-23csede21:1":["Choose a model for the access pattern","compare",["Relational|Tables, keys and joins","Key-value|Look up a value using its key","Document|Read and query nested fields","Graph|Traverse relationships"]],"dmnd-23csede21:2":["Partitioning is not replication","compare",["Sharding|Split distinct records across nodes","Replication|Keep copies of the same data","Together|Increase capacity and availability with coordination trade-offs"]],"dmnd-23csede21:3":["Document data is nested","flow",["Database|college","Collection|students","Document|{ _id: 1, name: 'Asha', course: 'CSE' }","Query|Find documents using fields"]],"dmnd-23csede21:4":["Cassandra write path at a replica","flow",["Coordinator|Routes the write to replicas","Commit log|Durable record for recovery","Memtable|In-memory representation","SSTable|Flush to immutable disk files","Compaction|Merge files over time"]],"dmnd-23csede21:5":["Think in relationships","flow",["Asha|A person node","KNOWS|Relationship","Ravi|A person node","KNOWS → Meera|A second hop reveals a friend of a friend"]]};
const TOPIC_MAPS:Record<string,Diagram>={
  "rm-22hss203-m3-t1-measurement-scales-noir": [
    "NOIR: increasing measurement properties",
    "compare",
    [
      "Nominal|Names only: blood group",
      "Ordinal|Order: class rank",
      "Interval|Equal gaps, arbitrary zero: Celsius",
      "Ratio|Equal gaps and true zero: duration"
    ]
  ],
  "rm-22hss203-m3-t2-sound-measurement-vrp": [
    "Reliable is not always valid",
    "compare",
    [
      "Validity|Measures the intended thing",
      "Reliability|Repeated results are consistent",
      "Practicality|Feasible, economical and interpretable"
    ]
  ],
  "rm-22hss203-m2-t2-variables-and-hypotheses": [
    "Study hours and exam marks",
    "flow",
    [
      "Independent|Hours studied (predictor)",
      "Dependent|Exam marks (measured outcome)",
      "Other influences|Sleep and prior knowledge may affect marks"
    ]
  ],
  "rm-22hss203-m4-t5-sampling": [
    "Four probability sampling patterns",
    "compare",
    [
      "Simple random|Randomly choose individuals",
      "Systematic|Random start, then every kth item",
      "Stratified|Sample from every subgroup",
      "Cluster|Randomly select groups, then study units in those groups"
    ]
  ],
  "rm-22hss203-m5-t2-central-tendency-and-dispersion": [
    "Example: 2, 3, 3, 4, 18",
    "compare",
    [
      "Mean|30 ÷ 5 = 6",
      "Median|Middle value = 3",
      "Mode|Most frequent = 3",
      "Range|18 − 2 = 16"
    ]
  ],
  "rm-22hss203-m5-t4-correlation-and-regression": [
    "Relationship versus prediction",
    "compare",
    [
      "Correlation|Pearson r measures linear association",
      "Regression|Predict a response from predictors",
      "Caution|Neither alone proves causation"
    ]
  ],
  "bcst-22hss101-m1-t4-ethos-pathos-logos": [
    "Three ways to persuade ethically",
    "compare",
    [
      "Ethos|Why should I trust you?",
      "Pathos|Why should I care?",
      "Logos|What evidence supports this?"
    ]
  ],
  "bcst-22hss101-m2-t5-aida-persuasive-writing": [
    "AIDA: guide a reader toward action",
    "flow",
    [
      "Attention|Get noticed",
      "Interest|Explain relevance",
      "Desire|Show the benefit",
      "Action|Give a clear next step"
    ]
  ],
  "bcst-22hss101-m3-t2-minutes-of-meeting-mom": [
    "Convert discussion to accountable work",
    "flow",
    [
      "Decision|What was agreed?",
      "Task|What must happen?",
      "Owner|Who is responsible?",
      "Deadline|When is it due?"
    ]
  ],
  "bp-23csede11-m3-t2-routing-and-parameters": [
    "Read the pieces of a request",
    "compare",
    [
      "/students/42|req.params.id = '42'",
      "?course=CSE|req.query.course = 'CSE'",
      "JSON payload|req.body after JSON parsing"
    ]
  ],
  "bp-23csede11-m3-t4-rest-crud": [
    "CRUD through HTTP",
    "compare",
    [
      "POST|Create a resource",
      "GET|Read a resource",
      "PUT / PATCH|Replace or partially update",
      "DELETE|Remove a resource"
    ]
  ],
  "bp-23csede11-m4-t5-controlled-input-and-forms": [
    "Controlled React input",
    "flow",
    [
      "State|Stores the current value",
      "Input|Displays value={state}",
      "onChange|Receives the edited value",
      "Setter|Updates state and schedules a render"
    ]
  ],
  "dmnd-23csede21-m2-t2-sharding": [
    "Sharding distributes distinct data",
    "compare",
    [
      "Shard A|Student IDs 1–100",
      "Shard B|Student IDs 101–200",
      "Shard C|Student IDs 201–300"
    ]
  ],
  "dmnd-23csede21-m2-t3-primary-secondary-replication": [
    "Replication copies the same data",
    "flow",
    [
      "Primary|Accepts the write",
      "Secondary A / B|Copy the update asynchronously",
      "Read concern|A secondary may temporarily lag"
    ]
  ],
  "dmnd-23csede21-m3-t5-embedding-vs-referencing": [
    "Choose based on access patterns",
    "compare",
    [
      "Embed|An order and its bounded line items read together",
      "Reference|Many orders point to an independently managed customer"
    ]
  ],
  "dmnd-23csede21-m4-t4-read-path": [
    "Cassandra read path",
    "flow",
    [
      "Coordinator|Contacts selected replicas",
      "Memtable / SSTables|Locate candidate data",
      "Bloom filter|Rules out SSTables definitely missing a key",
      "Reconcile|Resolve returned versions under the read rules"
    ]
  ],
  "bcst-22hss101-m1-t1-communication-and-storytelling": [
    "Message and feedback",
    "flow",
    [
      "Sender|encode idea",
      "Channel|carry message",
      "Receiver|interpret",
      "Feedback|check meaning; noise may interrupt any stage"
    ]
  ],
  "bcst-22hss101-m1-t2-building-blocks-of-a-story": [
    "Story structure",
    "flow",
    [
      "Context|late deliveries",
      "Conflict|complaints",
      "Action|tracking",
      "Resolution|fewer delays",
      "Message|explain change"
    ]
  ],
  "bcst-22hss101-m1-t3-neuroscience-of-narrative": [
    "Story and cognition",
    "compare",
    [
      "Attention|narrative may sustain focus",
      "Memory|context may aid recall",
      "Empathy|perspective supports understanding",
      "Caution|effects vary; verify claims"
    ]
  ],
  "bcst-22hss101-m1-t5-verbal-and-nonverbal-communication": [
    "Words and signals",
    "compare",
    [
      "Verbal|spoken or written words",
      "Nonverbal|posture and gestures",
      "Paralanguage|pitch and pace",
      "Alignment|compare words and signals"
    ]
  ],
  "bcst-22hss101-m1-t6-personal-brand-and-self-awareness": [
    "Personal brand",
    "flow",
    [
      "Reflect|strengths and growth",
      "Select|relevant values",
      "Demonstrate|real projects",
      "Improve|seek feedback"
    ]
  ],
  "bcst-22hss101-m1-t7-swot-and-goals": [
    "SWOT to SMART",
    "compare",
    [
      "Strength|internal advantage",
      "Weakness|internal limitation",
      "Opportunity|external opening",
      "Threat|external risk",
      "Action|specific measurable achievable relevant time-bound goal"
    ]
  ],
  "bcst-22hss101-m1-t8-big-five-and-time-management": [
    "OCEAN and planning",
    "compare",
    [
      "Openness|adapt",
      "Conscientiousness|organise",
      "Extraversion|social energy",
      "Agreeableness|cooperate",
      "Neuroticism|emotional sensitivity; traits are tendencies"
    ]
  ],
  "bcst-22hss101-m2-t1-technical-writing": [
    "Technical writing",
    "flow",
    [
      "Audience|define needs",
      "Plan|order details",
      "Draft|precise language",
      "Revise|accuracy and clarity"
    ]
  ],
  "bcst-22hss101-m2-t2-letter-format": [
    "Formal letter",
    "flow",
    [
      "Header|sender, date, recipient",
      "Opening|subject and salutation",
      "Body|purpose and details",
      "Close|polite ending and signature"
    ]
  ],
  "bcst-22hss101-m2-t3-email-etiquette": [
    "Professional email",
    "flow",
    [
      "Recipients|To/Cc/Bcc",
      "Subject|purpose",
      "Body|context, request, deadline",
      "Close|sign off and proofread"
    ]
  ],
  "bcst-22hss101-m2-t4-memo-format": [
    "Internal memo",
    "flow",
    [
      "Header|To, From, Date, Subject",
      "Purpose|issue",
      "Details|essential facts",
      "Action|next steps"
    ]
  ],
  "bcst-22hss101-m2-t6-business-proposal": [
    "Proposal",
    "flow",
    [
      "Need|problem/objective",
      "Plan|method and solution",
      "Resources|budget/timeline",
      "Evaluation|outcomes and benefits"
    ]
  ],
  "bcst-22hss101-m2-t7-speech-and-writing-structure": [
    "Structure a speech",
    "flow",
    [
      "Opening|hook and purpose",
      "Body|organised evidence",
      "Conclusion|recap and action",
      "Revision|adapt tone"
    ]
  ],
  "bcst-22hss101-m3-t1-report-writing": [
    "Report",
    "flow",
    [
      "Purpose|title and objective",
      "Method|procedure",
      "Findings|evidence",
      "Analysis|meaning",
      "Conclusion|recommendations"
    ]
  ],
  "bcst-22hss101-m3-t3-r-sum-types": [
    "Résumé formats",
    "compare",
    [
      "Chronological|time-ordered experience",
      "Functional|grouped skills",
      "Combination|both"
    ]
  ],
  "bcst-22hss101-m3-t4-r-sum-components": [
    "Résumé evidence",
    "flow",
    [
      "Header|contact and summary",
      "Education/skills|relevant to role",
      "Projects|actual contribution",
      "Achievements|accurate evidence"
    ]
  ],
  "bcst-22hss101-m3-t5-cover-letter-and-video-r-sum": [
    "Application formats",
    "compare",
    [
      "Cover letter|role, proof, fit, request",
      "Video résumé|introduction, skills, evidence, goal",
      "Both|professional and truthful"
    ]
  ],
  "bcst-22hss101-m3-t6-linkedin-portfolio": [
    "Professional profile",
    "flow",
    [
      "Headline|skills",
      "About|focus",
      "Evidence|projects and experience",
      "Network|engage and update"
    ]
  ],
  "bcst-22hss101-m3-t7-negotiation": [
    "Negotiation",
    "flow",
    [
      "Prepare|objectives and alternatives",
      "Listen|shared interests",
      "Options|workable trade-offs",
      "Agree|record commitments"
    ]
  ],
  "bcst-22hss101-m4-t1-public-speaking-and-elevator-pitch": [
    "Elevator pitch",
    "flow",
    [
      "Introduce|who you are",
      "Value|relevant skill",
      "Proof|project",
      "Ask|next action"
    ]
  ],
  "bcst-22hss101-m4-t2-group-discussion-panel-debate": [
    "Discussion formats",
    "compare",
    [
      "Group|collaborative exchange",
      "Panel|moderated selected speakers",
      "Debate|opposing arguments"
    ]
  ],
  "bcst-22hss101-m4-t3-gd-process": [
    "Group discussion",
    "flow",
    [
      "Understand|topic",
      "Enter|contribute evidence",
      "Include|invite others",
      "Respond|disagree respectfully",
      "Summarise|common points"
    ]
  ],
  "bcst-22hss101-m4-t4-rapport-and-interpersonal-skills": [
    "Rapport",
    "flow",
    [
      "Listen|concern",
      "Empathise|perspective",
      "Respond|respectful feedback",
      "Follow through|commitments"
    ]
  ],
  "bcst-22hss101-m4-t5-emotional-intelligence": [
    "Emotional intelligence",
    "compare",
    [
      "Self-awareness|notice emotion",
      "Self-regulation|manage response",
      "Motivation|effort",
      "Empathy|understand others",
      "Social skills|collaborate"
    ]
  ],
  "bcst-22hss101-m4-t6-cross-cultural-communication": [
    "Cross-cultural communication",
    "flow",
    [
      "Notice|different norms",
      "Ask|avoid assumptions",
      "Adapt|plain respectful language",
      "Confirm|shared understanding"
    ]
  ],
  "bcst-22hss101-m4-t7-diversity-inclusion-and-gender-awareness": [
    "Inclusive communication",
    "compare",
    [
      "Diversity|differences",
      "Inclusion|participation",
      "Equity|fair access",
      "Action|challenge stereotypes"
    ]
  ],
  "bcst-22hss101-m4-t8-pestle-for-discussion": [
    "PESTLE",
    "compare",
    [
      "Political|policy",
      "Economic|costs/jobs",
      "Social|people",
      "Technological|tools",
      "Legal|rules",
      "Environmental|resources"
    ]
  ],
  "bcst-22hss101-m5-t1-influence-and-impression-management": [
    "Influence and impression",
    "compare",
    [
      "Influence|evidence and choice",
      "Impression|behaviour shapes perceptions",
      "Integrity|avoid coercion"
    ]
  ],
  "bcst-22hss101-m5-t2-presentation-planning": [
    "Presentation plan",
    "flow",
    [
      "Audience|goal",
      "Message|structure",
      "Visuals|evidence",
      "Rehearse|delivery",
      "Deliver|invite questions"
    ]
  ],
  "bcst-22hss101-m5-t3-slide-and-visual-aid-design": [
    "Slide design",
    "compare",
    [
      "Content|one idea",
      "Type|readable",
      "Charts|honest scales",
      "Visuals|support speaker"
    ]
  ],
  "bcst-22hss101-m5-t4-delivery-and-audience-engagement": [
    "Audience engagement",
    "flow",
    [
      "Hook|relevance",
      "Deliver|clear pace and voice",
      "Interact|questions and pauses",
      "Close|summary and feedback"
    ]
  ],
  "bcst-22hss101-m5-t5-interview-types-and-preparation": [
    "STAR interview answer",
    "flow",
    [
      "Situation|context",
      "Task|responsibility",
      "Action|what you did",
      "Result|genuine outcome"
    ]
  ],
  "bcst-22hss101-m5-t6-interview-do-s-and-don-ts": [
    "Interview conduct",
    "compare",
    [
      "Do|prepare and listen",
      "Do|truthful examples",
      "Avoid|interruption and exaggeration",
      "After|polite follow-up"
    ]
  ],
  "bcst-22hss101-m5-t7-employment-and-internships": [
    "Internship application",
    "flow",
    [
      "Match|role requirements",
      "Tailor|résumé/letter",
      "Prove|relevant portfolio",
      "Follow up|professionalism"
    ]
  ],
  "bp-23csede11-m1-t1-back-end-responsibilities": [
    "Server responsibilities",
    "flow",
    [
      "Receive|request",
      "Authorise|permission",
      "Process|rules and data",
      "Return|status and response"
    ]
  ],
  "bp-23csede11-m1-t2-request-response-cycle": [
    "HTTP cycle",
    "flow",
    [
      "Browser|request",
      "Middleware|validate",
      "Handler/database|process",
      "Response|status and data",
      "Browser|update UI"
    ]
  ],
  "bp-23csede11-m1-t3-front-end-vs-back-end": [
    "Front vs back end",
    "compare",
    [
      "Front end|browser UI",
      "Back end|server rules/data",
      "Boundary|server enforces access"
    ]
  ],
  "bp-23csede11-m1-t4-server-database-middleware-api": [
    "Backend components",
    "flow",
    [
      "API|contract",
      "Middleware|pre-processing",
      "Server|business logic",
      "Database|persistence"
    ]
  ],
  "bp-23csede11-m1-t5-tools-and-responsibilities": [
    "Engineering toolkit",
    "compare",
    [
      "Runtime/framework|Node/Express",
      "Database|SQL/NoSQL",
      "Git/tests|safe changes",
      "Operations|security and monitoring"
    ]
  ],
  "bp-23csede11-m1-t6-http-and-status-codes": [
    "HTTP statuses",
    "compare",
    [
      "2xx|success (200/201)",
      "4xx|request issue (400/401/403/404)",
      "5xx|server failure (500)"
    ]
  ],
  "bp-23csede11-m1-t7-basic-http-server": [
    "Node HTTP server",
    "flow",
    [
      "Import|node:http",
      "Create|createServer callback",
      "Respond|header/status/end",
      "Listen|port and test"
    ]
  ],
  "bp-23csede11-m1-t8-compare-backend-frameworks": [
    "Framework choice",
    "compare",
    [
      "Express|lightweight JS",
      "Django|Python ORM/conventions",
      "Spring Boot|Java enterprise"
    ]
  ],
  "bp-23csede11-m2-t1-node-js-runtime": [
    "Node runtime",
    "flow",
    [
      "V8|JavaScript",
      "Runtime/OS|supported I/O",
      "Event loop|ready callbacks",
      "JS thread|executes when free"
    ]
  ],
  "bp-23csede11-m2-t2-install-and-verify": [
    "Verify setup",
    "flow",
    [
      "Install|Node LTS/npm",
      "Check|node -v and npm -v",
      "Create|JS file",
      "Run|node file.js"
    ]
  ],
  "bp-23csede11-m2-t3-repl": [
    "REPL",
    "flow",
    [
      "Read|input",
      "Eval|execute",
      "Print|result",
      "Loop|wait"
    ]
  ],
  "bp-23csede11-m2-t4-npm-and-project-manifest": [
    "npm commands",
    "compare",
    [
      "npm init -y|manifest",
      "npm install|runtime dependency",
      "npm install -D|dev dependency",
      "npm run|configured script"
    ]
  ],
  "bp-23csede11-m2-t5-command-line-arguments": [
    "process.argv",
    "compare",
    [
      "Index 0|executable",
      "Index 1|script path",
      "Index 2 onward|user strings"
    ]
  ],
  "bp-23csede11-m2-t6-modules-and-debugging": [
    "CommonJS debugging",
    "flow",
    [
      "Export|module.exports",
      "Import|require()",
      "Run|observe",
      "Debug|stack traces and breakpoints"
    ]
  ],
  "bp-23csede11-m2-t7-event-driven-execution": [
    "Event-driven execution",
    "flow",
    [
      "Start|asynchronous I/O",
      "Wait|runtime/OS",
      "Ready|callback scheduled",
      "Execute|stack free"
    ]
  ],
  "bp-23csede11-m3-t1-express-setup": [
    "Express setup",
    "flow",
    [
      "Initialise|npm init -y",
      "Install|express",
      "Create|app/route",
      "Listen|port"
    ]
  ],
  "bp-23csede11-m3-t3-middleware": [
    "Middleware chain",
    "flow",
    [
      "Request|enters app",
      "Parse|express.json",
      "Check|validate/authenticate",
      "next()|continue or end",
      "Route|handle"
    ]
  ],
  "bp-23csede11-m3-t5-router-and-application-configuration": [
    "Express Router",
    "flow",
    [
      "Create|express.Router()",
      "Define|related routes",
      "Export|router",
      "Mount|app.use('/students', router)"
    ]
  ],
  "bp-23csede11-m3-t6-error-handling-and-route-order": [
    "Route order",
    "flow",
    [
      "Middleware|parse and validate",
      "Routes|valid paths",
      "404|unmatched paths",
      "Error handler|err,req,res,next"
    ]
  ],
  "bp-23csede11-m3-t7-student-api-answer-framework": [
    "Student REST API",
    "flow",
    [
      "Setup|Express/JSON",
      "Read|GET",
      "Create|POST validation",
      "Update/delete|PUT/PATCH/DELETE",
      "Handle|404 and errors"
    ]
  ],
  "bp-23csede11-m4-t1-react-mental-model": [
    "React UI cycle",
    "flow",
    [
      "Props/state|inputs",
      "Render|JSX",
      "UI|output",
      "Event|update state"
    ]
  ],
  "bp-23csede11-m4-t2-vite-and-jsx": [
    "Vite React",
    "flow",
    [
      "Scaffold|npm create vite@latest",
      "Install|npm install",
      "JSX|className and expressions",
      "Develop|npm run dev"
    ]
  ],
  "bp-23csede11-m4-t3-components-and-props": [
    "Component and props",
    "flow",
    [
      "Parent|passes props",
      "Component|uppercase function",
      "Render|read-only props produce JSX",
      "Reuse|different inputs"
    ]
  ],
  "bp-23csede11-m4-t4-state-and-events": [
    "State and events",
    "flow",
    [
      "State|current value",
      "Event|user input",
      "Setter|schedule update",
      "Render|updated value"
    ]
  ],
  "bp-23csede11-m4-t6-list-and-conditional-rendering": [
    "Lists and conditions",
    "compare",
    [
      "List|map array",
      "Key|stable unique identity",
      "Condition|ternary or logical AND",
      "Result|matching UI"
    ]
  ],
  "bp-23csede11-m4-t7-styling-rendering-and-debugging": [
    "Rendering and debugging",
    "flow",
    [
      "Style|className/style",
      "Transform|Vite JSX",
      "Mount|createRoot",
      "Debug|console and state"
    ]
  ],
  "bp-23csede11-m4-t8-10-mark-app-blueprint": [
    "App answer blueprint",
    "flow",
    [
      "Setup|imports and component",
      "Data|props/state",
      "Event|handler",
      "Output|JSX and condition",
      "Run|export and expected output"
    ]
  ],
  "bp-23csede11-m5-t1-nosql-and-mongodb-hierarchy": [
    "Mongo hierarchy",
    "flow",
    [
      "Database|college",
      "Collection|students",
      "Document|BSON record",
      "_id|unique identity"
    ]
  ],
  "bp-23csede11-m5-t2-data-modeling": [
    "Embed or reference",
    "compare",
    [
      "Embed|bounded related data",
      "Reference|shared/independent data",
      "Choose|access patterns"
    ]
  ],
  "bp-23csede11-m5-t3-connection-and-shell": [
    "Mongo shell",
    "flow",
    [
      "Connect|mongosh",
      "Select|use college",
      "Inspect|show dbs/collections",
      "Persist|insert data"
    ]
  ],
  "bp-23csede11-m5-t4-crud-and-operators": [
    "CRUD operators",
    "compare",
    [
      "Create|insertOne/Many",
      "Read|find/findOne",
      "Update|$set/$inc",
      "Delete|deleteOne/Many",
      "Filter|$gt/$in/$and"
    ]
  ],
  "bp-23csede11-m5-t5-mongoose-and-schema": [
    "Mongoose",
    "flow",
    [
      "Connect|mongoose.connect",
      "Schema|types and validation",
      "Model|compile schema",
      "CRUD|model methods"
    ]
  ],
  "bp-23csede11-m5-t6-mongoose-crud-workflow": [
    "Mongoose lifecycle",
    "flow",
    [
      "Connect|await database",
      "Define|schema/model",
      "Operate|create/read/update/delete",
      "Handle|errors and close if appropriate"
    ]
  ],
  "bp-23csede11-m5-t7-express-mongodb-integration": [
    "Express with MongoDB",
    "flow",
    [
      "Request|JSON route",
      "Validate|fields and ID",
      "Model|await operation",
      "Respond|JSON/status",
      "Errors|invalid/missing/server"
    ]
  ],
  "dmnd-23csede21-m1-t1-relational-databases-and-their-value": [
    "Relational strengths",
    "compare",
    [
      "Tables|structured rows",
      "SQL|queries/joins",
      "Constraints|integrity",
      "Transactions|coordinated changes"
    ]
  ],
  "dmnd-23csede21-m1-t2-impedance-mismatch": [
    "Impedance mismatch",
    "flow",
    [
      "Object|nested data",
      "Mapping|tables and keys",
      "Query|join rows",
      "Reconstruct|objects; ORM has trade-offs"
    ]
  ],
  "dmnd-23csede21-m1-t3-nosql-emergence-and-trade-offs": [
    "NoSQL models",
    "compare",
    [
      "Key-value|key lookup",
      "Document|nested fields",
      "Column-family|partition rows",
      "Graph|relationships"
    ]
  ],
  "dmnd-23csede21-m1-t4-application-vs-integration-databases": [
    "Database ownership",
    "compare",
    [
      "Application|one app",
      "Integration|shared across apps",
      "Trade-off|coupling; APIs mediate"
    ]
  ],
  "dmnd-23csede21-m1-t5-aggregate-data-model": [
    "Aggregate",
    "flow",
    [
      "Root|order ID",
      "Related|bounded items",
      "Access|retrieve together",
      "Boundary|often atomic update"
    ]
  ],
  "dmnd-23csede21-m1-t6-schemaless-materialized-views": [
    "Flexible schema and views",
    "compare",
    [
      "Flexible|documents vary",
      "Validation|contract still needed",
      "View|precomputed representation",
      "Trade-off|faster reads, maintenance"
    ]
  ],
  "dmnd-23csede21-m1-t7-polyglot-persistence-and-data-access": [
    "Polyglot persistence",
    "compare",
    [
      "Workload|access pattern",
      "Choose|suitable store",
      "Evaluate|consistency, latency, operations"
    ]
  ],
  "dmnd-23csede21-m2-t1-distribution-models": [
    "Distribution models",
    "compare",
    [
      "Single|one server",
      "Sharding|distinct data",
      "Replication|copies",
      "Combined|scale and availability"
    ]
  ],
  "dmnd-23csede21-m2-t4-peer-to-peer-replication": [
    "Peer replication",
    "flow",
    [
      "Client|coordinator",
      "Peers|copy writes",
      "Concurrent|potential conflicts",
      "Resolve|database rules"
    ]
  ],
  "dmnd-23csede21-m2-t5-key-value-store-and-riak": [
    "Key-value operations",
    "compare",
    [
      "Bucket|group keys",
      "Get|retrieve",
      "Put|store/replace",
      "Delete|remove"
    ]
  ],
  "dmnd-23csede21-m2-t6-consistency-availability-quorum": [
    "Quorum example",
    "compare",
    [
      "N = 3|replicas",
      "W = 2|write acknowledgements",
      "R = 2|read responses",
      "Overlap|R+W>N under assumptions, not universal linearizability"
    ]
  ],
  "dmnd-23csede21-m2-t7-scaling-and-use-cases": [
    "Key-value fit",
    "compare",
    [
      "Good|sessions/cache",
      "Scale|partition and replicate",
      "Watch|hot keys",
      "Poor|rich joins/multi-key constraints"
    ]
  ],
  "dmnd-23csede21-m3-t1-document-model": [
    "Document model",
    "flow",
    [
      "Database|container",
      "Collection|group",
      "Document|nested BSON",
      "_id|unique identity"
    ]
  ],
  "dmnd-23csede21-m3-t2-document-vs-key-value-rdbms": [
    "Storage models",
    "compare",
    [
      "Key-value|key lookup",
      "Document|field queries",
      "Relational|tables and joins"
    ]
  ],
  "dmnd-23csede21-m3-t3-mongodb-features": [
    "MongoDB features",
    "compare",
    [
      "Indexes|faster matching",
      "Aggregation|transform/summarise",
      "Replication|copies",
      "Sharding|distribution",
      "GridFS|large files"
    ]
  ],
  "dmnd-23csede21-m3-t4-crud-and-query-features": [
    "MongoDB operations",
    "flow",
    [
      "Select|database/collection",
      "Insert|BSON",
      "Find|filter, project, sort, limit",
      "Update/delete|match records"
    ]
  ],
  "dmnd-23csede21-m3-t6-consistency-transactions-availability": [
    "MongoDB guarantees",
    "compare",
    [
      "Atomicity|single-document writes",
      "Transactions|multi-document with cost",
      "Replica set|elections and concerns",
      "Sharding|capacity"
    ]
  ],
  "dmnd-23csede21-m3-t7-use-cases-and-limitations": [
    "Document DB fit",
    "compare",
    [
      "Good|catalogs, CMS, profiles",
      "Flexible|varying structure",
      "Consider relational|complex joins or strict integrity"
    ]
  ],
  "dmnd-23csede21-m4-t1-column-family-model": [
    "Wide-column hierarchy",
    "flow",
    [
      "Keyspace|tables",
      "Partition key|locates data",
      "Clustering|row order",
      "Columns|values"
    ]
  ],
  "dmnd-23csede21-m4-t2-cassandra-architecture": [
    "Cassandra architecture",
    "flow",
    [
      "Cluster|distributed",
      "Data centres|node groups",
      "Coordinator|handles request",
      "Replicas|partition copies"
    ]
  ],
  "dmnd-23csede21-m4-t3-write-path": [
    "Write path",
    "flow",
    [
      "Coordinator|route write",
      "Commit log|recovery",
      "Memtable|memory",
      "SSTable|immutable files",
      "Compaction|merge"
    ]
  ],
  "dmnd-23csede21-m4-t5-consistency-availability-and-transactions": [
    "Consistency levels",
    "compare",
    [
      "ONE|one response",
      "QUORUM|majority",
      "ALL|all replicas",
      "Trade-off|latency and availability; overlap under assumptions"
    ]
  ],
  "dmnd-23csede21-m4-t6-cql-and-query-driven-modelling": [
    "CQL query design",
    "flow",
    [
      "Query|access pattern",
      "Partition|key",
      "Cluster|row order",
      "Denormalise|avoid joins/scans"
    ]
  ],
  "dmnd-23csede21-m4-t7-scaling-and-suitable-use": [
    "Wide-column fit",
    "compare",
    [
      "Good|logs/IoT/time series",
      "Scale|add nodes",
      "Strength|write throughput",
      "Watch|hot/large partitions"
    ]
  ],
  "dmnd-23csede21-m4-t8-super-column-and-cql": [
    "Historical and current",
    "compare",
    [
      "Super column|historical subcolumn grouping",
      "CQL|tables and primary keys",
      "Partition|distribution",
      "Clustering|ordering"
    ]
  ],
  "dmnd-23csede21-m5-t1-graph-database-model": [
    "Property graph",
    "flow",
    [
      "Node|Asha",
      "Edge|KNOWS",
      "Node|Ravi",
      "Properties|attributes"
    ]
  ],
  "dmnd-23csede21-m5-t2-graph-vs-relational": [
    "Graph vs relational",
    "compare",
    [
      "Relational|rows and foreign keys",
      "Graph|typed relationships",
      "Traversal|edges vs joins"
    ]
  ],
  "dmnd-23csede21-m5-t3-neo4j-and-cypher": [
    "Cypher",
    "flow",
    [
      "MATCH|pattern",
      "WHERE|filter",
      "RETURN|project",
      "CREATE/MERGE|create or match/create"
    ]
  ],
  "dmnd-23csede21-m5-t4-relationship-queries-and-indexing": [
    "Graph indexing",
    "flow",
    [
      "Start|label/property index",
      "Traverse|edges",
      "Filter|attributes",
      "Return|matching paths"
    ]
  ],
  "dmnd-23csede21-m5-t5-consistency-and-transactions": [
    "Neo4j transactions",
    "compare",
    [
      "ACID|guarantees",
      "Create|endpoints must exist",
      "Delete|relationships first or intentional DETACH DELETE"
    ]
  ],
  "dmnd-23csede21-m5-t6-scaling-and-availability": [
    "Graph scaling",
    "compare",
    [
      "Vertical|more memory",
      "Replicas|reads",
      "Partition|locality",
      "Trade-off|cross-machine edges add latency"
    ]
  ],
  "dmnd-23csede21-m5-t7-use-cases-and-limitations": [
    "Graph use cases",
    "compare",
    [
      "Networks|connections",
      "Recommendations|preferences",
      "Fraud|relationship patterns",
      "Poor|independent records or bulk aggregation"
    ]
  ]
};
export function VisualLesson({pack,topic}:{pack:SubjectPack;topic:TopicItem}){
 const specific=TOPIC_MAPS[topic.id];const map=specific??MODULE_MAPS[pack.subject.id+':'+topic.moduleNumber];if(!map)return null;
 return <figure className="lesson-visual card stack-sm" aria-label={map[0]}><figcaption><span className="badge badge-lavender">{specific?'Visual explanation':'Module overview'}</span><h2>{map[0]}</h2></figcaption><div className={'lesson-diagram '+map[1]}>{map[2].map((entry,i)=>{const [title,...body]=entry.split('|');return <div key={i} className="lesson-diagram-item"><div className="lesson-node"><span className="lesson-node-number">{i+1}</span><strong>{title}</strong><span>{body.join('|')}</span></div>{map[1]==='flow'&&i<map[2].length-1&&<span aria-hidden="true" className="lesson-connector">↓</span>}</div>})}</div><small>{specific?'Supplementary concept illustration based on the topic.':'Module-level map to orient you before studying the selected topic.'}</small></figure>
}
function CheckQuestion({q}:{q:QuestionItem}){
 const [answer,setAnswer]=useState<number|null>(null);const correct=answer===q.correctOptionIndex;
 return <div className="card card-compact stack-sm lesson-check-question"><strong>{q.question}</strong><div className="stack-sm">{q.options?.map((o,i)=><button key={i} type="button" disabled={answer!==null} aria-pressed={answer===i} className={'lesson-option '+(answer!==null&&i===q.correctOptionIndex?'correct':answer===i?'incorrect':'')} onClick={()=>setAnswer(i)}><span className="lesson-option-letter">{String.fromCharCode(65+i)}</span><span>{o}</span></button>)}</div>{answer!==null&&<div className={'notice-box '+(correct?'info':'warning')} role="status"><div><strong>{correct?'Correct!':'Not quite. Here is why:'}</strong><p style={{margin:'4px 0 0'}}>{q.modelAnswer}</p></div></div>}</div>
}
export function LessonCheck({pack,topic}:{pack:SubjectPack;topic:TopicItem}){
 const all=pack.questions.filter(q=>q.type==='mcq'&&q.options?.length===4&&Number.isInteger(q.correctOptionIndex)&&q.correctOptionIndex!>=0&&q.correctOptionIndex!<4);
 const exact=all.filter(q=>q.topicId===topic.id),qs=exact.length?exact.slice(0,3):all.filter(q=>q.moduleNumber===topic.moduleNumber).slice(0,2);
 return <section className="stack-sm lesson-check"><div><span className="badge badge-mint">CHECK YOUR UNDERSTANDING</span><h2>Can you explain it back?</h2><p>{exact.length?'Try these topic questions.':'No dedicated topic check in this downloaded version. Try these related module questions.'} Choose an answer to see the explanation.</p></div>{qs.map(q=><CheckQuestion key={q.id} q={q}/>)}{!qs.length&&<p>No objective questions in this pack version yet.</p>}<small>Quick checks are informal self-practice. Use the graded practice session to track accuracy and mistakes.</small><Link className="btn btn-primary" to={`/subject/${pack.subject.id}/quiz?mod=${topic.moduleNumber}${exact.length?'&topic='+encodeURIComponent(topic.id):''}`}>{exact.length?'Practice this topic':'Practice this module'} →</Link></section>
}
