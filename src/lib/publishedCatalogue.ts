// Build-time public catalogue used only for initial display, never pack trust or installation.
// The current network/cache manifest always takes precedence. Unit test prevents drift.
import type {ContentManifest} from '../schema/contentPack';
export const publishedCatalogue:Pick<ContentManifest,'subjects'|'announcements'>={
  "subjects": [
    {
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
      "accentToken": "cobalt",
      "tagline": "Methods, experimental design, NOIR scaling, sampling & statistical analysis.",
      "verificationStatus": "verified_with_notes",
      "packVersion": "1.2.0",
      "publishedAt": "2026-12-14T20:00:00+05:30",
      "url": "/content/packs/rm-22hss203/1.2.0/pack.json",
      "bytes": 978979,
      "sha256": "01a66812e2f82a6a2f91e05eb08f2b66bd9ae166700b751dd4402bcce5bbdf03",
      "counts": {
        "modules": 5,
        "topics": 56,
        "questions": 277,
        "flashcards": 202,
        "mcqs": 61
      }
    },
    {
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
      "accentToken": "pink",
      "tagline": "Narrative persuasion, business writing, reports, résumés, negotiation & presentations.",
      "verificationStatus": "verified_partial_practice",
      "packVersion": "1.2.0",
      "publishedAt": "2026-12-14T20:00:00+05:30",
      "url": "/content/packs/bcst-22hss101/1.2.0/pack.json",
      "bytes": 403273,
      "sha256": "27262e83e130fb5bbb4c32a6613fef5dc94acde23984e77f5d18ce025e618d76",
      "counts": {
        "modules": 5,
        "topics": 37,
        "questions": 161,
        "flashcards": 100,
        "mcqs": 42
      }
    },
    {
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
      "accentToken": "mint",
      "tagline": "HTTP servers, Node.js runtime, Express REST APIs, React UI & MongoDB/Mongoose.",
      "verificationStatus": "verified_partial_practice",
      "packVersion": "1.2.0",
      "publishedAt": "2026-12-14T20:00:00+05:30",
      "url": "/content/packs/bp-23csede11/1.2.0/pack.json",
      "bytes": 461940,
      "sha256": "ee18d83660854b0be371e31df4e615d5cf1b7d1ac05757aa620f8dedfdcf3056",
      "counts": {
        "modules": 5,
        "topics": 37,
        "questions": 193,
        "flashcards": 98,
        "mcqs": 42
      }
    },
    {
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
      "accentToken": "lavender",
      "tagline": "Aggregate models, CAP & distribution, Key-Value, Document, Column-Family & Graph DBs.",
      "verificationStatus": "verified_with_caution",
      "packVersion": "1.2.0",
      "publishedAt": "2026-12-14T20:00:00+05:30",
      "url": "/content/packs/dmnd-23csede21/1.2.0/pack.json",
      "bytes": 539590,
      "sha256": "cb104fe30139a78568ced8c94fa23d75e287462f4e21703a61f53379ab5f82f3",
      "counts": {
        "modules": 5,
        "topics": 36,
        "questions": 193,
        "flashcards": 109,
        "mcqs": 41
      }
    }
  ],
  "announcements": [
    {
      "id": "ann-beginner-topic-practice",
      "title": "Beginner practice for every topic",
      "body": "186 supplementary MCQs across all four subjects. Every syllabus topic has at least one objective practice check. Update to pack v1.2.0.",
      "severity": "update",
      "publishedAt": "2026-12-14T20:00:00+05:30"
    },
    {
      "id": "ann-mcq-practice",
      "title": "100 new syllabus-based practice MCQs",
      "body": "25 supplementary practice MCQs per subject, five in every module. These are generated revision questions, not official exam questions. Update downloaded packs to v1.1.0 for access.",
      "severity": "update",
      "publishedAt": "2026-12-14T18:45:00+05:30"
    },
    {
      "id": "ann-rm-dec15",
      "title": "Research Methodology (22HSS203) is ready offline",
      "body": "All 5 modules, 216 deduplicated questions, 22 formulas, 8 interactive calculators, and verified IA2 errata warnings are packaged.",
      "severity": "info",
      "publishedAt": "2026-12-14T15:30:00+05:30"
    }
  ]
};
