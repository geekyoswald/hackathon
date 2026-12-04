# Add linked work to student profiles

## What changes

- Add a dedicated **Linked work** section to the student profile, visually separate from challenge-verified competencies.
- Add **Verified**, **Reviewed**, and **Linked** badges wherever skill evidence appears. Matching and competency search order evidence Verified > Reviewed > Linked without ranking students.
- Support GitHub repository selection, a demo ORCID connection, DOI lookup through OpenAlex, thesis PDF/details, and plain unverified links.
- Let students request AI skill suggestions for repos, papers, and theses, then confirm or remove each suggestion. Confirmed suggestions become Linked evidence.
- Add per-item Shared/Private controls, private by default. Disconnecting a provider removes its fetched records.
- Add requested external work to the reviewer queue and provide a focused review page where a reviewer can upgrade confirmed suggestions to Reviewed.
- Seed Lena with two repositories, one DOI paper, one Linked skill, and one skill Reviewed by Dr. Anna Weber.

## Technical approach

- Add private linked-connection, linked-work, and work-skill records with owner/reviewer access rules and company access limited to shared work.
- Extend the existing authenticated n8n proxy with the `suggest-skills-from-work` contract, realistic mock responses, server-side skill catalog reconstruction, and request logging.
- Store thesis PDFs in a private storage bucket; fetch DOI metadata server-side from OpenAlex.
- Use GitHub OAuth for real student accounts and a clearly marked mock ORCID flow in the demo workspace.
- Add focused tests for evidence-level ordering, private-by-default sharing, disconnect cleanup, and suggestion/review transitions; then verify the main browser flows.
