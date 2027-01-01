<div align="center">

# My Portfolio

_Davi Furtado's personal website and portfolio._

![HTML5](docs/icons/html5.svg)
![CSS](docs/icons/css3.svg)
![JavaScript](docs/icons/javascript.svg)
![Three.js](docs/icons/threejs.svg)
[![License MIT](docs/icons/license-mit.svg)](LICENSE)

[🇧🇷 Português](README.md) | 🇺🇸 English

[Visit the site](https://davi-furtado.github.io/?lang=en)

</div>

## About

A static website, in Portuguese and English, with my projects, papers, achievements and contact details.

![Top of the website, with the introduction and photo](assets/previews/portfolio.webp)

## Features

- information about me;
- technologies and tools I have studied;
- projects I have built;
- contact details and a link to my GitHub;
- papers published at Latinoware 2026 and SBC-EB 2026;
- achievements in olympiads and robotics, and workshops I have taught;
- dark mode by default, with a light mode option;
- Portuguese and English versions;
- a 3D round table with the 15 projects, which spins by dragging, with the arrows or from the list, and can be filtered by technology;
- a video of Physical Algorithm in action;
- a block chart of the technologies;
- a 3D model of team MOTORHEAD's robot, which drives itself or is driven by the visitor;
- a responsive layout, with a compact version for printing;
- a two-page summary to download as a PDF, in both languages, generated from Markdown files on every release.

## Installation

### Requirements

- [Node.js](https://nodejs.org/)
- [Python](https://www.python.org/), for the local server

### Steps

```bash
git clone https://github.com/davi-furtado/davi-furtado.github.io.git
cd davi-furtado.github.io
```

With Node.js installed, download the dependencies. This command also prepares three.js in the `src/` folder:

```bash
npm install
```

### With Docker

Instead of the steps above, with [Docker](https://docs.docker.com/get-started/get-docker/) installed, run this in the project folder:

```bash
docker build -t portfolio .
docker run --rm -p 80:8080 portfolio
```

Open `http://localhost/`. The image already includes the PDFs of the download button. If port 80 is busy, replace `80:8080` with `8080:8080` and open port 8080.

## Usage

Start a local server in the project folder. The 3D robot and links without `.html` do not work if you open the file directly in the browser:

```bash
npm run dev
```

> [!TIP]
> If you use **VS Code**, you can run the site locally with the **Live Server** extension

Finally, go to `http://localhost`. If port 80 is busy or blocked, use another one, such as `npx serve --listen 4321 .`. On a phone on the same network, use `http://PC-IP`.

## Images

Photos and previews are stored as **JPEG XL** (`.jxl`), next to a JPG or WebP copy for browsers that do not support the format yet. The `<picture>` element picks which one to use. To add an image, generate the `.jxl` with `cjxl`, from [libjxl](https://github.com/libjxl/libjxl), and save both files under the same name:

```bash
cjxl photo.jpg photo.jxl --lossless_jpeg=0 -d 1.9
```

`-d` controls the loss: 1.9 for photos and 3 for screenshots.

The sharing image (`assets/og.jpg`) and the icons remain JPG and PNG, because social networks and operating systems do not read JPEG XL.

Icons sit on white in the dark theme and in the PDF, and on a dark tile in the light theme. A white or very light icon (`name.svg`) needs a dark version, `name-light.svg`; in `index.html`, cite the `-light` one and mark the image with `data-themed`. Use SVG without filters or masks, which come out blurry in the PDF.

The GitHub Actions and pytest icons come from [Devicon](https://github.com/devicons/devicon), under the MIT license (Copyright (c) 2015 konpa).

## Adding a project

1. In `index.html`, copy an `<article class="entry">` from the `#projects` section and change the text. The table makes room for each project on its own; just update the total in `scripts/fumaca.js`. Each text appears in Portuguese in the content and in `data-pt`, and in English in `data-en`.
2. Choose the stamp: "No ar" (live) for projects with a website, "Código" (code) for the others.
3. Save the laptop screen in `assets/previews/`, at 960 × 558, as `.jxl` and `.webp`: the project's website or the program running. If it has light and dark themes, also save the light version, with `-light` at the end of the name, and add `data-themed` to the `<picture>`: the screen changes along with the website's theme.
4. Give the card a short name in `id` and `data-project` (it is also its address, as in `#pdfit`) and add that name to the `data-uses` of the technologies the project uses, in the `#skills` section: this is what links the technology to the project. Also update the line with the project names. Work that is not on the table goes in `data-code`, with the repository name.
5. Add the project to the summary, in `folha/pt.md` and `folha/en.md`. A name between backticks, such as `` `Python` ``, becomes the icon and the name of the technology; the icon and the rating come from `index.html`. Check that it still takes two pages with `npm run pdf`, which generates `resumo.html`, `resumo-en.html`, `davi-furtado.pdf` and `davi-furtado-en.pdf` (kept out of Git; the smoke test needs them).
6. Run the checks below.

## Development

### Technologies used

- HTML5
- CSS3
- JavaScript
- three.js, for the 3D robot

### Checks

```bash
npm run check                # formatting
node scripts/verificar.js    # referenced files, anchors, projects and translations
npm run pdf                 # generates the summary as a PDF in both languages; the test below checks that it opens
node scripts/fumaca.js       # uses the table, the filter and the robot in Chrome, at five widths
```

The browser test uses the Chrome set in `CHROME_PATH`.

### Publishing

Every pull request goes through the checks. Merging into `main` runs them all again and, if nothing fails, publishes the site to GitHub Pages. Only what the page uses goes live; documents and scripts are left out. Publishing adds the commit version to the CSS and JS addresses (`?v=...`), so the browser does not mix new files with old cached ones.

### Structure

Generated with [PyleTree](https://github.com/davi-furtado/pyletree) (`pyletree -git -d -n -i .impeccable "assets/*" "docs/icons/*"`); the comments were added by hand:

```text
davi-furtado.github.io/
├── .github/
│   ├── workflows/
│   │   └── deploy-pages.yml  # checks and publishes to GitHub Pages
│   └── dependabot.yml        # dependency updates
├── assets/                   # images, icons, flags, fonts, certificates and 3D model
├── css/                      # style sheet
│   └── style.css
├── docs/
│   └── icons/                # images of this README and their links
├── folha/                    # text and style of the PDF summary
│   ├── en.md
│   ├── folha.css
│   └── pt.md
├── js/
│   ├── mesa.js               # projects table
│   ├── robot.js              # 3D robot
│   └── script.js             # interaction and language switch
├── scripts/                  # three.js preparation, PDFs and checks
│   ├── copy-assets.js
│   ├── fumaca.js
│   ├── pdf.js
│   ├── resumo.js
│   ├── three.js
│   └── verificar.js
├── .dockerignore
├── .editorconfig
├── .gitattributes
├── .gitignore
├── .prettierignore
├── .prettierrc.json
├── apple-touch-icon.png
├── DESIGN.md                 # design rules (in Portuguese)
├── Dockerfile                # Docker image
├── en.md
├── favicon.ico
├── favicon.svg
├── google8971b883790d4f62.html
├── index.html
├── LICENSE
├── nginx.conf
├── package-lock.json
├── package.json
├── PRODUCT.md                # audience, content and confirmed facts
├── README.md                 # this README in Portuguese
├── robots.txt
├── site.webmanifest
└── sitemap.xml
```

The code uses English names; the comments are in Portuguese.

## Release history

There are no published releases yet. Every change is in the [commit history](https://github.com/davi-furtado/davi-furtado.github.io/commits/main).

## Contributing

Found a bug or have an idea? Open an [issue](https://github.com/davi-furtado/davi-furtado.github.io/issues). To send a change:

1. [Fork](https://github.com/davi-furtado/davi-furtado.github.io/fork) the repository.
2. Create a branch: `git checkout -b my-change`.
3. Commit your change: `git commit -m "Describe the change"`.
4. Push the branch: `git push origin my-change`.
5. Open a pull request.

Before sending, run the [checks](#checks).

## Authors

- [Davi Reis Furtado](https://github.com/davi-furtado)

## License

This project is available under the _MIT_ license. See the [LICENSE](LICENSE) file for details.

The robot model (`assets/robo.glb`) is an exception: it was built with parts from the [LDraw.org Parts Library](https://library.ldraw.org/), by the LDraw authors, under the [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) license. The parts were modified: simplified, recolored and stripped of the areas that are not visible. The cables and the sticker were modeled separately.

LDraw is a trademark of the Estate of James Jessiman. LEGO and MINDSTORMS are trademarks of the LEGO Group, which does not sponsor or endorse this site.
