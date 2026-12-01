---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

## Scope and visitor mode

Surface: `index.html`, the single-page portfolio. Mode: Experience (the work leads from the first viewport). Replacement world: the dark developer-portfolio look (near-black ground, amber accent, card grid, tech badges) is evidence and anti-reference only.

## Audience, job, proof, constraints

- Audience: anyone, from a recruiter to a layperson. Job: understand in seconds who Davi is, open a real project, see the published article, find contact.
- Proof on hand: 12 real projects (GitHub plus live sites for PyleTree, PDFit, Faltômetro, Wiki Romântica), the SBC-EB 2026 article (DOI 10.5753/sbceb.2026.19529), the portrait `assets/me.jpg`. No grades, clients or metrics exist: never invent them.
- Constraints: static site on GitHub Pages, PT/EN switch via `data-pt`/`data-en`, keep section anchors, keep identity (name, portrait), readable on phones, keyboard and reduced-motion safe. The user asked for an attractive, animated, interactive site that does not look like a developer template.

## Direction contract

THESIS: The portfolio is one sheet of a student's graph-paper notebook, and a single ballpoint line runs the whole page, drawing a motion curve from the name to every project, which is then stamped with its real status. It refuses the dark card-grid developer template.

OWN-WORLD: Blue-ruled graph paper (pale #fbfcff, rule #9db8e6, a heavier line every fifth square) under cobalt ballpoint ink #1d3fbf for all content, red teacher-pen #d8283b for stamps and circled marks, yellow highlighter #ffe14d behind key words, masking tape holding the portrait. Handwriting face for names and annotations, a hyperlegible sans for reading text, the existing JetBrains Mono Bold only for measurements and data. Recognizable with all content removed: a graph sheet with one ink curve, red circles and tape.

STORY: A visitor sees a student who builds real things, taps a project and meets it running, notices the published article as a credential, and writes to Davi from the margin. Layperson: the page reads as a notebook, not a stack list. Recruiter: stack and proof sit in the margins of each entry.

FIRST VIEWPORT: Full-width graph sheet. Left two thirds: "Davi Furtado" written in ink at display scale, then a two-line plain introduction, with the primary action "Ver projetos" circled in red like a teacher's mark. Right third: the portrait taped to the sheet, slightly rotated. Across the sheet an ink curve (a position-time curve, a nod to his published inclined-plane article) draws itself from the name down toward the first projects, which peek under the fold. Language switch and nav are index tabs at the top edge of the sheet.

FORM: Caderno Quadriculado, position 4 of the grounded list, seed:3b4b239e45d7b9ec. Signature interaction: the scroll-linked ink line (SVG geometry, drawn by stroke-dashoffset) with project entries stamped as it reaches them; stamps carry real status only ("no ar", "código", "publicado"). Motion grammar: one pen clock, ink draws at steady pen speed, stamps land once with a short overshoot, hover lifts an entry; everything visible and static under reduced motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Raises carried from the roll

- From the provenance ribbon: one continuous ink line connects every section.
- From the itasha vinyl wrap: controls have exactly two clear states, active in full ink and inactive faded.
- From the tensegrity column: annotations with leader lines pinned to real values (technology, link) on each project.

## Unresolved decisions

- Fonts: handwriting face and hyperlegible body face must be self-hosted; downloading them needs the user's permission.
- Whether to keep Bootstrap or replace it with project CSS (user is indifferent; plan is project CSS plus a small JS for the menu).
