# spyll. LENS V1
Lens is the independently owned academic tutor built on the existing offline ASK engine and locally trained weighted topic classifier. It is not a general-purpose generative LLM.

- Published course packs remain the source of truth. Training is reproducible from those versioned packs.
- Existing ASK supports eight presentation formats, scope controls, exam-mode restrictions, explicit out-of-scope handling, study planning and contextual follow-ups.
- V1 adds a recognizable original vector companion, conservative main-input follow-up routing, local question memory (up to 40 source-backed turns), and JSON backup/restore. History stores questions and source identifiers, not generated academic answer text. Reopening a topic performs fresh retrieval from the available pack.
- No runtime AI tokens or paid model API. The optional Ollama and installed-browser model paths are not prerequisites. Offline learning still requires previously downloaded packs.
- Device history can be cleared by the browser or by the learner. Backup is user-controlled and not automatic cloud sync. Do not treat browser storage as permanent.
- Next milestones: broader natural-language intent benchmark, cross-topic comparison, verified numerical reasoning, structured learning dialogue and portable reviewed training datasets. No claim of general-purpose reasoning or fully trained generative model.
