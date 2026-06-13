export const meta = {
  name: 'cv-score-polish',
  description: 'Score a tailored CV (and cover letter if present) against its job offer, then iteratively apply only honest, safe fixes until high-match',
  whenToUse: 'After generating or editing a CV/letter in an offer subfolder (the folder must contain offre.txt). Pass args = {dir: "<absolute offer folder path>"}.',
  phases: [
    { title: 'Score', detail: 'rubric scoring of CV (and letter) vs offre.txt' },
    { title: 'Polish', detail: 'apply safe fixes only (no invented facts), reconvert, re-score' },
  ],
}

let A = args
if (typeof A === 'string') { try { A = JSON.parse(A) } catch (e) { A = { dir: A.trim() } } }
const DIR = A && A.dir ? A.dir : null
if (!DIR) throw new Error('Pass args = {dir: "<absolute offer folder containing offre.txt>"}. Got: ' + JSON.stringify(args))
const ROOT = DIR.split('/').slice(0, -1).join('/')   // project root = parent of the offer folder
const KB = ROOT + '/general'
const CV_TARGET = 96
const LETTER_TARGET = 95

const SCORE_SCHEMA = {
  type: 'object',
  properties: {
    total: { type: 'number' },
    breakdown: { type: 'array', items: { type: 'object', properties: {
      criterion: { type: 'string' }, points: { type: 'number' }, max: { type: 'number' }, evidence: { type: 'string' },
    }, required: ['criterion', 'points', 'max', 'evidence'] } },
    safe_fixes: { type: 'array', items: { type: 'string' }, description: 'Fixes applicable WITHOUT new facts from the candidate' },
    needs_user: { type: 'array', items: { type: 'string' }, description: 'Improvements requiring info only the candidate can provide' },
  },
  required: ['total', 'breakdown', 'safe_fixes', 'needs_user'],
}
const FIX_SCHEMA = {
  type: 'object',
  properties: { applied: { type: 'array', items: { type: 'string' } }, skipped: { type: 'array', items: { type: 'string' } }, reconverted: { type: 'boolean' } },
  required: ['applied', 'skipped', 'reconverted'],
}

const CV_RUBRIC = `Score the CV PDF in ${DIR} (find it: ls ${DIR}/CV_*.pdf — NOT a letter) against the offer in ${DIR}/offre.txt, on a reproducible 100-point ATS rubric. Run REAL commands (pdftotext, pdfinfo, pdffonts, grep) and cite evidence per line. Derive the Tier-1 keyword list yourself from the offer: required skills, repeated terms, the exact job title, degree/language requirements, and candidate notes at the bottom of offre.txt.
A. PARSING & STRUCTURE (40): A1 reading order, no garbage glyphs, accents intact (10); A2 contact extraction incl. city not just region (10, -2 if region-only); A3 standard one-line section headers in the doc language (5); A4 exactly one A4 page (5); A5 embedded standard fonts, no symbol/Type3 (5); A6 text-based PDF < 500KB, metadata set, ASCII filename (5).
B. KEYWORD MATCH (40): B1 headline mirrors the offer job title (10); B2 Tier-1 coverage = 20 x found/total, list missing (20); B3 >= 5 Tier-1 terms inside experience/project bullets not only the skills grid (10).
C. RECRUITER FACTORS (20): C1 consistent dates in doc language, current role marked (5); C2 action-verb bullets, no typos, NO em dash "—", consistent language (5); C3 title block with availability + level (5); C4 honesty: no unverifiable metrics, no seniority inflation, skills coherent with experiences; any exclusion in ${KB}/competences.md absent (5).
Classify improvements: safe_fixes (rephrasing / keyword placement using ONLY facts already in the CV or ${KB}/competences.md) vs needs_user (city, certification details, unanchored-skill context, a real metric). A cap from an HONESTY-PROTECTED gap is correct, not a defect. Return structured output.`

const LETTER_RUBRIC = `Score the cover letter PDF in ${DIR} (find it: ls ${DIR}/lettre-motivation.pdf ${DIR}/cover-letter.pdf 2>/dev/null) against ${DIR}/offre.txt. Run real commands; cite evidence.
A. STRUCTURE (30): exactly 3 body paragraphs (salutation + closing excluded) of exactly 50/50/80 words; count yourself, punctuation excluded, hyphenated compounds = one word. 10 pts/paragraph, -2 per word deviation.
B. MATCH (30): P1 about the candidate, P2 about the company (>=1 company-specific detail proving the ad was read), P3 the candidate-company match echoing the offer's own priority vocabulary (10 each).
C. HUMAN TONE (25): zero em dash "—" (auto -10 if any), zero clichés / AI tells (mechanical parallelism, "not just X but Y", empty superlatives), natural voice, correct grammar in the letter's language.
D. ACCURACY (15): every claim consistent with the CV; no invented facts; concessions confident not apologetic.
Classify safe_fixes (must preserve the exact 50/50/80 counts — give the iso-count replacement) vs needs_user. Return structured output.`

const probe = await agent(
  `Run: ls -la ${DIR} — return whether a cover-letter PDF exists there (lettre-motivation.pdf or cover-letter.pdf). Some offers replace the letter with form questions, so absence is normal.`,
  { label: 'probe:letter', phase: 'Score', schema: { type: 'object', properties: { has_letter: { type: 'boolean' } }, required: ['has_letter'] } }
)
const HAS_LETTER = !!(probe && probe.has_letter)
if (!HAS_LETTER) log('No cover letter in this folder — scoring the CV only (do NOT create a letter)')

let cvScore = null, letterScore = null, history = [], round = 0
while (round < 3) {
  phase('Score'); log(`Scoring round ${round + 1}`)
  ;[cvScore, letterScore] = await parallel([
    () => agent(CV_RUBRIC, { label: `score:cv-r${round + 1}`, phase: 'Score', schema: SCORE_SCHEMA }),
    () => (HAS_LETTER ? agent(LETTER_RUBRIC, { label: `score:letter-r${round + 1}`, phase: 'Score', schema: SCORE_SCHEMA }) : Promise.resolve(null)),
  ])
  history.push({ round: round + 1, cv: cvScore ? cvScore.total : null, letter: letterScore ? letterScore.total : null })

  const cvOk = !cvScore || cvScore.total >= CV_TARGET || cvScore.safe_fixes.length === 0
  const letterOk = !letterScore || letterScore.total >= LETTER_TARGET || letterScore.safe_fixes.length === 0
  if (cvOk && letterOk) { log('Targets reached or no safe fixes remain'); break }
  if (round === 2) { log('Round cap reached — stopping without an unscored polish pass'); break }
  const prev = history.length > 1 ? history[history.length - 2] : null
  if (prev && cvScore && letterScore && prev.cv !== null && cvScore.total <= prev.cv && letterScore.total <= prev.letter) {
    log('Scores regressed or plateaued vs previous round — stopping, polishing is no longer helping'); break
  }

  phase('Polish')
  log(`Applying up to 4 safe fix(es)`)
  await agent(
    `Apply AT MOST the 4 highest-impact of these safe fixes to the documents in ${DIR}. Sources are the .fodt files (and the letter's .md twin if present). HARD RULES: read ${KB}/competences.md first — never add a skill/fact/metric absent from it or the existing documents; never touch a base64 photo line (grep + python3 io.open/.replace with assert count==1, never Read the whole .fodt); never introduce an em dash "—"; letter paragraph word counts must remain exactly 50/50/80 (recount with a python script, punctuation excluded); CV must stay exactly 1 page. After editing, reconvert each modified .fodt with a UNIQUE LibreOffice profile: cd /tmp && libreoffice --headless -env:UserInstallation=file:///tmp/lo-polish-$$ --convert-to pdf --outdir ${DIR} <file> (then --convert-to docx). Verify pdfinfo (1 page).
ANTI-STUFFING RULES (violating these caused real regressions): never paste the ad's soft-skill phrases (teamwork, attention to detail, fast-paced, willingness to learn...) into the Profile or bullets — soft skills are shown, not declared; never write "applying for <job title>" on a CV; never bolt ad vocabulary onto a sentence if the result reads like the ad instead of a person; a keyword may only be added where it describes something the candidate actually did. Skip any fix that conflicts, and say so. Style integrity beats keyword count. NEVER create new documents — only edit existing CV/letter sources.

CV fixes:\n${(cvScore ? cvScore.safe_fixes : []).map((f) => '- ' + f).join('\n') || '- none'}\n\nLetter fixes:\n${(letterScore ? letterScore.safe_fixes : []).map((f) => '- ' + f).join('\n') || '- none'}`,
    { label: `polish:r${round + 1}`, phase: 'Polish', schema: FIX_SCHEMA }
  )
  round++
}

return { history, final: {
  cv: cvScore ? { total: cvScore.total, needs_user: cvScore.needs_user } : null,
  letter: letterScore ? { total: letterScore.total, needs_user: letterScore.needs_user } : null,
} }
