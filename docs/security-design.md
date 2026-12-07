# Production security design — proposed, not implemented

The public repository must contain only synthetic fixtures. Do not upload real responses, staff identities, secrets or internal source documents. Review repository visibility and existing history before production.

Production requires authenticated server-side authorization scoped by school, academic year, campaign, stage and teacher assignment. Default deny. Separate technical administration from pedagogical access. Teacher access to own approved reports only if institution authorizes it. No raw student responses in teacher views. Tutorial results are group-level. Institutional indicators are not individual evidence.

Separate TEST and REAL storage and credentials. Use immutable assignment snapshots for published campaigns, transactional batch promotion, import fingerprints, conflict review and pseudonymous participant keys. Define retention, deletion, audit, backup and incident procedures with the data protection officer. Apply disclosure controls to intersecting filters and exports; minimum n=10 alone is insufficient. No production deployment until authorization, privacy and integration tests pass.

The static demo uses volatile TEST memory. The separate [local TEST report service](phase-4.9.md) implements scoped authentication and SQLite persistence for synthetic reports and audit records. Production requirements above remain open.
