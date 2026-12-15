# V2 external video release policy

Decision recorded 2026-12-15: the founder approved treating third-party playback verification as advisory rather than a production-release blocker. Videos are optional enrichment, and core study content must remain usable independently.

- Application gates remain required: syllabus coverage, URL mapping, explicit consent before embedding, direct publisher links and alternatives, browser regression, security, and Lighthouse.
- Real-media audit continues to report observed playback starts, access restrictions and unverified entries. A green application run does not certify external playback.
- Previous audit: 136 resource/timestamp entries checked, 0 playback starts confirmed, 123 provider access restrictions, 13 otherwise unverified. Do not infer that all videos work or all are broken.
- Known owner-restricted and unavailable embeds have direct/replacement resources. Normal-browser manual playback spot checks remain outstanding.
- Production deployment requires separate approval and all internal release gates to pass.
