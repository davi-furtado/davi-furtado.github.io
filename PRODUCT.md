# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML, CSS and JavaScript (three.js for the 3D robot; the project table is CSS 3D plus a 2D canvas) published on GitHub Pages through a GitHub Actions workflow (`npm run prepare-assets` bundles the used parts of three.js into `src/`). The site opens in Portuguese; `?lang=en` opens it in English (use this link for readers abroad). Bootstrap was removed on 2026-12-26: the user was indifferent to it and the page used none of its components.

## Users

Anyone who lands on the site, from a recruiter or teacher to a layperson with no technical background. The site should be attractive and understandable to all of them without assuming technical vocabulary. Visits are short and scan-first; most arrive from a link, a search, or a project README.

## Product Purpose

Personal portfolio of Davi Furtado, a third-year student in a technical high-school program in Information Technology (Curso Técnico em Informática Integrado ao Ensino Médio). It presents who he is, the technologies and tools he has studied, and 15 projects he built, with links to GitHub and the live sites. Success is a visitor who understands quickly who Davi is, finds at least one project worth opening, and knows how to reach him.

## Positioning

A student portfolio that proves skill through real, running projects (each with a repository and, where it exists, a live site), not through claims of experience.

## Operating Context

- Single page, anchored sections: home, projects, articles, achievements, about, technologies, contact.
- Bilingual: Portuguese (default) and English, switched in the page through `data-pt` / `data-en` attributes and `js/script.js`.
- Each project card links to its GitHub repository and, when published, to its GitHub Pages site (PyleTree docs, PDFit, Faltômetro, Wiki Romântica).
- Deployed from `main` by `.github/workflows/deploy-pages.yml`; sitemap, robots.txt and Google verification file live at the site root.

## Capabilities and Constraints

- Must stay static and deployable to GitHub Pages without a framework build step.
- Must keep the PT/EN language switch working.
- Keep `google8971b883790d4f62.html`, `sitemap.xml`, `robots.txt`, `favicon.ico`, `favicon.svg`, `apple-touch-icon.png` and `site.webmanifest` at the root.
- Search engines and link previews read the Portuguese page only; English is switched in the browser and has no URL of its own. Keep the title, description, Open Graph tags, JSON-LD and `js/script.js` titles in step.
- Section anchors (`#home`, `#achievements`, `#about`, `#skills`, `#projects`, `#contact`) and the `#main` skip target should keep working for existing links.
- Project facts (names, descriptions, links, technologies) are real; do not invent new projects, employers, awards or metrics.

## Brand Commitments

- Name: Davi Furtado.
- Keep the portrait `assets/me.jpg` and the personal identity (name, student status).
- Keep PT/EN support.

## Evidence on Hand

- 15 projects, all but Trindade Santa with GitHub links, several with live sites. The user confirmed all projects stay.
- Published full paper (2026-10-14, pp. 190-196), co-authored by Davi Reis Furtado in the proceedings of the 23rd Latinoware (Latin.Science track): "Integração entre Algoritmos Físicos Manipuláveis e Programação Digital por meio de Visão Computacional". The English title on the site is our translation, not an official one. The article page shows no DOI of its own. https://sol.sbc.org.br/index.php/latinoware/article/view/48559.
- Published article (expanded abstract, 2026-05-06, pp. 141-146), co-authored by Davi Reis Furtado at Simpósio Brasileiro de Computação na Educação Básica (SBC-EB): "Explorando o Movimento em Plano Inclinado por Meio da Robótica Educacional e do Pensamento Computacional" (EN: "Exploring Motion on an Inclined Plane Through Educational Robotics and Computational Thinking"). It describes an interdisciplinary activity of Educational Robotics, Programming and Physics with first-year students of the technical IT program. DOI 10.5753/sbceb.2026.19529, https://sol.sbc.org.br/index.php/sbceb/article/view/44403. Show it as a real credential, with the title, venue and link.
- PyleTree started from RP Tree, by Leodanis Pozo Ramos (Real Python), credited in its README and license: keep that credit. Wiki Romântica was made by three students, listed in its README.
- Technology icons in `assets/icons/`, flags in `assets/flags/`, self-hosted fonts reduced to Latin characters (`assets/fonts/`, `assets/JetBrainsMonoNL-Bold.woff2`).
- Photos and previews are JPEG XL (asked for by the user, 2026-12-26), each with a JPG or WebP copy for browsers that cannot open it.
- Olympiad results, stated by the user (2026-12-24): OBA silver medals (2024, 2025) and bronze (2026); OBMEP honorable mentions (2025, 2026) and regional bronze medals for Rio de Janeiro (2025, 2026). There is no OBAFOG medal.
- Algoritmo Físico presentations in 2026, stated by the user: XIV Mostra do Conhecimento (IFF Bom Jesus), XVIII Mostra de Extensão UENF UFF IFF e X UFRRJ, and 10º CONINF at IFF Itaperuna (#3357, "Facilitando o Aprendizado de Lógica de Programação com Blocos Físicos", 2026-12-02, https://eventos.iff.edu.br/coninf2026). Davi presented it there; the photo is `assets/coninf-2026.jpg`.
- Stated by the user (2026-12-26): third year, Catholic, visually impaired, English at B2 level, focus on full-stack development; all asked for on the site.
- Mentobótica (stated by the user, 2026-12-26): he was a student in this IFF Bom Jesus project, which combines LEGO robotics, physics and programming and runs the robot sumo championships; the SBC-EB article was co-authored with its scholarship holders, Computer Engineering students. IFF news story: https://portal1.iff.edu.br/nossos-campi/bom-jesus-do-itabapoana/noticias/mentobotica-encerra-atividades-de-2026-com-campeonato-de-robos
- Mini-courses taught with Gabriel de Almeida Dias at IFF Bom Jesus: Pandas (XIII Mostra do Conhecimento, 2025; photo `assets/pandas-2025.jpg`) and FastAPI (XIV Mostra do Conhecimento, 2026).
- Robot sumo (IV Campeonato de Sumô de Robôs, XIII Mostra do Conhecimento, 2025), team MOTORHEAD, LEGO MINDSTORMS robot, Davi was the team's programmer (stated by the user; photos `assets/robot-2025.jpg` of the robot and `assets/motorhead-2025.jpg` of Davi holding it). The 3D robot (`js/robot.js`) closes the achievements section on a floor made of the page's own grid (the user's idea, replacing the round arena), with no button and no disclaimer about its accuracy (the user's choice); it was estimated from photos; the foot of the front ramp is symmetric at the user's request, unlike the real robot; the hub is LDraw 67718 (set 51515), display off; only their robot is modelled, not the opponent (the user's choice): winning team in the controlled category, runner-up in the autonomous one. First place in admissions (2025). Source: https://portal1.iff.edu.br/nossos-campi/bom-jesus-do-itabapoana/noticias/estudante-que-conheceu-o-iff-durante-a-mostra-do-conhecimento-ingressa-na-instituicao-e-ministra-minicurso-pela-primeira-vez
- Algoritmo Físico, stated by the user (2026-12-27): the hardest part was reading the blocks; he proposed ArUco markers, which removed the need for AI. Carlos Eduardo de Oliveira Barbosa designed the blocks and the problems; Gabriel de Almeida Dias helped with the problems, presentations and tests.
- AI use, stated by the user (2026-12-27): design of Faltômetro, Algoritmo Físico and this portfolio, the interface of YouTube Downloader, and refactoring of PDFit and PyleTree.
- Templates, stated by the user (2026-12-29): made entirely with AI, based on the user's repositories and requests. The card and the About section say so.
- Trindade Santa (diasadm8/trindade-santa), stated by the user (2026-12-28): made with diasadm8, who is Gabriel de Almeida Dias. The commits show Davi's work on the Astro migration, the GitHub Actions deploy, CSS/JS modules, SEO and the question form. The repository license forbids using its logo, photos or layout without written permission from the community, and the user confirmed the home page capture may be used here (2026-12-28). The card links only to the site, not to the repository (asked for by the user, 2026-12-28).
- Sala Temática, stated by the user (2026-12-28): made with teacher Everaldo Júnior for the 2026 exhibition. The commits show Davi's work on the quiz and the teacher's on the other activities; the site says only that they made it together.
- Sanduba (school exercise in PHP and MySQL, with Arthur Figueiredo Mozella) is mentioned only in the SQL row (agreed with the user, 2026-12-28).
- Footer motto "Christo Nihil Præponere", on the page and in print, spelled as the user gave it (2026-12-28).
- Getting better at React, FastAPI, automated tests and GitHub Actions (stated by the user, 2026-12-27).
- Certificates in `assets/certificados/`, provided by the user for the site. The IHC 2026 one is in the name of the advisor, who presented the work there. Never add a document that shows ID numbers or an address.
- No testimonials, clients, employment history or metrics exist; do not fabricate them.

## Product Principles

- Clear to a layperson in the first screen: who Davi is and what he builds.
- Projects are the proof: easy to scan, each one openable in one click.
- Honest about stage: a student building skills through projects, stated plainly.
- Fast, light, accessible and readable on a phone, in both languages.

## Accessibility & Inclusion

Readable by non-technical visitors; keyboard-operable, visible focus, sufficient contrast, reduced-motion respected, and both languages treated as first-class (text length differs between PT and EN).
