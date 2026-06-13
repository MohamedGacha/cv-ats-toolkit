---
name: cv-setup
description: One-time guided setup. Interviews the candidate to build their general/ knowledge base, fills the CLAUDE.md identity placeholders, and generates their master ATS CV from the template. Run once, in a freshly installed CV applications folder.
---

# /cv-setup — build the candidate's profile and master CV

Goal: turn this freshly installed folder into a working CV system for THIS candidate. Be warm,
efficient, and ask in batches (AskUserQuestion where it suits). Work in the project root (the folder
containing `CLAUDE.md`, `general/`, and `CV_TEMPLATE.fodt`). First read `CLAUDE.md` and `general/README.md`.

## 1. Interview (gather only true facts — the golden rule is zero invention)
Collect, in a natural conversation:
- Identity: full name, city + country, willingness to relocate, target roles, the language(s) they apply in.
- Languages spoken + levels (only certified levels may be marked "certified" — ask for organism/score/year).
- Education: diplomas, schools, dates, level.
- Professional experience: each role — exact title, company, location, dates, and the real bullets (what they
  did, with the real stack). Capture MORE detail than a CV shows; it lives in `experiences.md`.
- Projects: personal, academic, open source — name, one line, stack, verifiable metrics only.
- Skills: per technology, where/how used and the honest level. Ask what they should NEVER claim (exclusion list).
Ask follow-ups for anything vague. If a fact is uncertain, put it in `a-clarifier.md` rather than guessing.

## 2. Fill the knowledge base
Write the gathered facts into `general/competences.md`, `experiences.md`, `projets.md`, `formation.md`,
`langues-certifications.md`, and `a-clarifier.md`, replacing the placeholders. Keep the exclusion list explicit.

## 3. Fill the CLAUDE.md identity
Replace every `{{PLACEHOLDER}}` in `CLAUDE.md` ({{FULL_NAME}}, {{CITY_COUNTRY}}, {{MOBILITY}},
{{TARGET_ROLES}}, {{LANGUAGES}}, {{NAME_SLUG}}). NAME_SLUG = Firstname_Lastname in ASCII, no accents.

## 4. Build the master CV
- Copy `CV_TEMPLATE.fodt` to `CV_<NameSlug>.fodt`. Then fill it with the candidate's real content,
  following the ATS rules in CLAUDE.md: single column, one A4 page, Liberation Sans, standard section
  headers in the candidate's main language, no em dash "—", PDF metadata set.
- The template has NO photo by default (recommended). If the candidate insists on a photo, explain it is
  optional and embed it as an image top-right; never break the layout.
- Convert with a unique LibreOffice profile:
  `cd /tmp && libreoffice --headless -env:UserInstallation=file:///tmp/lo-setup-$$ --convert-to pdf --outdir <root> <root>/CV_<NameSlug>.fodt` then `--convert-to docx`.
- Verify: exactly 1 page (pdfinfo), clean pdftotext extraction, no "—", contact and keywords present.
- Optionally run `Workflow({name:"cv-score-polish", args:{dir:"<root>"}})`-style self-review by invoking the
  `ats-scorer` agent on the master to sanity-check structure.

## 5. Hand off
Summarize what was created, list the `a-clarifier.md` open items, and tell the candidate they can now run
`/apply` (or `/postuler`) with any job offer. Remind them to keep `general/` updated as they gain skills.
