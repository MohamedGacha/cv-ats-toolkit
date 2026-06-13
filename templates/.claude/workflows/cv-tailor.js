export const meta = {
  name: 'cv-tailor',
  description: 'Tailor the candidate CV to the job offer in an offer folder (offre.txt), honestly, then verify with 3 reviewers',
  whenToUse: 'After creating an offer subfolder with offre.txt under the project root. Pass args = {dir: "<absolute offer folder path>", lang: "fr"|"en"}. Copies the master CV if none present, tailors it to the offer using the general/ knowledge base, and runs keyword + fact-check + proofread verification.',
  phases: [
    { title: 'Tailor', detail: 'derive edits from offre.txt + general/, edit .fodt, convert to PDF + DOCX' },
    { title: 'Verify', detail: 'keyword coverage, fact-check vs knowledge base, native-language proofread' },
  ],
}

let A = args
if (typeof A === 'string') { try { A = JSON.parse(A) } catch (e) { A = { dir: A.trim() } } }
const DIR = A && A.dir ? A.dir : null
if (!DIR) throw new Error('Pass args = {dir: "<absolute offer folder>", lang: "fr"|"en"}. Got: ' + JSON.stringify(args))
const LANG = (A && A.lang) || 'fr'
const ROOT = DIR.split('/').slice(0, -1).join('/')   // project root = parent of the offer folder
const KB = ROOT + '/general'

const VERIFY_SCHEMA = {
  type: 'object',
  properties: { passed: { type: 'boolean' }, problems: { type: 'array', items: { type: 'string' } } },
  required: ['passed', 'problems'],
}

const RULES = `
HARD RULES (from ${ROOT}/CLAUDE.md):
- ZERO invention. Only use facts in ${KB}/competences.md, experiences.md, projets.md, or the master CV.
  A confirmed-but-without-context skill may go in the Skills section, NEVER anchored to an experience bullet.
  No invented metrics, no seniority inflation, no fictitious certifications. Honesty > keyword coverage.
- Respect the exclusion list in ${KB}/competences.md (never put those technologies on the CV).
- Language of the CV = language of the offer (this run: ${LANG.toUpperCase()}).
- Headline = the offer's exact job title. Mirror the offer's exact keyword spellings.
- One A4 page. Single column. No em dash "—" (use "–" or "|"). Liberation Sans.
- If the .fodt has a long base64 photo line: NEVER read the whole file; grep to locate strings, edit with
  python3 io.open + .replace + assert count==1. Never touch the <draw:frame> photo.
- Keep the candidate's real city/contact; add a mobility line only if the offer is elsewhere.
- File name CV_<NameSlug>.* . Set PDF metadata dc:title/dc:subject/meta:keyword to mirror the role.
- Convert with a UNIQUE LibreOffice profile to avoid lock collisions:
  cd /tmp && libreoffice --headless -env:UserInstallation=file:///tmp/lo-tailor-$$ --convert-to pdf --outdir ${DIR} <fodt>  (then --convert-to docx). The flag is -env: (single dash).
`

phase('Tailor')
log('Tailoring CV to the offer using the knowledge base')

const report = await agent(
  `You are tailoring the candidate's CV to a specific job offer. Work in ${DIR}.
Read FIRST, in order: ${DIR}/offre.txt (the offer + candidate notes), then ${KB}/competences.md,
${KB}/experiences.md, ${KB}/projets.md, ${KB}/langues-certifications.md, and ${ROOT}/CLAUDE.md (Candidat section).
${RULES}

STEPS:
1. Find the master CV: ls ${ROOT}/CV_*.fodt . If ${DIR} has no CV_*.fodt yet, copy the master into it
   (cp ${ROOT}/CV_*.fodt ${DIR}/), keeping the same CV_<NameSlug>.fodt filename. The CV to edit is the one in ${DIR}.
2. Derive the tailoring yourself from offre.txt + the knowledge base (use ONLY true facts):
   - Rewrite the headline to mirror the offer's exact job title.
   - Rewrite the Profil/Profile paragraph to match the offer.
   - Reorder/relabel the Compétences/Skills lines to surface the offer's required, candidate-confirmed skills first.
   - Adjust experience bullets and project choices to mirror the offer (no invention; reuse master/KB facts).
   - Update PDF metadata (dc:title, dc:subject, meta:keyword).
   - Add a mobility mention only if the offer is outside the candidate's city.
   - Honor every banned/unconfirmed technology: do NOT add it; if it is a core requirement he lacks, leave it out
     (the cover letter handles the gap).
3. Edit the .fodt with python3 (io.open/.replace, assert count==1 per change). Do NOT read any base64 photo line.
4. Convert to PDF and DOCX (command in the rules). pdfinfo must show exactly 1 page; if 2, tighten the Profil.
5. Self-check with pdftotext: correct order, accents intact, no "—", contacts intact, the offer's key terms present.
Return: the CV file path, page count, the keyword check, and any compromise (especially requirements he does not meet).`,
  { label: 'tailor', phase: 'Tailor' }
)

phase('Verify')
log('Verifying: keyword coverage, fact-check, proofread')

const proofLang = LANG === 'en'
  ? 'a NATIVE ENGLISH proofreader and tech recruiter'
  : 'a native French proofreader and tech recruiter'

const verdicts = await parallel([
  () => agent(
    `Verify the CV PDF in ${DIR} (ls ${DIR}/CV_*.pdf) against the offer in ${DIR}/offre.txt. Use pdftotext and pdfinfo.
Checks: (1) exactly 1 page; (2) clean top-to-bottom extraction, accents intact, NO em dash "—"; (3) the offer's
important keywords (job title, required skills, degree, language) present, case-insensitive — list any missing;
(4) none of the technologies in ${KB}/competences.md exclusion list (and none flagged "ne pas revendiquer" in
offre.txt notes) appear; (5) contact intact; (6) the CV_*.docx exists and is > 10 KB. Strict structured verdict.`,
    { label: 'verify:keywords', phase: 'Verify', schema: VERIFY_SCHEMA }
  ),
  () => agent(
    `Fact-check the CV PDF in ${DIR} (pdftotext ${DIR}/CV_*.pdf) against the master ${ROOT}/CV_*.pdf and the knowledge
base ${KB}/competences.md + experiences.md + projets.md. Flag ONLY real fabrications: invented metrics, seniority/years
inflation, technologies not confirmed in the knowledge base attached to a specific employer bullet, skills on the
exclusion list, changed dates/titles/companies, certifications not on record. Rephrasing, translation, and reasonable
elaboration of the SAME confirmed activity are fine. passed=false only on real fabrications.`,
    { label: 'verify:facts', phase: 'Verify', schema: VERIFY_SCHEMA }
  ),
  () => agent(
    `Proofread the CV PDF in ${DIR} as ${proofLang} (pdftotext ${DIR}/CV_*.pdf first). Check grammar, spelling, accents,
date consistency, register, coherent positioning, no em dash "—", consistent language (a foreign job title in the
headline that mirrors the offer is intentional — do not flag it). Foreign proper nouns (school names, degrees) are
intentional. Minor optional notes do not fail; passed=false only for real errors.`,
    { label: 'verify:proofread', phase: 'Verify', schema: VERIFY_SCHEMA }
  ),
])

const failures = verdicts.filter(Boolean).filter((v) => !v.passed)
log(failures.length === 0 ? 'All verifications passed' : `${failures.flatMap((v) => v.problems).length} problem(s) flagged — review and fix, then run cv-score-polish`)
return { report, verdicts, problems: failures.flatMap((v) => v.problems) }
