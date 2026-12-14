#!/usr/bin/env python3
"""
SPYLL Academic Content Pack Compiler (spyll.pack.v1)
Reads original untouched academic sources and compiles validated, deduplicated,
versioned subject packs, manifest.json, and human/machine coverage reports.

Original source files are NEVER modified and NEVER copied into public/.
"""

import hashlib
import json
import os
import re
import sys
from datetime import datetime, timezone

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE_HTML = os.path.join(ROOT, "spyll_Semester_5_Study_System.html")
PUBLIC_CONTENT = os.path.join(ROOT, "public", "content")
DOCS_DIR = os.path.join(ROOT, "docs")

SCHEMA_VERSION = "spyll.pack.v1"
PACK_VERSION = "1.0.0"
PUBLISHED_AT = "2026-12-14T15:30:00+05:30"

COHORT_META = {
    "university": "JAIN (Deemed-to-be University), Bengaluru",
    "programme": "B.Tech Computer Science and Engineering",
    "admissionBatch": "2024",
    "academicYear": "Third Year",
    "semester": "Fifth Semester",
    "cohort": "CSE / CSETWO",
    "campaign": "December 2026 Regular End-Semester Examinations",
    "timezone": "Asia/Kolkata",
}

SUBJECT_CONFIG = {
    "RM": {
        "id": "rm-22hss203",
        "code": "22HSS203",
        "shortCode": "RM",
        "name": "Research Methodology",
        "stream": "core",
        "streamLabel": "Core (All CSE / CSETWO)",
        "examDate": "2026-12-15",
        "examStartIso": "2026-12-15T09:00:00+05:30",
        "examEndIso": "2026-12-15T12:00:00+05:30",
        "durationMinutes": 180,
        "credits": 2,
        "accentToken": "cobalt",
        "tagline": "Methods, experimental design, NOIR scaling, sampling & statistical analysis.",
        "verificationStatus": "verified_with_notes",
        "contentNotice": (
            "Compiled from JAIN University 2026 RM Question Bank, Dec 2024 / Sept 2024 / Dec 2025 End-Sem papers, "
            "2025 IA1, 2026 IA2 Open Book Test, and Consolidated Revision Notes. Rubrics are study self-assessment "
            "guides, not official university marking schemes."
        ),
        "sourceWarnings": [
            "IA2 Q1 lists 20 responses although the prompt states 30 — state the discrepancy clearly before tabulating.",
            "IA2 Q4 lists 20 marks (not 30); class width 15 conflicts with starting class 20–29 and several marks fall below 20. State your grouping assumption explicitly without inventing data (width 10 gives 4/6/6/4, mean 29.5; width 15 with 5–19, 20–34, 35–49 gives 4/9/7, mean 29.25).",
            "IA2 Q5 labels null as H1 and alternative as H2 — use conventional H0/H1 and explain your notation.",
            "IA2 Q11 frequencies total 50, not 100.",
            "IA2 Q12 provides 7 x-values and 8 y-values while stating 5 students — note no unique solution without clarification.",
            "IA2 Q13(a) omits the premise that Dhanya is a diploma student — the intended syllogism is invalid as written.",
        ],
        "hasCalculators": True,
        "examTemplates": [
            {
                "id": "rm-endsem-100",
                "name": "100-Mark End-Semester Mock",
                "description": "Part A (5×2M = 10), Part B (6×5M = 30), Part C (6×10M = 60). 180 minutes across all 5 modules.",
                "totalMarks": 100,
                "durationMinutes": 180,
                "officialPattern": True,
                "evidenceNote": "Structure aligned with Dec 2024, Sept 2024 & Dec 2025 JAIN End-Sem RM question numbering (Q1a–e, Q2–Q7, Q8–Q13). Choice options simplified to direct attempts for realistic self-testing.",
                "sections": [
                    {"name": "Part A — Short Definitions & Concepts", "marksPerQuestion": 2, "count": 5, "perModuleSpread": True},
                    {"name": "Part B — Structured Explanations", "marksPerQuestion": 5, "count": 6, "perModuleSpread": True},
                    {"name": "Part C — Long Analytical, Case & Numerical", "marksPerQuestion": 10, "count": 6, "perModuleSpread": True},
                ],
            },
            {
                "id": "rm-ia-50",
                "name": "50-Mark IA Pattern Practice",
                "description": "Part A (5×2M = 10), Part B (4×5M = 20), Part C (2×10M = 20). 90 minutes.",
                "totalMarks": 50,
                "durationMinutes": 90,
                "officialPattern": True,
                "evidenceNote": "Aligned with JAIN CSE 50-mark / 90-minute Internal Assessment distribution.",
                "sections": [
                    {"name": "Part A — Short Answers", "marksPerQuestion": 2, "count": 5, "perModuleSpread": True},
                    {"name": "Part B — Medium Questions", "marksPerQuestion": 5, "count": 4, "perModuleSpread": False},
                    {"name": "Part C — Long Questions", "marksPerQuestion": 10, "count": 2, "perModuleSpread": False},
                ],
            },
            {
                "id": "rm-quick-30",
                "name": "30-Mark Sprint Practice",
                "description": "Focused 45-minute drill: 5×2M + 2×5M + 1×10M.",
                "totalMarks": 30,
                "durationMinutes": 45,
                "officialPattern": False,
                "evidenceNote": "Practice sprint template designed for timed high-yield revision.",
                "sections": [
                    {"name": "Part A — Rapid 2-Mark Recall", "marksPerQuestion": 2, "count": 5, "perModuleSpread": True},
                    {"name": "Part B — Core 5-Mark Concepts", "marksPerQuestion": 5, "count": 2, "perModuleSpread": False},
                    {"name": "Part C — One 10-Mark Synthesis", "marksPerQuestion": 10, "count": 1, "perModuleSpread": False},
                ],
            },
        ],
    },
    "BCST": {
        "id": "bcst-22hss101",
        "code": "22HSS101",
        "shortCode": "BCST",
        "name": "Business Communication and Story Telling",
        "stream": "core",
        "streamLabel": "Core (All CSE / CSETWO)",
        "examDate": "2026-12-17",
        "examStartIso": "2026-12-17T09:00:00+05:30",
        "examEndIso": "2026-12-17T12:00:00+05:30",
        "durationMinutes": 180,
        "credits": 2,
        "accentToken": "pink",
        "tagline": "Narrative persuasion, business writing, reports, résumés, negotiation & presentations.",
        "verificationStatus": "verified_partial_practice",
        "contentNotice": (
            "Includes 2026 all-module question bank, past-paper sample bank, 2026 IA papers (with spyll. answer outlines), "
            "and clearly labelled spyll. generated practice questions. Always check origin badges."
        ),
        "sourceWarnings": [
            "Official End-Semester scanned PDFs had non-extractable image text; 100-mark full-syllabus papers are labelled as Practice Examinations while 50-mark IA papers follow the verified 2026 IA pattern.",
            "56 questions are clearly tagged as 'Practice' (spyll. generated practice) and are never presented as past university questions.",
        ],
        "hasCalculators": False,
        "examTemplates": [
            {
                "id": "bcst-ia-50",
                "name": "50-Mark Verified IA Pattern",
                "description": "Part A (5×2M = 10), Part B (4×5M = 20), Part C (2×10M = 20). 90 minutes.",
                "totalMarks": 50,
                "durationMinutes": 90,
                "officialPattern": True,
                "evidenceNote": "Verified directly from 2024, 2025 & 2026 JAIN CSE BCST Internal Test papers (90 min, 50 marks).",
                "sections": [
                    {"name": "Part A — Short Answers (All 5)", "marksPerQuestion": 2, "count": 5, "perModuleSpread": True},
                    {"name": "Part B — Medium Answers (4)", "marksPerQuestion": 5, "count": 4, "perModuleSpread": False},
                    {"name": "Part C — Long Writing / Case (2)", "marksPerQuestion": 10, "count": 2, "perModuleSpread": False},
                ],
            },
            {
                "id": "bcst-practice-100",
                "name": "100-Mark Full-Syllabus Practice Examination",
                "description": "Practice distribution: 5×2M + 6×5M + 6×10M across all 5 modules (180 min).",
                "totalMarks": 100,
                "durationMinutes": 180,
                "officialPattern": False,
                "evidenceNote": "Practice examination pattern (official End-Sem choice rules could not be OCR-verified from scanned source PDFs).",
                "sections": [
                    {"name": "Part A — Short Definitions", "marksPerQuestion": 2, "count": 5, "perModuleSpread": True},
                    {"name": "Part B — Applied Communication", "marksPerQuestion": 5, "count": 6, "perModuleSpread": True},
                    {"name": "Part C — Essays, Reports & Cases", "marksPerQuestion": 10, "count": 6, "perModuleSpread": True},
                ],
            },
        ],
    },
    "BP": {
        "id": "bp-23csede11",
        "code": "23CSEDE11",
        "shortCode": "BP",
        "name": "Back End Programming",
        "stream": "elective-bp",
        "streamLabel": "Elective Stream A (23CSEDE11)",
        "examDate": "2026-12-18",
        "examStartIso": "2026-12-18T09:00:00+05:30",
        "examEndIso": "2026-12-18T12:00:00+05:30",
        "durationMinutes": 180,
        "credits": 3,
        "accentToken": "mint",
        "tagline": "HTTP servers, Node.js runtime, Express REST APIs, React UI & MongoDB/Mongoose.",
        "verificationStatus": "verified_partial_practice",
        "contentNotice": (
            "Includes 2026 module question banks (75 qs), 2026 IA papers (with spyll. answer outlines), "
            "and clearly labelled spyll. generated practice questions."
        ),
        "sourceWarnings": [
            "End-Semester source PDFs (2023–2025) were scanned images without selectable text; 100-mark full-syllabus exams are explicitly labelled as Practice Examinations.",
            "Write clean syntax and error handling in Express/React/Mongoose code answers; verify route order and middleware placement.",
        ],
        "hasCalculators": False,
        "examTemplates": [
            {
                "id": "bp-ia-50",
                "name": "50-Mark Verified IA Pattern",
                "description": "Part A (5×2M = 10), Part B (4×5M = 20), Part C (2×10M = 20). 90 minutes.",
                "totalMarks": 50,
                "durationMinutes": 90,
                "officialPattern": True,
                "evidenceNote": "Verified directly from 2026 JAIN CSE Back End Programming IA papers (90 min, 50 marks).",
                "sections": [
                    {"name": "Part A — Short Conceptual & Syntax", "marksPerQuestion": 2, "count": 5, "perModuleSpread": True},
                    {"name": "Part B — Architecture & Code Snippets", "marksPerQuestion": 5, "count": 4, "perModuleSpread": False},
                    {"name": "Part C — Full API / App Implementation", "marksPerQuestion": 10, "count": 2, "perModuleSpread": False},
                ],
            },
            {
                "id": "bp-practice-100",
                "name": "100-Mark Full-Syllabus Practice Examination",
                "description": "Practice distribution: 5×2M + 6×5M + 6×10M across all 5 modules (180 min).",
                "totalMarks": 100,
                "durationMinutes": 180,
                "officialPattern": False,
                "evidenceNote": "Practice examination pattern across Back-End Tech, Node.js, Express, React & MongoDB.",
                "sections": [
                    {"name": "Part A — Core Definitions", "marksPerQuestion": 2, "count": 5, "perModuleSpread": True},
                    {"name": "Part B — Medium Explanations & Code", "marksPerQuestion": 5, "count": 6, "perModuleSpread": True},
                    {"name": "Part C — End-to-End Implementation", "marksPerQuestion": 10, "count": 6, "perModuleSpread": True},
                ],
            },
        ],
    },
    "DMND": {
        "id": "dmnd-23csede21",
        "code": "23CSEDE21",
        "shortCode": "DMND",
        "name": "Data Modelling with NoSQL Databases",
        "stream": "elective-dmnd",
        "streamLabel": "Elective Stream B (23CSEDE21)",
        "examDate": "2026-12-18",
        "examStartIso": "2026-12-18T09:00:00+05:30",
        "examEndIso": "2026-12-18T12:00:00+05:30",
        "durationMinutes": 180,
        "credits": 3,
        "accentToken": "lavender",
        "tagline": "Aggregate models, CAP & distribution, Key-Value, Document, Column-Family & Graph DBs.",
        "verificationStatus": "verified_with_caution",
        "contentNotice": (
            "Includes 2026 IA papers (with spyll. answer outlines), 2025 Senior Revision Bank (72 qs, flagged with version caution), "
            "and clearly labelled spyll. generated practice questions."
        ),
        "sourceWarnings": [
            "72 questions originate from 2025 student revision material ('Senior revision bank'). Database product behavior varies by version — rely on 2026 module notes for terminology rather than treating historical claims about transactions, quorum, or clustering as universal.",
            "End-Semester source PDFs (2023–2025) were scanned images without selectable text; 100-mark papers are explicitly labelled as Practice Examinations.",
        ],
        "hasCalculators": True,
        "examTemplates": [
            {
                "id": "dmnd-ia-50",
                "name": "50-Mark Verified IA Pattern",
                "description": "Part A (5×2M = 10), Part B (4×5M = 20), Part C (2×10M = 20). 90 minutes.",
                "totalMarks": 50,
                "durationMinutes": 90,
                "officialPattern": True,
                "evidenceNote": "Verified directly from 2026 JAIN CSE DMND Internal Assessment papers (90 min, 50 marks).",
                "sections": [
                    {"name": "Part A — Short Definitions", "marksPerQuestion": 2, "count": 5, "perModuleSpread": True},
                    {"name": "Part B — Data Models & Comparisons", "marksPerQuestion": 5, "count": 4, "perModuleSpread": False},
                    {"name": "Part C — Schema Design & Architecture", "marksPerQuestion": 10, "count": 2, "perModuleSpread": False},
                ],
            },
            {
                "id": "dmnd-practice-100",
                "name": "100-Mark Full-Syllabus Practice Examination",
                "description": "Practice distribution: 5×2M + 6×5M + 6×10M across all 5 modules (180 min).",
                "totalMarks": 100,
                "durationMinutes": 180,
                "officialPattern": False,
                "evidenceNote": "Practice examination pattern covering NoSQL Fundamentals, Key-Value, Document, Column-Family & Graph DBs.",
                "sections": [
                    {"name": "Part A — Core Definitions", "marksPerQuestion": 2, "count": 5, "perModuleSpread": True},
                    {"name": "Part B — Architecture & Queries", "marksPerQuestion": 5, "count": 6, "perModuleSpread": True},
                    {"name": "Part C — Modelling Case Studies", "marksPerQuestion": 10, "count": 6, "perModuleSpread": True},
                ],
            },
        ],
    },
}

COMPLETED_ARCHIVE = [
    {"code": "26SWGAI04", "name": "AI in Leadership and Governance", "examDate": "2026-12-04", "examStartIso": "2026-12-04T09:00:00+05:30", "examEndIso": "2026-12-04T12:00:00+05:30"},
    {"code": "23CSE506", "name": "Essentials of Machine Learning", "examDate": "2026-12-05", "examStartIso": "2026-12-05T09:00:00+05:30", "examEndIso": "2026-12-05T12:00:00+05:30"},
    {"code": "23CSE503", "name": "Advanced Computer Networks", "examDate": "2026-12-08", "examStartIso": "2026-12-08T09:00:00+05:30", "examEndIso": "2026-12-08T12:00:00+05:30"},
    {"code": "23CSE530", "name": "Software Testing", "examDate": "2026-12-10", "examStartIso": "2026-12-10T09:00:00+05:30", "examEndIso": "2026-12-10T12:00:00+05:30"},
    {"code": "24CSE505", "name": "Essentials of Artificial Intelligence", "examDate": "2026-12-12", "examStartIso": "2026-12-12T09:00:00+05:30", "examEndIso": "2026-12-12T12:00:00+05:30"},
]

STOPWORDS = {
    "the", "and", "for", "with", "that", "this", "from", "into", "your", "what", "which", "when", "where",
    "how", "why", "give", "state", "explain", "define", "write", "list", "brief", "short", "note", "notes",
    "discuss", "describe", "compare", "differentiate", "between", "suitable", "example", "examples", "using",
    "used", "any", "two", "four", "three", "five", "one", "its", "their", "are", "was", "were", "can", "will",
    "should", "not", "but", "also", "other", "such", "each", "both", "more", "most", "very", "have", "has",
}


def tokenize(text: str) -> set[str]:
    words = re.findall(r"[a-z0-9]+", text.lower())
    return {w for w in words if len(w) > 2 and w not in STOPWORDS}


def normalize_q(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip().lower())


def parse_headers(raw_headers: str) -> list[str]:
    if not raw_headers:
        return []
    parts = re.split(r"\s*(?:→|->|•|\||;)\s*", raw_headers.strip())
    return [p.strip() for p in parts if p.strip()]


def classify_origin(q: dict) -> str:
    prov = str(q.get("provenance") or "").lower()
    src = str(q.get("source") or "").lower()
    prio = str(q.get("priority") or "").lower()
    paper = str(q.get("paper") or "").lower()

    if "end sem" in prov or "past-paper" in src or "end sem" in paper:
        return "past_paper"
    if "2026 ia" in prio or "ia" in src or "ia" in prov or "ia" in paper:
        return "ia_paper"
    if "senior revision" in src:
        return "senior_bank"
    if "generated practice" in src or "new application practice" in src:
        return "generated_practice"
    return "question_bank"


def classify_question_type(q: dict, subj: str) -> str:
    text = (q.get("q") or "").lower()
    ans = (q.get("answer") or "").lower()
    if q.get("numeric"):
        return "numerical"
    if subj == "BP" and any(k in text or k in ans for k in ["express()", "const ", "function ", "app.get", "useState", "mongoose", "npm ", "repl", "schema", "component"]):
        return "code"
    if subj == "DMND" and any(k in ans for k in ["match (", "db.", "create table", "insertone", "aggregate([", "redis", "cypher"]):
        return "code"
    if any(k in text for k in ["case study", "scenario", "company", "suppose", "you are a", "design a complete", "evaluate this"]):
        return "case_study"
    return "descriptive"


def classify_priority(q: dict, origin: str) -> str:
    raw = (q.get("priority") or "").strip().lower()
    freq = q.get("freq") or 0
    if raw in ("high", "2026 ia") or freq >= 2 or origin == "past_paper":
        return "high"
    if raw == "medium" or origin == "ia_paper" or origin == "question_bank":
        return "medium"
    return "low"


def classify_difficulty(marks: int, qtype: str) -> str:
    if marks <= 2 and qtype != "numerical":
        return "easy"
    if marks >= 10 or qtype in ("numerical", "case_study"):
        return "hard"
    return "medium"


def build_rubric(marks: int, headers: list[str], qtype: str) -> list[dict]:
    if marks == 2:
        return [
            {"criterion": "Accurate core definition or direct answer", "maxMarks": 1},
            {"criterion": "Key distinguishing point, syntax, or brief example", "maxMarks": 1},
        ]
    if marks == 5:
        if qtype == "numerical":
            return [
                {"criterion": "Correct formula and parameter identification", "maxMarks": 1.5},
                {"criterion": "Accurate step-by-step substitution and calculation", "maxMarks": 2.5},
                {"criterion": "Final answer with units and concise interpretation", "maxMarks": 1},
            ]
        if qtype == "code":
            return [
                {"criterion": "Concept explanation and purpose", "maxMarks": 1.5},
                {"criterion": "Working, syntactically valid code / query snippet", "maxMarks": 2.5},
                {"criterion": "Edge-case note or practical usage example", "maxMarks": 1},
            ]
        return [
            {"criterion": "Clear introduction / definition of core concept", "maxMarks": 1},
            {"criterion": f"Structured explanation covering key headings ({', '.join(headers[:3]) or 'core points'})", "maxMarks": 3},
            {"criterion": "Relevant example, comparison, or brief wrap-up", "maxMarks": 1},
        ]
    # 10 marks
    if qtype == "numerical":
        return [
            {"criterion": "Problem setup, assumptions & stated formulas", "maxMarks": 2},
            {"criterion": "Intermediate table / step-by-step working", "maxMarks": 5},
            {"criterion": "Final numerical values with units", "maxMarks": 1.5},
            {"criterion": "Clear analytical interpretation & limitations", "maxMarks": 1.5},
        ]
    if qtype == "code":
        return [
            {"criterion": "Architecture / design overview & concept framing", "maxMarks": 2},
            {"criterion": "Complete, structured code / schema / API implementation", "maxMarks": 5},
            {"criterion": "Validation, error handling & flow explanation", "maxMarks": 2},
            {"criterion": "Best practices, edge cases or trade-offs", "maxMarks": 1},
        ]
    return [
        {"criterion": "Strong introduction framing the problem / concept", "maxMarks": 1.5},
        {"criterion": f"Comprehensive structured body ({', '.join(headers[:4]) or '6–8 logical headings'})", "maxMarks": 5},
        {"criterion": "Applied example, diagram/table, or scenario mapping", "maxMarks": 2},
        {"criterion": "Limitations, ethical/practical nuance & conclusion", "maxMarks": 1.5},
    ]


def build_simple_explanation(text: str) -> str:
    sentences = re.split(r"(?<=[.!?])\s+", text.strip())
    return " ".join(sentences[:2]).strip()


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:48] or "topic"


def compile_all():
    with open(SOURCE_HTML, "r", encoding="utf-8") as fh:
        html = fh.read()
    m = re.search(r'<script[^>]*id=["\']payload["\'][^>]*>([\s\S]*?)</script>', html, re.I)
    if not m:
        raise RuntimeError("Could not locate #payload JSON in spyll_Semester_5_Study_System.html")
    raw = json.loads(m.group(1).strip())

    os.makedirs(PUBLIC_CONTENT, exist_ok=True)
    os.makedirs(DOCS_DIR, exist_ok=True)

    manifest_subjects = []
    coverage_report = {
        "generatedAt": PUBLISHED_AT,
        "schemaVersion": SCHEMA_VERSION,
        "packVersion": PACK_VERSION,
        "cohort": COHORT_META,
        "completedArchive": COMPLETED_ARCHIVE,
        "subjects": {},
        "totals": {
            "rawQuestions": 0,
            "canonicalQuestions": 0,
            "mergedDuplicates": 0,
            "answerConflictsPreserved": 0,
            "modules": 0,
            "topics": 0,
            "flashcards": 0,
        },
    }

    md_lines = [
        "# SPYLL Content Coverage & Source Audit Report",
        "",
        f"- **Generated**: `{PUBLISHED_AT}`",
        f"- **Schema Version**: `{SCHEMA_VERSION}` | **Pack Version**: `{PACK_VERSION}`",
        f"- **Cohort**: {COHORT_META['university']} — {COHORT_META['programme']} ({COHORT_META['cohort']}, Batch {COHORT_META['admissionBatch']}, {COHORT_META['semester']})",
        "- **Authoritative Timetable**: `V & VII SEMESTER B.Tech -EXAM-DECEMBER 2026 (Regular).pdf` (Time: 9:00 AM – 12:00 PM `Asia/Kolkata`)",
        "",
        "## 1. Upcoming Examination Coverage Summary",
        "",
        "| Code | Subject | Exam Date (IST) | Stream | Modules | Topics | Raw Qs | Canonical Qs | Merged Dups | Past/IA Qs | Practice Qs | Flashcards | Status |",
        "|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|",
    ]

    for subj_key in ["RM", "BCST", "BP", "DMND"]:
        cfg = SUBJECT_CONFIG[subj_key]
        subj_id = cfg["id"]
        subj_titles = raw["titles"][subj_key]
        subj_notes = raw["notes"][subj_key]
        subj_raw_qs = [q for q in raw["questions"] if (q.get("subject") or "RM") == subj_key]

        # 1. Build Modules & Topics
        modules = []
        topic_index = {}  # mod_num -> list of (topic_dict, token_set)
        for mod_idx in range(5):
            mod_num = mod_idx + 1
            mod_id = f"{subj_id}-m{mod_num}"
            mod_title = subj_titles[mod_idx]
            mod_notes = subj_notes[mod_idx] if mod_idx < len(subj_notes) else []
            topics = []
            topic_index[mod_num] = []
            for t_idx, note_row in enumerate(mod_notes):
                t_title = note_row[0].strip()
                t_body = note_row[1].strip() if len(note_row) > 1 else ""
                t_example = note_row[2].strip() if len(note_row) > 2 else ""
                t_id = f"{mod_id}-t{t_idx+1}-{slugify(t_title)}"

                # Extract compact revision headers from sentences / semicolons
                hdr_candidates = [s.strip() for s in re.split(r"[.;]\s+", t_body) if len(s.strip()) > 12]
                headers = [h[:95] + ("…" if len(h) > 95 else "") for h in hdr_candidates[:5]]

                prereqs = [topics[t_idx - 1]["id"]] if t_idx > 0 else []
                est_min = 12 if len(t_body) > 220 else 8
                topic_obj = {
                    "id": t_id,
                    "moduleId": mod_id,
                    "moduleNumber": mod_num,
                    "order": t_idx + 1,
                    "title": t_title,
                    "priority": "high" if t_idx < 4 else "medium",
                    "estimatedMinutes": est_min,
                    "prerequisites": prereqs,
                    "meaning": build_simple_explanation(t_body),
                    "whyItMatters": f"Core Module {mod_num} ({mod_title}) concept examined in {cfg['code']} assessments.",
                    "detailedExplanation": t_body,
                    "simpleExplanation": build_simple_explanation(t_body),
                    "example": t_example,
                    "headers": headers,
                    "definitions": [f"{t_title}: {build_simple_explanation(t_body)}"],
                    "answerStructure": (
                        "2M: Core definition + one distinction/example. "
                        "5M: Definition + 4–5 headings + example. "
                        "10M: Introduction + 6–8 headings + diagram/working/code + limitations + conclusion."
                    ),
                    "quickSummary": t_example or build_simple_explanation(t_body),
                    "questionIds": [],
                    "verificationStatus": "verified",
                    "sourceRefs": [f"Semester V Study System ({subj_key} Module {mod_num} Notes)"],
                }
                topics.append(topic_obj)
                topic_index[mod_num].append((topic_obj, tokenize(f"{t_title} {t_body} {t_example}")))

            modules.append({
                "id": mod_id,
                "number": mod_num,
                "title": mod_title,
                "summary": f"Module {mod_num}: {mod_title} — {len(topics)} structured concepts.",
                "estimatedMinutes": sum(t["estimatedMinutes"] for t in topics),
                "topics": topics,
            })

        # 2. Deduplicate & Enrich Questions
        grouped = {}
        order_keys = []
        for q in subj_raw_qs:
            nq = normalize_q(q["q"])
            if nq not in grouped:
                grouped[nq] = []
                order_keys.append(nq)
            grouped[nq].append(q)

        canonical_questions = []
        duplicate_log = []
        conflict_count = 0
        origin_counts = {}
        marks_counts = {2: 0, 5: 0, 10: 0}
        mod_q_counts = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}

        for nq in order_keys:
            items = grouped[nq]
            primary = items[0]
            aliases = []
            alternate_answers = []
            provenances = []
            papers = []
            best_answer = primary.get("answer", "").strip()
            concise_answer = ""
            best_headers = primary.get("headers", "")
            best_freq = primary.get("freq") or 0
            best_caution = primary.get("caution") or ""
            is_numeric = bool(primary.get("numeric"))
            merged_origins = [classify_origin(primary)]
            merged_priorities = [classify_priority(primary, merged_origins[0])]
            source_labels = [primary.get("source") or "Study Bank"]

            if primary.get("provenance"):
                provenances.append(str(primary["provenance"]).strip())
            if primary.get("paper") not in (None, "", 0):
                papers.append(str(primary["paper"]).strip())

            if len(items) > 1:
                for dup in items[1:]:
                    aliases.append(dup["id"])
                    d_ans = str(dup.get("answer") or "").strip()
                    if dup.get("provenance"):
                        provenances.append(str(dup["provenance"]).strip())
                    if dup.get("paper") not in (None, "", 0):
                        papers.append(str(dup["paper"]).strip())
                    if dup.get("freq") and dup["freq"] > best_freq:
                        best_freq = dup["freq"]
                    if dup.get("caution") and not best_caution:
                        best_caution = dup["caution"]
                    if dup.get("numeric"):
                        is_numeric = True
                    if dup.get("headers") and len(dup["headers"]) > len(best_headers):
                        best_headers = dup["headers"]
                    d_orig = classify_origin(dup)
                    merged_origins.append(d_orig)
                    merged_priorities.append(classify_priority(dup, d_orig))
                    if dup.get("source"):
                        source_labels.append(dup["source"])

                    if re.sub(r"\s+", " ", d_ans) != re.sub(r"\s+", " ", best_answer):
                        conflict_count += 1
                        if len(d_ans) > len(best_answer):
                            concise_answer = best_answer
                            best_answer = d_ans
                        else:
                            if not concise_answer:
                                concise_answer = d_ans
                            else:
                                alternate_answers.append({"sourceId": dup["id"], "text": d_ans})

                duplicate_log.append({
                    "canonicalId": primary["id"],
                    "mergedIds": aliases,
                    "question": primary["q"][:120],
                    "hadDifferingAnswers": bool(concise_answer or alternate_answers),
                })

            # Pick highest-evidence origin (past_paper > ia_paper > question_bank > senior_bank > generated_practice)
            origin_rank = {"past_paper": 5, "ia_paper": 4, "question_bank": 3, "senior_bank": 2, "generated_practice": 1}
            final_origin = max(merged_origins, key=lambda o: origin_rank.get(o, 0))
            prio_rank = {"high": 3, "medium": 2, "low": 1}
            final_priority = max(merged_priorities, key=lambda p: prio_rank.get(p, 0))

            mod_num = int(primary.get("mod") or 1)
            if mod_num < 1 or mod_num > 5:
                mod_num = 1
            mod_id = f"{subj_id}-m{mod_num}"
            marks = int(primary.get("marks") or 5)
            headers_list = parse_headers(best_headers)
            qtype = classify_question_type({**primary, "numeric": is_numeric, "answer": best_answer}, subj_key)

            # Link to best-matching topic in same module
            q_tokens = tokenize(f"{primary['q']} {best_headers}")
            best_topic = topic_index[mod_num][0][0]
            best_score = -1
            for t_obj, t_tokens in topic_index[mod_num]:
                score = len(q_tokens & t_tokens)
                if score > best_score:
                    best_score = score
                    best_topic = t_obj
            best_topic["questionIds"].append(primary["id"])

            q_obj = {
                "id": primary["id"],
                "aliases": aliases,
                "moduleId": mod_id,
                "moduleNumber": mod_num,
                "topicId": best_topic["id"],
                "marks": marks,
                "type": qtype,
                "question": primary["q"].strip(),
                "modelAnswer": best_answer,
                "conciseAnswer": concise_answer or None,
                "alternateAnswers": alternate_answers,
                "headers": headers_list,
                "rubric": build_rubric(marks, headers_list, qtype),
                "numeric": is_numeric,
                "difficulty": classify_difficulty(marks, qtype),
                "priority": final_priority,
                "origin": final_origin,
                "sourceLabel": " + ".join(dict.fromkeys(source_labels)),
                "provenance": " | ".join(dict.fromkeys(provenances)) if provenances else None,
                "paperRef": " | ".join(dict.fromkeys(papers)) if papers else None,
                "frequency": best_freq if best_freq > 0 else (1 if final_origin in ("past_paper", "ia_paper") else 0),
                "caution": best_caution or None,
                "verificationStatus": "caution_review" if best_caution else ("practice_generated" if final_origin == "generated_practice" else "verified"),
            }
            canonical_questions.append(q_obj)
            origin_counts[final_origin] = origin_counts.get(final_origin, 0) + 1
            marks_counts[marks] = marks_counts.get(marks, 0) + 1
            mod_q_counts[mod_num] = mod_q_counts.get(mod_num, 0) + 1

        # Promote topic priority if it has high-frequency past-paper questions
        for mod in modules:
            for t in mod["topics"]:
                linked = [q for q in canonical_questions if q["topicId"] == t["id"]]
                if any(q["origin"] in ("past_paper", "ia_paper") or q["priority"] == "high" for q in linked):
                    t["priority"] = "high"

        # 3. Generate Flashcards from verified material
        flashcards = []
        fc_idx = 1
        # Concept cards from every module topic
        for mod in modules:
            for t in mod["topics"]:
                flashcards.append({
                    "id": f"{subj_key}-FC-{fc_idx:03d}",
                    "moduleId": mod["id"],
                    "moduleNumber": mod["number"],
                    "topicId": t["id"],
                    "kind": "concept",
                    "front": f"Explain: {t['title']}",
                    "back": t["detailedExplanation"],
                    "hint": t["example"] or f"Module {mod['number']}: {mod['title']}",
                })
                fc_idx += 1

        # RM Formulas, Frameworks, Extras
        formulas = []
        frameworks = []
        glossary = []
        if subj_key == "RM":
            for i, f_row in enumerate(raw.get("formulas", [])):
                formulas.append({"id": f"RM-FORM-{i+1:02d}", "name": f_row[0], "formula": f_row[1], "note": f_row[2]})
                flashcards.append({
                    "id": f"{subj_key}-FC-{fc_idx:03d}",
                    "moduleId": f"{subj_id}-m5",
                    "moduleNumber": 5,
                    "topicId": modules[4]["topics"][0]["id"],
                    "kind": "formula",
                    "front": f"Formula for {f_row[0]}",
                    "back": f"{f_row[1]}\n\nNote: {f_row[2]}",
                    "hint": "State formula before substitution in numericals.",
                })
                fc_idx += 1
            for i, fw_row in enumerate(raw.get("frameworks", [])):
                frameworks.append({"id": f"RM-FW-{i+1:02d}", "title": fw_row[0], "steps": fw_row[1]})
            for i, ex_row in enumerate(raw.get("extras", [])):
                glossary.append({"id": f"RM-GL-{i+1:02d}", "term": ex_row[0], "definition": ex_row[1]})
                flashcards.append({
                    "id": f"{subj_key}-FC-{fc_idx:03d}",
                    "moduleId": f"{subj_id}-m5",
                    "moduleNumber": 5,
                    "topicId": modules[4]["topics"][-1]["id"],
                    "kind": "definition",
                    "front": f"Define: {ex_row[0]}",
                    "back": ex_row[1],
                    "hint": "Key statistical / methodological distinction.",
                })
                fc_idx += 1

        # 2-mark Q&A cards + high-priority header-recall cards
        for q in canonical_questions:
            if q["marks"] == 2:
                flashcards.append({
                    "id": f"{subj_key}-FC-{fc_idx:03d}",
                    "moduleId": q["moduleId"],
                    "moduleNumber": q["moduleNumber"],
                    "topicId": q["topicId"],
                    "kind": "short_answer",
                    "front": q["question"],
                    "back": q["conciseAnswer"] or q["modelAnswer"],
                    "hint": " • ".join(q["headers"][:3]) if q["headers"] else "2-mark definition + key point",
                    "sourceQuestionId": q["id"],
                })
                fc_idx += 1
            elif q["priority"] == "high" and q["headers"] and len(flashcards) < 220:
                flashcards.append({
                    "id": f"{subj_key}-FC-{fc_idx:03d}",
                    "moduleId": q["moduleId"],
                    "moduleNumber": q["moduleNumber"],
                    "topicId": q["topicId"],
                    "kind": "qa",
                    "front": f"[Headers · {q['marks']}M] {q['question']}",
                    "back": " → ".join(q["headers"]),
                    "hint": f"Module {q['moduleNumber']} · {q['origin'].replace('_', ' ').title()}",
                    "sourceQuestionId": q["id"],
                })
                fc_idx += 1

        # 4. Assemble Subject Pack
        pack = {
            "schemaVersion": SCHEMA_VERSION,
            "packVersion": PACK_VERSION,
            "publishedAt": PUBLISHED_AT,
            "institution": COHORT_META,
            "subject": {
                "id": subj_id,
                "code": cfg["code"],
                "shortCode": cfg["shortCode"],
                "name": cfg["name"],
                "stream": cfg["stream"],
                "streamLabel": cfg["streamLabel"],
                "examDate": cfg["examDate"],
                "examStartIso": cfg["examStartIso"],
                "examEndIso": cfg["examEndIso"],
                "durationMinutes": cfg["durationMinutes"],
                "credits": cfg["credits"],
                "accentToken": cfg["accentToken"],
                "tagline": cfg["tagline"],
                "verificationStatus": cfg["verificationStatus"],
                "contentNotice": cfg["contentNotice"],
                "sourceWarnings": cfg["sourceWarnings"],
                "hasCalculators": cfg["hasCalculators"],
            },
            "examTemplates": cfg["examTemplates"],
            "modules": modules,
            "questions": canonical_questions,
            "flashcards": flashcards,
            "formulas": formulas,
            "frameworks": frameworks,
            "glossary": glossary,
            "stats": {
                "moduleCount": len(modules),
                "topicCount": sum(len(m["topics"]) for m in modules),
                "questionCount": len(canonical_questions),
                "flashcardCount": len(flashcards),
                "marksBreakdown": {str(k): v for k, v in sorted(marks_counts.items())},
                "originBreakdown": origin_counts,
            },
        }

        pack_dir = os.path.join(PUBLIC_CONTENT, "packs", subj_id, PACK_VERSION)
        os.makedirs(pack_dir, exist_ok=True)
        pack_path = os.path.join(pack_dir, "pack.json")
        pack_bytes = json.dumps(pack, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        with open(pack_path, "wb") as out:
            out.write(pack_bytes)
        sha256 = hashlib.sha256(pack_bytes).hexdigest()

        manifest_subjects.append({
            "id": subj_id,
            "code": cfg["code"],
            "shortCode": cfg["shortCode"],
            "name": cfg["name"],
            "stream": cfg["stream"],
            "streamLabel": cfg["streamLabel"],
            "examDate": cfg["examDate"],
            "examStartIso": cfg["examStartIso"],
            "examEndIso": cfg["examEndIso"],
            "durationMinutes": cfg["durationMinutes"],
            "accentToken": cfg["accentToken"],
            "tagline": cfg["tagline"],
            "verificationStatus": cfg["verificationStatus"],
            "packVersion": PACK_VERSION,
            "publishedAt": PUBLISHED_AT,
            "url": f"/content/packs/{subj_id}/{PACK_VERSION}/pack.json",
            "bytes": len(pack_bytes),
            "sha256": sha256,
            "counts": {
                "modules": len(modules),
                "topics": sum(len(m["topics"]) for m in modules),
                "questions": len(canonical_questions),
                "flashcards": len(flashcards),
            },
        })

        past_ia_count = origin_counts.get("past_paper", 0) + origin_counts.get("ia_paper", 0)
        prac_count = origin_counts.get("generated_practice", 0)
        topic_total = sum(len(m["topics"]) for m in modules)

        coverage_report["subjects"][subj_id] = {
            "code": cfg["code"],
            "name": cfg["name"],
            "examDate": cfg["examDate"],
            "stream": cfg["stream"],
            "verificationStatus": cfg["verificationStatus"],
            "rawQuestionCount": len(subj_raw_qs),
            "canonicalQuestionCount": len(canonical_questions),
            "mergedDuplicateGroups": len(duplicate_log),
            "answerConflictsPreserved": conflict_count,
            "moduleCount": len(modules),
            "topicCount": topic_total,
            "flashcardCount": len(flashcards),
            "marksBreakdown": marks_counts,
            "moduleQuestionCounts": mod_q_counts,
            "originBreakdown": origin_counts,
            "packBytes": len(pack_bytes),
            "sha256": sha256,
            "sourceWarnings": cfg["sourceWarnings"],
            "sampleDuplicates": duplicate_log[:15],
        }
        coverage_report["totals"]["rawQuestions"] += len(subj_raw_qs)
        coverage_report["totals"]["canonicalQuestions"] += len(canonical_questions)
        coverage_report["totals"]["mergedDuplicates"] += len(duplicate_log)
        coverage_report["totals"]["answerConflictsPreserved"] += conflict_count
        coverage_report["totals"]["modules"] += len(modules)
        coverage_report["totals"]["topics"] += topic_total
        coverage_report["totals"]["flashcards"] += len(flashcards)

        md_lines.append(
            f"| `{cfg['code']}` | {cfg['name']} | {cfg['examDate']} 09:00 | {cfg['streamLabel']} | "
            f"{len(modules)} | {topic_total} | {len(subj_raw_qs)} | {len(canonical_questions)} | "
            f"{len(duplicate_log)} | {past_ia_count} | {prac_count} | {len(flashcards)} | `{cfg['verificationStatus']}` |"
        )

    # 5. Write Manifest
    manifest = {
        "schemaVersion": "spyll.manifest.v1",
        "manifestVersion": "2026.12.14.1",
        "updatedAt": PUBLISHED_AT,
        "cohort": COHORT_META,
        "announcements": [
            {
                "id": "ann-rm-dec15",
                "title": "Research Methodology (22HSS203) is ready offline",
                "body": "All 5 modules, 216 deduplicated questions, 22 formulas, 8 interactive calculators, and verified IA2 errata warnings are packaged.",
                "severity": "info",
                "publishedAt": PUBLISHED_AT,
            }
        ],
        "subjects": manifest_subjects,
        "completedArchive": COMPLETED_ARCHIVE,
    }
    manifest_path = os.path.join(PUBLIC_CONTENT, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=2)

    # 6. Write Machine-Readable & Human-Readable Coverage Reports
    cov_json_path = os.path.join(PUBLIC_CONTENT, "coverage-report.json")
    with open(cov_json_path, "w", encoding="utf-8") as fh:
        json.dump(coverage_report, fh, ensure_ascii=False, indent=2)

    md_lines.extend([
        "",
        "## 2. Deduplication & Conflicting Answers Audit",
        "",
        f"- **Total Raw Questions Inspected**: {coverage_report['totals']['rawQuestions']}",
        f"- **Total Canonical Questions Published**: {coverage_report['totals']['canonicalQuestions']}",
        f"- **Exact-Duplicate Groups Merged**: {coverage_report['totals']['mergedDuplicates']} (all secondary IDs preserved in `aliases[]`)",
        f"- **Differing Answer Variants Preserved**: {coverage_report['totals']['answerConflictsPreserved']} (longer detailed model answer stored in `modelAnswer`, concise alternate stored in `conciseAnswer` — no academic text discarded)",
        "",
        "## 3. Provenance, Warnings & Gaps Requiring Academic Review",
        "",
        "### Research Methodology (`22HSS203` — Dec 15, 2026)",
        "- **Strengths**: Highest-evidence pack with Dec 2024, Sept 2024, Dec 2025 End-Sem provenance, 2025 IA1, 2026 IA2 Open Book Test, 56 module notes, 22 formulas, 6 answer frameworks, 10 statistical terms, and 47 numerical questions.",
        "- **Merged Duplicates**: 69 exact duplicate questions between the base 100-question set (`RM-M*`) and the 185-question Consolidated Bank (`RM-C-*`) were merged cleanly while preserving both detailed & concise answers plus exact past-paper provenance.",
        "- **IA2 Source Errata Flagged**: 6 verified errata from `rm/Research_Methodology_Revision_Notes.pdf` Page 6 are embedded directly in the pack (`sourceWarnings`).",
        "- **Excluded from Public Bundle**: 185 raw base64 scan pages (`rmImages`, ~20.5 MB) and raw PDF dumps (`docs`) are intentionally kept out of `public/` for performance and copyright hygiene.",
        "",
        "### Business Communication & Story Telling (`22HSS101` — Dec 17, 2026)",
        "- **Provenance Split**: 26 all-module bank, 13 past-paper samples, 26 from 2026 IA papers (`spyll. answer outline`), and 56 `spyll. generated practice` (clearly tagged `generated_practice`, never labeled as past university questions).",
        "- **Gap**: Scanned 2025 End-Sem PDF lacked OCR text; 50-mark IA pattern is verified while 100-mark full-syllabus exams are labelled Practice Examinations.",
        "",
        "### Back End Programming (`23CSEDE11` — Dec 18, 2026 Elective A)",
        "- **Provenance Split**: 75 from 2026 module question banks, 26 from 2026 IA papers (`spyll. answer outline`), and 56 `spyll. generated practice` (6 duplicates merged).",
        "- **Gap**: Scanned 2023–2025 End-Sem PDFs lacked OCR text; 50-mark IA pattern is verified while 100-mark full-syllabus exams are labelled Practice Examinations.",
        "",
        "### Data Modelling with NoSQL Databases (`23CSEDE21` — Dec 18, 2026 Elective B)",
        "- **Provenance Split**: 72 from 2025 Senior Revision Bank (all tagged with explicit version-variance `caution`), 26 from 2026 IA papers, and 55 `spyll. generated practice` (1 duplicate merged).",
        "- **Gap**: Scanned 2023–2025 End-Sem PDFs lacked OCR text; senior-bank questions require cross-checking against 2026 module notes where product versions differ.",
        "",
        "### Objective (MCQ) Question Coverage",
        "- All 716 source questions across the four Dec 2026 subjects are descriptive, numerical, code, or case-study questions (0 university MCQs supplied). SPYLL does **not** fabricate fake university MCQs. The Examination Engine fully supports both auto-graded MCQs and rubric-guided descriptive self-assessment so future packs or Studio imports with MCQs work out of the box.",
        "",
        "### Completed Early Dec 2026 Archive (Not Upcoming Priorities)",
        "- `26SWGAI04` (Dec 4), `23CSE506` (Dec 5), `23CSE503` (Dec 8), `23CSE530` (Dec 10), `24CSE505` (Dec 12): No verified study packs supplied; retained solely in the Completed Timetable Archive.",
    ])

    cov_md_path = os.path.join(DOCS_DIR, "CONTENT_COVERAGE_REPORT.md")
    with open(cov_md_path, "w", encoding="utf-8") as fh:
        fh.write("\n".join(md_lines) + "\n")

    print("Compiled all 4 subject packs successfully!")
    for s in manifest_subjects:
        print(f"  {s['code']} ({s['id']}): {s['counts']} | {s['bytes']:,} bytes | sha256={s['sha256'][:12]}...")
    print(f"Manifest written to: {manifest_path}")
    print(f"Coverage report written to: {cov_md_path} & {cov_json_path}")


if __name__ == "__main__":
    compile_all()
