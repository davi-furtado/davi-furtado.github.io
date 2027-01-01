<div align="center">

# Meu Portfólio

_Site pessoal e portfólio de Davi Furtado._

![HTML5](docs/icons/html5.svg)
![CSS](docs/icons/css3.svg)
![JavaScript](docs/icons/javascript.svg)
![Three.js](docs/icons/threejs.svg)
[![Licença MIT](docs/icons/licenca-mit.svg)](LICENSE)

🇧🇷 Português | [🇺🇸 English](en.md)

[Acessar o site](https://davi-furtado.github.io/)

</div>

## Sobre

Site estático, em português e inglês, com meus projetos, artigos, conquistas e contato.

![Início do site, com a apresentação e a foto](assets/previews/portfolio.webp)

## Funcionalidades

- informações sobre mim;
- tecnologias e ferramentas estudadas;
- projetos desenvolvidos;
- contato e link para o GitHub;
- artigos publicados no Latinoware 2026 e no SBC-EB 2026;
- conquistas em olimpíadas e robótica e minicursos ministrados;
- modo escuro por padrão, com opção de modo claro;
- suporte aos idiomas português e inglês;
- mesa redonda em 3D com os 15 projetos, que gira ao arrastar, pelas setas ou pela lista, com filtro por tecnologia;
- vídeo do Algoritmo Físico funcionando;
- gráfico de blocos com as tecnologias;
- modelo 3D do robô da equipe MOTORHEAD, que anda sozinho ou é dirigido pelo visitante;
- layout responsivo, com versão compacta para impressão;
- resumo de duas páginas para baixar em PDF, nos dois idiomas, gerado de arquivos Markdown a cada publicação.

## Instalação

### Requisitos

- [Node.js](https://nodejs.org/)
- [Python](https://www.python.org/), para o servidor local

### Passo a passo

```bash
git clone https://github.com/davi-furtado/davi-furtado.github.io.git
cd davi-furtado.github.io
```

Com o Node.js instalado, baixe as dependências. O comando também prepara o three.js na pasta `src/`:

```bash
npm install
```

### Com Docker

Em vez dos passos acima, com o [Docker](https://docs.docker.com/get-started/get-docker/) instalado, rode na pasta do projeto:

```bash
docker build -t portfolio .
docker run --rm -p 80:8080 portfolio
```

Abra `http://localhost/`. A imagem já inclui os PDFs do botão de baixar. Se a porta 80 estiver ocupada, troque `80:8080` por `8080:8080` e abra na porta 8080.

## Como usar

Inicie um servidor local na pasta do projeto. O robô em 3D e links sem `.html` não funcionam com o arquivo aberto direto no navegador:

```bash
npm run dev
```

> [!TIP]
> Caso você use o **VS Code**, é possível rodar o site localmente com a extensão **Live Server**

Por fim, acesse `http://localhost`. Se a porta 80 estiver ocupada ou bloqueada, use outra, como `npx serve --listen 4321 .`. No celular ligado à mesma rede, use `http://IP-DO-PC`.

## Imagens

As fotos e as prévias ficam em **JPEG XL** (`.jxl`), com uma cópia em JPG ou WebP ao lado para os navegadores que ainda não abrem o formato. O elemento `<picture>` escolhe qual usar. Para acrescentar uma imagem, gere o `.jxl` com o `cjxl`, do [libjxl](https://github.com/libjxl/libjxl), e guarde os dois arquivos com o mesmo nome:

```bash
cjxl foto.jpg foto.jxl --lossless_jpeg=0 -d 1.9
```

O `-d` controla a perda: 1.9 para fotos e 3 para as capturas de tela.

A imagem de compartilhamento (`assets/og.jpg`) e os ícones continuam em JPG e PNG, porque as redes sociais e os sistemas não leem JPEG XL.

Os ícones ficam em fundo branco no tema escuro e no PDF, e em fundo escuro no tema claro. Um ícone branco ou muito claro (`nome.svg`) precisa de uma versão escura, `nome-light.svg`; no `index.html`, cite a `-light` e marque a imagem com `data-themed`. Use SVG sem filtro nem máscara, que saem borrados no PDF.

Os ícones do GitHub Actions e do pytest vêm do [Devicon](https://github.com/devicons/devicon), sob licença MIT (Copyright (c) 2015 konpa).

## Como acrescentar um projeto

1. Em `index.html`, copie um `<article class="entry">` da seção `#projects` e troque os textos. A mesa abre um lugar para cada projeto sozinha; atualize só o total em `scripts/fumaca.js`. Cada texto aparece em português no conteúdo e em `data-pt`, e em inglês em `data-en`.
2. Escolha o carimbo: "No ar" para projeto com site, "Código" para os demais.
3. Guarde em `assets/previews/` a tela do notebook, com 960 × 558, em `.jxl` e `.webp`: o site do projeto ou o programa funcionando. Se ele tiver tema claro e escuro, guarde também a versão clara, com `-light` no fim do nome, e ponha `data-themed` no `<picture>`: a tela troca junto com o tema do site.
4. Dê ao card um nome curto em `id` e `data-project` (é também o endereço dele, como `#pdfit`) e acrescente esse nome ao `data-uses` das tecnologias que o projeto usa, na seção `#skills`: é o que liga a tecnologia ao projeto. Atualize também a linha com os nomes dos projetos. Trabalho que não está na mesa entra com `data-code`, o nome do repositório.
5. Acrescente o projeto ao resumo, em `folha/pt.md` e `folha/en.md`. Um nome entre crases, como `` `Python` ``, vira o ícone e o nome da tecnologia; o ícone e a nota vêm do `index.html`. Confira se ele continua em duas páginas com `npm run pdf`, que gera `resumo.html`, `resumo-en.html`, `davi-furtado.pdf` e `davi-furtado-en.pdf` (fora do Git; o teste de fumaça precisa deles).
6. Rode as verificações abaixo.

## Desenvolvimento

### Tecnologias usadas

- HTML5
- CSS3
- JavaScript
- three.js, no robô em 3D

### Verificações

```bash
npm run check                # formatação
node scripts/verificar.js    # arquivos citados, âncoras, projetos e traduções
npm run pdf                 # gera o resumo em PDF nos dois idiomas; o teste abaixo confere se ele abre
node scripts/fumaca.js       # usa a mesa, o filtro e o robô no Chrome, em cinco larguras
```

O teste no navegador usa o Chrome indicado em `CHROME_PATH`.

### Publicação

Todo pull request passa pelas verificações. O merge na `main` roda tudo de novo e, se nada falhar, publica o site no GitHub Pages. Vai para o ar só o que a página usa; documentos e scripts ficam de fora. A publicação acrescenta a versão do commit aos endereços de CSS e JS (`?v=...`), para o navegador não misturar arquivos novos com antigos guardados.

### Estrutura

Gerada com o [PyleTree](https://github.com/davi-furtado/pyletree) (`pyletree -git -d -n -i .impeccable "assets/*" "docs/icons/*"`); os comentários foram acrescentados à mão:

```text
davi-furtado.github.io/
├── .github/
│   ├── workflows/
│   │   └── deploy-pages.yml  # verificação e publicação no GitHub Pages
│   └── dependabot.yml        # atualização das dependências
├── assets/                   # imagens, ícones, bandeiras, fontes, certificados e modelo 3D
├── css/                      # folha de estilo
│   └── style.css
├── docs/
│   └── icons/                # imagens deste README e os links delas
├── folha/                    # textos e estilo do resumo em PDF
│   ├── en.md
│   ├── folha.css
│   └── pt.md
├── js/
│   ├── mesa.js               # mesa dos projetos
│   ├── robot.js              # robô em 3D
│   └── script.js             # interação e troca de idioma
├── scripts/                  # preparação do three.js, PDFs e verificações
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
├── DESIGN.md                 # regras de design
├── Dockerfile                # imagem Docker
├── en.md                     # este README em inglês
├── favicon.ico
├── favicon.svg
├── google8971b883790d4f62.html
├── index.html
├── LICENSE
├── nginx.conf
├── package-lock.json
├── package.json
├── PRODUCT.md                # público, conteúdo e fatos confirmados
├── README.md
├── robots.txt
├── site.webmanifest
└── sitemap.xml
```

## Histórico de versões

Ainda não há versões publicadas. Todas as mudanças estão no [histórico de commits](https://github.com/davi-furtado/davi-furtado.github.io/commits/main).

## Como contribuir

Encontrou um erro ou tem uma ideia? Abra uma [issue](https://github.com/davi-furtado/davi-furtado.github.io/issues). Para enviar uma mudança:

1. Faça um [fork](https://github.com/davi-furtado/davi-furtado.github.io/fork) do repositório.
2. Crie um branch: `git checkout -b minha-mudanca`.
3. Faça o commit: `git commit -m "Descreva a mudança"`.
4. Envie o branch: `git push origin minha-mudanca`.
5. Abra um pull request.

Antes de enviar, rode as [verificações](#verificações).

## Autores

- [Davi Reis Furtado](https://github.com/davi-furtado)

## Licença

Este projeto está disponível sob a licença _MIT_. Consulte o arquivo [LICENSE](LICENSE) para mais detalhes.

O modelo do robô (`assets/robo.glb`) é uma exceção: foi montado com peças da [LDraw.org Parts Library](https://library.ldraw.org/), dos autores da LDraw, sob a licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). As peças foram modificadas: simplificadas, recoloridas e sem as partes que não aparecem. Os cabos e o adesivo foram modelados à parte.

LDraw é uma marca do espólio de James Jessiman. LEGO e MINDSTORMS são marcas do LEGO Group, que não patrocina nem endossa este site.
