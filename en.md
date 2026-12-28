# My Portfolio

🇺🇸 English | [🇧🇷 Português](README.md)

Personal website and portfolio, live at [davi-furtado.github.io](https://davi-furtado.github.io/?lang=en).

## About the project

The site features:

- information about me;
- technologies and tools I have studied;
- projects I have built;
- contact details and a link to my GitHub;
- papers published at Latinoware 2026 and SBC-EB 2026;
- achievements in olympiads and robotics, and workshops I have taught;
- dark mode by default, with a light mode option;
- Portuguese and English versions;
- a 3D round table with the 14 projects, which spins by dragging, with the arrows or from the list, and can be filtered by technology;
- a video of Physical Algorithm in action;
- a block chart of the technologies;
- a 3D model of team MOTORHEAD's robot, which drives itself or is driven by the visitor;
- a responsive layout, with a compact version for printing and as a PDF, in both languages, generated on every release.

## Technologies used

- HTML5
- CSS3
- JavaScript
- three.js, for the 3D robot

## Running locally

With Node.js installed, download the dependencies. This command also prepares three.js in the `src/` folder:

```bash
npm install
```

Then start a local server in the project folder. The 3D robot does not load if you open the file directly in the browser:

```bash
python -m http.server
```

> [!TIP]
> If you use **VS Code**, you can run the site locally with the **Live Server** extension

Finally, go to `http://localhost:8000`.

## Images

Photos and previews are stored as **JPEG XL** (`.jxl`), next to a JPG or WebP copy for browsers that do not support the format yet. The `<picture>` element picks which one to use. To add an image, generate the `.jxl` with `cjxl`, from [libjxl](https://github.com/libjxl/libjxl), and save both files under the same name:

```bash
cjxl photo.jpg photo.jxl --lossless_jpeg=0 -d 1.9
```

`-d` controls the loss: 1.9 for photos and 3 for screenshots.

The sharing image (`assets/og.jpg`) and the icons remain JPG and PNG, because social networks and operating systems do not read JPEG XL.

The GitHub Actions and pytest icons come from [Devicon](https://github.com/devicons/devicon), under the MIT license (Copyright (c) 2015 konpa).

## Adding a project

1. In `index.html`, copy an `<article class="entry">` from the `#projects` section and change the text. The table makes room for each project on its own; just update the total in `scripts/fumaca.js`. Each text appears in Portuguese in the content and in `data-pt`, and in English in `data-en`.
2. Choose the stamp: "No ar" (live) for projects with a website, "Código" (code) for the others.
3. Save the laptop screen in `assets/previews/`, at 960 × 558, as `.jxl` and `.webp`: the project's website or the program running.
4. Give the card a short name in `id` and `data-project` (it is also its address, as in `#pdfit`) and add that name to the `data-uses` of the technologies the project uses, in the `#skills` section: this is what links the technology to the project. Also update the line with the project names. Work that is not on the table goes in `data-code`, with the repository name.
5. The printed version takes 3 pages, with each project's address written out. Check it with `npm run pdf`, which generates `davi-furtado.pdf` and `davi-furtado-en.pdf` (kept out of Git; the smoke test needs them).
6. Run the checks below.

## Checks

```bash
npm run check                # formatting
node scripts/verificar.js    # referenced files, anchors, projects and translations
npm run pdf                 # generates the PDF in both languages; the test below checks that it opens
node scripts/fumaca.js       # uses the table, the filter and the robot in Chrome, at five widths
```

The browser test uses the Chrome set in `CHROME_PATH`.

## Publishing

Every pull request goes through the checks. Merging into `main` runs them all again and, if nothing fails, publishes the site to GitHub Pages. Only what the page uses goes live; documents and scripts are left out. Publishing adds the commit version to the CSS and JS addresses (`?v=...`), so the browser does not mix new files with old cached ones.

## Structure

```text
./
├── assets/     # Images, icons, flags, fonts, certificates and 3D model
├── css/        # Stylesheets
├── js/         # Interaction, language switching, project table and 3D robot
├── scripts/    # three.js setup and checks
├── .github/    # Checks, publishing and dependency updates
├── DESIGN.md   # Design rules (in Portuguese)
├── PRODUCT.md  # Audience, content and confirmed facts
├── index.html
├── LICENSE
├── README.md   # This README in Portuguese
└── en.md
```

The code uses English names; the comments are in Portuguese.

## License

This project is available under the _MIT_ license. See the [LICENSE](LICENSE) file for details.

The robot model (`assets/robo.glb`) is an exception: it was built with parts from the [LDraw.org Parts Library](https://library.ldraw.org/), by the LDraw authors, under the [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) license. The parts were modified: simplified, recolored and stripped of the areas that are not visible. The cables and the sticker were modeled separately.

LDraw is a trademark of the Estate of James Jessiman. LEGO and MINDSTORMS are trademarks of the LEGO Group, which does not sponsor or endorse this site.
