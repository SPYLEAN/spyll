# SPILL — Feature Architecture & Student Solutions Ecosystem Roadmap

**Brand:** `spyll.` | **Feature:** **SPILL.**  
**Headline:** *Just spill it.*  
**Tagline:** *Real people. Real problems. Real solutions.*  
**Philosophy:** *Students spill. We listen. We build.*

---

## 1. Philosophy & Boundaries
- SPILL is **not** an AI chatbot and never generates automated artificial responses or fake typing indicators.
- SPILL connects students directly with the SPYLL team (founded by SPYLEAN) for academic doubts, answer corrections, bug reports, feature requests, and future problem discovery.
- Submissions are **private by default**, support **anonymous submission without an account**, and never display delivery confirmation unless the backend genuinely accepts the payload.

## 2. Deterministic Routing (Zero AI)

| Category | Destination Queue | Ecosystem Pillar |
|---|---|---|
| Academic doubt / Mock exam request | `academic_support` | Academics |
| Incorrect answer / Missing study material | `content_verification` | Academics |
| Report a bug | `development_issues` | Product |
| Website feedback / Feature request | `product_roadmap` | Product |
| Project help | `future_opportunities` | **Projects** |
| Hackathon help | `future_opportunities` | **Hackathons** |
| Technical help | `future_opportunities` | **Technology** |
| Student life suggestion / Something else | `general_feedback` | **Careers / Entrepreneurship** |

## 3. Staged Rollout Roadmap

### Stage 1 & Stage 2 (Implemented in V1)
- Global branded `"Spill."` launcher (custom rounded vector speech-container icon, lazy-loaded panel, hidden during active timed exams, 4-mode aware, mobile safe-area aware).
- Responsive desktop side drawer & mobile bottom sheet with all 12 categories, pre-submission local library suggestions (clearly distinguished from human responses), transparent context snapshot, optional attachments (MIME + 2 MB cap), anonymous mode, offline draft persistence & duplicate-safe retry queue, and anonymous status reference checking (`SPL-YYYY-XXXXXX`).
- Serverless endpoints (`/api/spill/submit`, `/api/spill/status`, `/api/studio/spills`) and normalized Supabase schema with private attachment storage & strict RLS.

### Stage 3 (Implemented in V1)
- Unified `spyll. studio` SPILL Inbox with queue filters, status/priority/tag management, duplicate grouping, internal admin notes, human responses, conversion to actionable work items, and real non-fabricated **SPILL Insights**.
- Public anonymized **"You spilled. We built."** community changelog (`/updates` + in-panel tab).

### Future Ecosystem Stages (Demand Discovery Only in V1 — No Incomplete Fake Services)
- **PROJECTS**: Academic mini-projects, final-year architectures, full-stack guides, documentation templates, portfolio showcases.
- **HACKATHONS**: Problem statement breakdowns, MVP architecture blueprints, team roles, pitch decks, rapid prototyping checklists.
- **TECHNOLOGY**: Programming learning paths, debugging playbooks, GitHub workflows, software engineering foundations.
- **CAREERS**: Internship prep, résumé guides, portfolio building, technical interview playbooks.
- **STUDENT ENTREPRENEURSHIP**: Campus product ideas, student-led builds, collaboration and shipping playbooks.
