---
name: apply
description: Generate a complete, tailored application (ATS CV + cover letter + form answers) for one job offer. Use when the candidate pastes a job offer or a link. (French alias of intent: /postuler.)
---

# /apply — new tailored application

When the candidate provides a job offer (pasted text or a link), produce a complete application following
the system in `CLAUDE.md`. Read `CLAUDE.md` and `general/` BEFORE acting. Work from the project root.

## Steps

1. **Understand the offer.** If it is a link, fetch it (WebFetch). Identify: exact job title, company,
   location, language of the ad, seniority, required stack, application type (ATS, form), and any knockout /
   form questions.

2. **Resolve ambiguities (AskUserQuestion).** For any technology required but not present in
   `general/competences.md`, or any constraint outside the candidate's set (e.g. location far away), ASK the
   candidate before writing. Never guess a skill. Update `general/` with their answers.

3. **Create the folder** `<company-role>/` with `offre.txt` (the ad + "Candidate notes": confirmed/excluded
   stack, location, specifics).

4. **CV.** Run `Workflow({name:"cv-tailor", args:{dir:"<absolute folder path>", lang:"fr"|"en"}})`. Language = the ad's.

5. **Cover letter** if requested or useful: 3 paragraphs of 50/50/80 words, human tone, no em dash. Have it
   proofread by `fr-proofreader` or `en-proofreader`. Count words with a python script.

6. **Form answers** if the form has questions (knockout, salary, free text): write them honestly in
   `form-answers.md`. Answer knockout questions truthfully. Salary only when explicitly asked; never anchor low.

7. **Score and polish.** Run `Workflow({name:"cv-score-polish", args:{dir:"<absolute folder path>"}})`. Apply only
   honest fixes. Targets CV ≥ 96, letter ≥ 95; a cap from an honest gap is normal — never lie to close it.

8. **Deliver**: recap the scores, the files produced, the points the candidate must validate, and any required
   skill they lack (owned frankly in the letter, never faked).

## Non-negotiable rules
See `CLAUDE.md`: zero invention, single-column 1-page ATS CV, no em dash, 50/50/80 letters, language = the ad's,
title = the exact role, real contact/city, ASCII filename, never Read a base64 photo line in the .fodt.
