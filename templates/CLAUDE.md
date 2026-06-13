# CV-ATS — système de candidatures (CV-ATS Toolkit)

Ce dossier produit des CV et lettres de motivation sur mesure, optimisés pour les ATS, à partir
d'un CV master et d'une base de connaissances. **Lis ce fichier en entier au début de chaque
session, puis lis `general/` avant toute rédaction.**

> Anglais : la candidature se rédige dans la langue de l'annonce (annonce EN → CV + lettre EN).
> Ce fichier est en français mais les règles s'appliquent quelle que soit la langue.

## Candidat — à remplir par `/cv-setup`
- Nom complet : {{FULL_NAME}}
- Ville / pays : {{CITY_COUNTRY}}  (mobilité : {{MOBILITY}})
- Ciblage : {{TARGET_ROLES}}
- Langues : {{LANGUAGES}}  (n'afficher que des niveaux réels / certifiés ; jamais de niveau inventé)
- Master CV (référence, intouché) : `CV_{{NAME_SLUG}}.fodt` / `.pdf` / `.docx` à la racine.
- Base de connaissances = SOURCE DE VÉRITÉ, à lire EN PREMIER et à tenir à jour :
  `general/competences.md` (compétences + contextes + **liste d'exclusions**), `experiences.md`,
  `projets.md`, `formation.md`, `langues-certifications.md`, `a-clarifier.md`.

## Règle d'or : ZÉRO invention
- Ne jamais écrire une compétence, un chiffre, une techno ou une mission absente de `general/` ou du master.
- Pas de métriques inventées (%, volumes, « x3 »…), pas de séniorité gonflée, pas de certification fictive.
- Une compétence « confirmée mais sans contexte » peut figurer en rubrique Compétences, mais PAS dans
  une puce d'expérience tant que le contexte n'est pas documenté dans `general/`.
- L'intégrité prime sur la couverture de mots-clés : une phrase qui sonne faux coûte plus cher en
  entretien qu'un mot-clé manquant. Un plafond de score dû à un manque honnête est NORMAL.
- « Gonfler » = cadrage fort (verbes d'action, impact, portée réelle), JAMAIS mensonge.
- Toute techno demandée par une offre mais non confirmée : DEMANDER au candidat (AskUserQuestion), ne pas deviner.

## Format CV (ATS-safe)
- Source = flat-ODT (`.fodt`), converti en PDF + DOCX via LibreOffice.
- Une seule colonne, une page A4, police standard (Liberation Sans), en-têtes de section standard.
- Photo : optionnelle (déconseillée dans beaucoup de marchés pour raisons anti-discrimination ; n'affecte
  pas le parsing si elle est embarquée comme image). Si présente comme longue ligne base64 dans le `.fodt` :
  NE JAMAIS Read le fichier entier ; localiser au `grep`, éditer en python (`io.open` + `.replace` avec
  `assert s.count(old)==1`). Ne jamais toucher le `<draw:frame>` de la photo.
- Tiret : JAMAIS de cadratin « — ». Séparateurs = tiret demi-cadratin « – » ou « | ».
- Métadonnées PDF (dc:title / dc:subject / meta:keyword) renseignées.
- Nom de fichier : `CV_{{NAME_SLUG}}.*` (ASCII, sans accents, sans suffixe technique type `_ATS`).

## Lettres de motivation
- 3 paragraphes : **50 / 50 / 80 mots** (salutation et signature hors décompte). Compter avec un script python.
- P1 = moi/mes motivations ; P2 = l'entreprise (≥ 1 détail prouvant qu'on a lu l'annonce) ; P3 = l'adéquation moi × poste.
- Ton humain, zéro tiret cadratin, zéro tic IA (« ce n'est pas seulement X, c'est Y », superlatifs creux, clichés).
- Mêmes en-tête / contact que le CV.

## Conventions
- Langue du dossier = langue de l'annonce.
- Titre du CV = intitulé exact du poste de l'annonce.
- Contact = « {{CITY_COUNTRY}} ». Mention de mobilité si l'offre est ailleurs.
- Salaire : jamais sur le CV. Ne répondre qu'aux champs/formulaires qui le demandent explicitement ;
  ne pas s'aligner sur un placeholder bas ; viser le marché du poste avec marge de négociation.

## Structure par offre
Un sous-dossier par offre : `<entreprise-poste>/` contenant `offre.txt` (annonce + « Notes candidat »),
`CV_{{NAME_SLUG}}.fodt`/`.pdf`/`.docx`, `lettre-motivation.*` ou `cover-letter.*` si demandée,
`form-answers.md` si le formulaire a des questions. Le master à la racine reste intouché.

## Pipeline pour une nouvelle offre
1. Créer le dossier + `offre.txt` (avec notes candidat). Lever toute ambiguïté de stack/localisation auprès du candidat.
2. Copier le master (ou une variante proche) dans le dossier.
3. Adapter : `Workflow({name:"cv-tailor", args:{dir:"<chemin absolu de l'offre>", lang:"fr"|"en"}})`.
4. Lettre 50/50/80 si demandée ; `form-answers.md` si besoin.
5. Noter et polir : `Workflow({name:"cv-score-polish", args:{dir:"<chemin absolu de l'offre>"}})`.
   Cibles CV ≥ 96, lettre ≥ 95 ; n'appliquer QUE des correctifs honnêtes.
6. Conversion LibreOffice (flag `-env:`, un seul tiret) :
   `cd /tmp && libreoffice --headless -env:UserInstallation=file:///tmp/lo-<slug-unique> --convert-to pdf --outdir <dir> <fodt>`
   puis `--convert-to docx`. ⚠ Profil LibreOffice UNIQUE par conversion concurrente (sinon collision de verrou).
7. Vérifier : exactement 1 page, lettre 50/50/80, zéro « — », contacts intacts, mots-clés de l'annonce présents.

## Sous-agents réutilisables (`.claude/agents/`)
`ats-scorer`, `cv-fact-checker`, `fr-proofreader`, `en-proofreader` — relecteurs standardisés,
invocables via l'outil Agent (`subagent_type`) ou en workflow (`agentType`).

## Skills
- `/cv-setup` — interview de démarrage : construit `general/` et le master CV.
- `/apply` (alias FR : `/postuler`) — déclenche tout le pipeline à partir d'une annonce collée.

## ATS (rappel)
La plupart des ATS classent / pré-remplissent plus qu'ils ne rejettent sur la forme. Le vrai couperet =
les questions éliminatoires du formulaire (droit au travail, diplôme, mobilité, salaire). Compléter à fond
le profil du portail : les recruteurs cherchent dans les champs structurés, pas seulement le PDF.
