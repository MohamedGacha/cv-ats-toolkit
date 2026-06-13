# CV-ATS Toolkit

A Claude Code toolkit that turns one job offer into a tailored, ATS-friendly CV and a human
cover letter — honestly, with no invented skills. Built and battle-tested on a real job hunt,
now packaged so anyone can run it on their own machine with their own Claude Code subscription.

## What it does

- **`/cv-setup`** — a guided interview that builds *your* knowledge base (`general/`) and your
  master CV from a clean single-column ATS template.
- **`/apply`** — paste a job offer; it creates a per-offer folder, tailors your CV to the offer's
  exact keywords (without inventing anything), writes a 50/50/80-word cover letter, prepares answers
  to any form questions, and scores the result.
- Reusable **workflows** (`cv-tailor`, `cv-score-polish`) and **subagents** (`ats-scorer`,
  `cv-fact-checker`, `fr-proofreader`, `en-proofreader`) that any session can call.
- A **`CLAUDE.md`** that loads automatically every session, so Claude follows the same rules every time:
  single-column 1-page ATS CV, zero invention, no em dashes, letters in 50/50/80 format, language of
  the offer, one folder per offer.

## Requirements

- **Claude Code** (CLI, desktop, or IDE) with your own subscription.
- **LibreOffice** (headless conversion of the CV to PDF/DOCX).
- **poppler-utils** (`pdftotext`, `pdfinfo`, `pdffonts` — used to verify ATS parsing).
- **python3** (word counts, safe edits of the flat-ODT source).

Quick check:
```bash
command -v libreoffice pdftotext pdfinfo python3
```
On Debian/Ubuntu: `sudo apt install libreoffice poppler-utils python3`.
On macOS: `brew install --cask libreoffice && brew install poppler python3`.

## Install

```bash
# 1. Get the toolkit (copy this folder, or git clone it).
# 2. Run the installer, pointing at where you want YOUR applications to live:
bash cv-ats-toolkit/install.sh ~/Personal/my-cv

# 3. Open Claude Code in that folder and set up your profile:
cd ~/Personal/my-cv
claude
#   then, in the session:
/cv-setup
```

`install.sh` copies the engine (`.claude/`, `CLAUDE.md`) and blank knowledge-base templates
(`general/`, `CV_TEMPLATE.fodt`) into your target folder. It never overwrites existing files.

## Daily use

In your applications folder, start Claude Code and paste an offer:

```
/apply
<paste the job offer text or a link>
```

You get a folder `<company-role>/` with `offre.txt`, your tailored `CV_*.{pdf,docx,fodt}`, a
`lettre-motivation` / `cover-letter` if relevant, and `form-answers.md` for portal questions.

## The golden rule

**Zero invention.** The toolkit only ever uses skills, projects and facts you put in `general/`.
A missing keyword is fine; a fabricated one blows up in the interview. Keep `general/` honest and
up to date, and every application stays defensible.

## Privacy

Everything stays on your machine and in your own Claude Code session. Nothing here phones home.
Your `general/` knowledge base is yours; do not commit it to a public repo.

## License

[MIT](LICENSE) © Mohamed Gacha. Free to use, modify, and share.
