export const BACKEND_ID='bp-23csede11';
export const BACKEND_BLOCKS=[
  {
    "time": "15:15–16:00",
    "day": "17 Dec",
    "title": "M1 · Back-end technology",
    "detail": "Request-response cycle, HTTP methods/status codes, server vs client, basic HTTP server. Draw the architecture.",
    "module": 1
  },
  {
    "time": "16:00–17:00",
    "day": "17 Dec",
    "title": "M2 · Node.js",
    "detail": "Runtime, event loop, npm, REPL, modules, process.argv and debugging. Write small snippets.",
    "module": 2
  },
  {
    "time": "17:00–17:15",
    "day": "17 Dec",
    "title": "Break",
    "detail": "Water and walk."
  },
  {
    "time": "17:15–18:15",
    "day": "17 Dec",
    "title": "M3 · Express.js",
    "detail": "Routing, req.params/query/body, middleware order, CRUD, router and error handling. Write an API from memory.",
    "module": 3
  },
  {
    "time": "18:15–19:00",
    "day": "17 Dec",
    "title": "Dinner & reset",
    "detail": "Take a proper break."
  },
  {
    "time": "19:00–20:00",
    "day": "17 Dec",
    "title": "M4 · React.js",
    "detail": "JSX, props, useState, controlled forms, list keys and conditional rendering. Write a small component.",
    "module": 4
  },
  {
    "time": "20:00–20:45",
    "day": "17 Dec",
    "title": "M5 · MongoDB & Mongoose",
    "detail": "Database hierarchy, shell CRUD, schema/model, async queries and Express integration.",
    "module": 5
  },
  {
    "time": "20:45–21:00",
    "day": "17 Dec",
    "title": "Break",
    "detail": "Step away from the desk."
  },
  {
    "time": "21:00–21:40",
    "day": "17 Dec",
    "title": "One mock · selective code writing",
    "detail": "Write a short HTTP/Node answer and two longer Express, React or database answers. Check model answers after attempting.",
    "route": "/mocks?subject=bp-23csede11"
  },
  {
    "time": "21:40–22:10",
    "day": "17 Dec",
    "title": "MCQs & mistake loop",
    "detail": "Attempt 15–25 marked questions and correct the reasons behind errors.",
    "route": "/subject/bp-23csede11/quiz"
  },
  {
    "time": "22:10–22:30",
    "day": "17 Dec",
    "title": "Five rapid sheets",
    "detail": "Recall syntax, status codes and component flows without looking.",
    "route": "/headers?subject=bp-23csede11"
  },
  {
    "time": "22:30–06:30",
    "day": "Overnight",
    "title": "Sleep",
    "detail": "Protect eight hours for memory and focus."
  },
  {
    "time": "06:30–07:00",
    "day": "18 Dec",
    "title": "Morning recall",
    "detail": "Write one route, one state update and one MongoDB query. Review only weak points.",
    "route": "/headers?subject=bp-23csede11"
  },
  {
    "time": "07:00–09:00",
    "day": "18 Dec",
    "title": "Breakfast, travel & exam arrival",
    "detail": "Adjust for your commute and reporting time. No new material."
  }
] as const;
export const BACKEND_EXAMPLES=[
  {
    "module": 1,
    "focus": "Request–response cycle",
    "flow": [
      "Browser request",
      "HTTP server / route",
      "Business logic + DB",
      "HTTP response"
    ],
    "example": "const http = require('node:http');\nhttp.createServer((req, res) => {\n  if (req.url === '/' && req.method === 'GET') {\n    res.writeHead(200, {'Content-Type':'text/plain'});\n    return res.end('Hello');\n  }\n  res.writeHead(404);\n  res.end('Not found');\n}).listen(3000);",
    "exam": "Define HTTP, draw the cycle, explain method/status/header/body. Distinguish 401 unauthenticated from 403 forbidden and 404 not found."
  },
  {
    "module": 2,
    "focus": "Node.js event loop and modules",
    "flow": [
      "Call stack",
      "Async I/O",
      "Ready callback",
      "Event loop executes"
    ],
    "example": "// CommonJS\n// math.js\nmodule.exports = (a, b) => a + b;\n// app.js\nconst add = require('./math');\nconst n = Number(process.argv[2] ?? 0);\nconsole.log(add(n, 2));\n// node app.js 3 → 5\n// npm init -y; npm install express",
    "exam": "Explain V8, asynchronous I/O, event loop and npm. Node can still block on CPU-heavy JS; argv values are strings. Distinguish dependencies from devDependencies."
  },
  {
    "module": 3,
    "focus": "Express REST API",
    "flow": [
      "express.json()",
      "Method + route",
      "Validate / process",
      "JSON + status"
    ],
    "example": "const express = require('express');\nconst app = express();\napp.use(express.json());\nconst students = [];\napp.get('/students', (req,res) => res.json(students));\napp.post('/students', (req,res) => {\n  if (typeof req.body?.name !== 'string' || !req.body.name.trim()) return res.status(400).json({error:'Name required'});\n  const student = {id: students.length + 1, name:req.body.name};\n  students.push(student);\n  res.status(201).json(student);\n});\napp.use((req,res)=>res.status(404).json({error:'Not found'}));\napp.listen(3000);",
    "exam": "For a full CRUD answer include GET by ID, PUT/PATCH, DELETE, validation, 404 and error middleware (err, req, res, next). This example shows list and create; extend it for a full answer."
  },
  {
    "module": 4,
    "focus": "React state and controlled input",
    "flow": [
      "JSX component",
      "Read state",
      "User event",
      "State update + render"
    ],
    "example": "import {useState} from 'react';\nexport default function App(){\n  const [name,setName] = useState('');\n  const [count,setCount] = useState(0);\n  return <><input value={name} onChange={e=>setName(e.target.value)} />\n    <p>Hello {name}</p>\n    <button onClick={()=>setCount(c=>c+1)}>{count}</button></>;\n}",
    "exam": "Define JSX, components and props; explain state, controlled inputs, event handlers and stable keys. For a form use onSubmit and preventDefault when appropriate."
  },
  {
    "module": 5,
    "focus": "Mongoose connection and CRUD",
    "flow": [
      "Connect",
      "Schema + model",
      "Await CRUD",
      "Handle result / error"
    ],
    "example": "const mongoose = require('mongoose');\nconst Student = mongoose.model('Student',new mongoose.Schema({name:{type:String,required:true},marks:Number}));\nasync function main(){\n  await mongoose.connect('mongodb://127.0.0.1:27017/college');\n  try {\n    const s = await Student.create({name:'Asha',marks:80});\n    console.log(await Student.find({marks:{$gte:75}}));\n    await Student.updateOne({_id:s._id},{$set:{marks:85}},{runValidators:true});\n    await Student.deleteOne({_id:s._id});\n  } finally { await mongoose.disconnect(); }\n}\nmain().catch(console.error);",
    "exam": "Draw database > collection > BSON document. Contrast embedding/reference; explain schema vs model, await, validation, query operators and Express integration. Do not hardcode production credentials."
  }
] as const;
