---
name: Davi Furtado Portfólio
description: Uma folha de caderno quadriculado onde uma única linha de tinta azul liga os projetos, carimbados em vermelho com o status real.
colors:
  paper: '#fbfcff'
  grid-minor: '#e2ebfa'
  grid-major: '#c9daf4'
  ballpoint-ink: '#1d3fbf'
  ink-deep: '#142a85'
  ink-text: '#141b3a'
  pencil-muted: '#44507a'
  teacher-red: '#c81e32'
  highlighter: '#ffe14d'
  tape: '#f6e28c'
  clip-gray: '#4d5876'
typography:
  display:
    fontFamily: "Kalam, 'Segoe Print', 'Bradley Hand', cursive"
    fontSize: 'clamp(2.8rem, 7.4vw, 6rem)'
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: '-0.02em'
  headline:
    fontFamily: "Kalam, 'Segoe Print', 'Bradley Hand', cursive"
    fontSize: 'clamp(2rem, 4.4vw, 3.2rem)'
    fontWeight: 700
    lineHeight: 1.1
  title:
    fontFamily: "Kalam, 'Segoe Print', 'Bradley Hand', cursive"
    fontSize: 'clamp(1.6rem, 2.4vw, 2.1rem)'
    fontWeight: 700
    lineHeight: 1.15
  body:
    fontFamily: "'Atkinson Hyperlegible Next', 'Atkinson Hyperlegible', system-ui, sans-serif"
    fontSize: '1.0625rem'
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "'JetBrains Mono Portfolio', ui-monospace, Consolas, monospace"
    fontSize: '0.74rem'
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: '0.14em'
rounded:
  stamp: '4px'
  tile: '8px'
  button: '10px'
  tab: '12px'
  pill: '999px'
spacing:
  square: '28px'
  gutter: '56px'
  entry-gap: '56px'
components:
  button-primary:
    backgroundColor: '{colors.ballpoint-ink}'
    textColor: '#ffffff'
    rounded: '{rounded.button}'
    padding: '8px 18px'
    height: '44px'
  button-primary-hover:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ballpoint-ink}'
  tab:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.pencil-muted}'
    rounded: '{rounded.tab}'
    padding: '9px 18px 8px'
  tab-active:
    backgroundColor: '{colors.ballpoint-ink}'
    textColor: '#ffffff'
  stamp:
    textColor: '{colors.teacher-red}'
    rounded: '{rounded.stamp}'
    typography: '{typography.label}'
    padding: '3px 9px 2px'
---

# Design System: Davi Furtado Portfólio

## Overview

**Creative North Star: "The Graph-Paper Notebook"**

O site é uma única folha de caderno quadriculado de um estudante. Tudo está escrito à caneta azul, corrigido com caneta vermelha e marcado com marca-texto amarelo. Uma linha de tinta atravessa a página inteira, liga cada seção e desenha-se conforme a rolagem; cada projeto é carimbado com o status real (no ar, código, publicado). A personalidade é de quem mostra o que construiu, sem fingir um currículo que não existe.

A densidade é média e respirada: entradas separadas por uma linha de tinta, tipografia manuscrita só onde há voz (nomes e títulos) e uma sans muito legível onde há leitura. O movimento é um relógio único: a tinta corre em velocidade de caneta, os carimbos batem uma vez e o resto fica parado.

Rejeição confirmada: a aparência de "template de desenvolvedor" (fundo escuro, grade de cards iguais, selos de tecnologia) do site anterior.

**Key Characteristics:**

- Papel quadriculado azul-claro com linha mais forte a cada cinco quadrados.
- Uma tinta (azul esferográfica), uma caneta de correção (vermelha), um marca-texto (amarelo).
- Títulos em caligrafia, texto em sans hiperlegível, dados e carimbos em mono.
- Carimbos vermelhos só para status real; nunca para rótulos de identidade.
- Linha de tinta contínua ligando seções, com ponta vermelha enquanto desenha.

## Colors

Paleta restrita e de material de papelaria: papel azulado, tinta, vermelho de professor e amarelo de marca-texto.

### Primary

- **Tinta Esferográfica** (#1d3fbf): títulos, linha de tinta, links, botão primário e aba ativa.
- **Tinta Funda** (#142a85): estado de hover de links e sombra tonal das fotos.

### Secondary

- **Caneta de Professor** (#c81e32): carimbos, círculo do botão de chamada, sublinhado do nome, ponta da tinta e pequenos traços das anotações.

### Tertiary

- **Marca-texto** (#ffe14d): faixa atrás dos títulos de seção e do e-mail.
- **Fita Crepe** (#f6e28c, 72% de opacidade): fita que prende a foto.
- **Cinza de Clipe** (#4d5876): clipe que prende a folha do artigo.

### Neutral

- **Papel** (#fbfcff): fundo de toda a página e superfície de botões e abas.
- **Quadrícula Fina** (#e2ebfa) e **Quadrícula Forte** (#c9daf4): linhas do papel (28px e 140px) e divisórias de lista.
- **Texto Escuro** (#141b3a): corpo de texto.
- **Grafite Apagado** (#44507a): textos secundários, rótulos mono e abas inativas.

### Named Rules

**The Three Pens Rule.** Azul escreve, vermelho corrige e carimba, amarelo destaca. Nenhuma outra cor de acento entra na página.

**The Real Status Rule.** Vermelho em carimbo só afirma fatos verificáveis do projeto (no ar, código, publicado). Identidade e descrição são texto comum.

### Dark theme (default)

A folha escura é o padrão; a clara (paleta acima) é escolhida pelo botão no topo e fica salva no navegador. A identidade é a mesma: quadrícula, três canetas, fita e clipe. Os papéis das cores não mudam, só os valores, definidos em `:root` (escuro) e `:root[data-theme='light']` em `css/style.css`.

- **Papel** #10162f, **Quadrículas** #182040 e #26315c, **Texto** #e8ecfb, **Grafite** #a9b4d8.
- **Tinta** #a3b8ff (texto sobre tinta cheia: #10162f), **Caneta de Professor** #ff8590, **Marca-texto** #57480c.

## Typography

**Display Font:** Kalam Bold (com Segoe Print, Bradley Hand, cursive)
**Body Font:** Atkinson Hyperlegible Next (com system-ui)
**Label/Mono Font:** JetBrains Mono Bold (já existente no projeto)

**Character:** caligrafia de caderno escolar com legibilidade real nos títulos, par com uma sans desenhada para leitura. A mono aparece só onde há dado ou carimbo.

### Hierarchy

- **Display** (700, clamp(2.8rem, 7.4vw, 6rem), 1.04): o nome "Davi Furtado" na abertura, "escrito" na tela.
- **Headline** (700, clamp(2rem, 4.4vw, 3.2rem), 1.1): títulos de seção, sobre marca-texto.
- **Title** (700, clamp(1.6rem, 2.4vw, 2.1rem), 1.15): nomes de projeto; os projetos em destaque usam até 2.6rem.
- **Body** (400, 1.0625rem, 1.6): descrições, com medida de até 62ch; o texto de abertura usa 500 e até 1.3rem.
- **Label** (700, 0.74rem, 0.14em, maiúsculas): carimbos. Anotações de tecnologia usam a mono a 0.8rem sem maiúsculas.

### Named Rules

**The Voice Split Rule.** Caligrafia é voz (nomes, títulos, chamadas); sans é leitura; mono é dado. Nunca misture os papéis.

## Layout

Uma folha única com uma coluna de conteúdo de até 1180px e uma margem esquerda de 56px (30px no celular) onde corre a linha de tinta. As seções ficam sobre a quadrícula sem caixas. Os projetos usam uma grade de 12 colunas separados por 56px: o Algoritmo Físico ocupa a linha inteira, os quatro seguintes vão de dois em dois e os demais de três em três; em telas até 960px passam a 2 colunas e até 620px a 1. As quebras do CSS são escritas em `em` (960px = 60em), para quem aumenta a letra no navegador receber o arranjo de tela menor. O espaço vertical entre seções é clamp(44px, 6vw, 72px), sempre maior acima do título que abaixo. A abertura diz em poucas linhas curso, escola, foco e o que já foi publicado, e continua compacta (cerca de 540px) para que os projetos já despontem na primeira tela; no celular a foto fica ao lado da saudação.

## Elevation & Depth

Plano por padrão: a hierarquia vem do traço (linhas de tinta de 2px) e não de sombras. Sombra existe apenas em objetos "colados" na folha.

### Shadow Vocabulary

- **Foto colada** (`box-shadow: 0 18px 30px -16px rgba(20, 42, 133, 0.5)`): a foto presa com fita.
- **Folha impressa** (`box-shadow: 0 22px 36px -22px rgba(20, 42, 133, 0.55)`): o resumo do artigo preso com clipe.

### Named Rules

**The Taped-Only Rule.** Só o que está fisicamente colado, preso ou apoiado na folha (os notebooks) projeta sombra. Cartões e botões não flutuam.

## Shapes

Cantos pequenos e honestos de papelaria: carimbos (4px), ícones em ladrilho branco no tema escuro e escuro no claro (8px), botões (10px) abas de índice com cantos superiores de 12px e o seletor de idioma em cápsula (999px). A linha de tinta e os círculos do botão de chamada são traços à mão (geometria vetorial), nunca ilustrações. Nenhuma forma de máscara imita contornos orgânicos.

## Components

### Buttons

- **Shape:** cantos de 10px, altura mínima de 44px.
- **Primary:** fundo Tinta Esferográfica, texto branco, padding 8px 18px, peso 700.
- **Hover / Focus:** inverte para fundo Papel com texto azul (borda de 2px azul mantida); foco com contorno vermelho de 3px.
- **Secondary:** link sublinhado em azul, peso 700, altura de toque de 44px.
- **Chamada principal:** texto manuscrito vermelho dentro de um círculo vermelho traçado à mão, com respiro de 22px por 44px, que "se desenha" na abertura. Uma seta à mão balança três vezes e para. Ao apontar, focar ou tocar, a caneta dá uma segunda volta e a seta volta a balançar.

### Navigation

Abas de índice no topo da folha: inativas em Papel com borda fina e texto Grafite; a ativa em tinta cheia com texto branco (dois estados claros). O seletor PT/EN é um par de botões em cápsula com `aria-pressed`. No celular, as abas viram uma lista dentro do botão "Menu", que desce por cima da página com os itens em sequência enquanto os dois traços do ícone formam um X. A aba ativa se enche de tinta de baixo para cima, a cápsula do idioma desliza e o tema novo se espalha em círculo a partir do botão. Tudo dura até 0,65s e some com `prefers-reduced-motion`.

### Stamp

Carimbo vermelho em mono maiúscula, caixa de 2px, 4px de raio, girado -5°. Entra uma vez, de escala 1.7 a 1 com ease exponencial, quando a entrada chega à tela.

### Project Entry

Os 14 projetos ficam numa mesa redonda de papel quadriculado, vista da borda e 15 graus de cima (`js/mesa.js`). Há um lugar por projeto, em ângulos iguais. Ela acompanha a mão (dedo, mouse ou trackpad), segue no embalo ao ser solta e para com um projeto na frente, sem tranco; setas, Home/End, os botões e a lista de nomes também a giram, pelo lado mais curto. Com os 14 projetos ela dá a volta sem fim; filtrada, para no primeiro e no último. Notebook e blocos giram inteiros, no mesmo 3D do tampo. Os blocos ficam sempre à direita do notebook. Abaixo da borda vêm nome, carimbo, botões e texto do projeto da frente; o tamanho do notebook acompanha a altura da tela, para nome e botões aparecerem junto com ele. "Ver em lista" troca a mesa por uma grade; é também o que aparece sem JavaScript. O filtro por tecnologia vale para as duas formas, e cada projeto tem endereço próprio (`#pdfit`). Com `prefers-reduced-motion`, a troca é imediata.

Cada bloco (`.pile li`) é uma caixa em 3D no CSS, sem marca de brinquedo: um por tecnologia, com o logo (o que não tem logo vai em texto), e o do idioma no topo, em cores trocadas, com a bandeira e a sigla (a frase inteira fica para leitores de tela). A pilha cai bloco a bloco quando o projeto aparece.

### Snapshot (sobre mim, Algoritmo Físico, robótica e minicursos)

Foto em moldura branca presa por uma fita, girada -1,4°, com a legenda manuscrita dentro da moldura (dispensada em "Sobre mim"). No Algoritmo Físico, embaixo do texto. Em "Sobre mim", ao lado do texto no computador e abaixo dele até 940px. Em "Minicursos", ao lado da lista (abaixo dela até 620px); em "Robótica", ao lado do texto (abaixo dele até 960px).

### Laptop (projetos)

Notebook de cor sólida (azul-escuro, teclas quase pretas), igual nos dois temas; na lista em tema escuro, o corpo clareia para não sumir na folha. São duas peças em 3D no CSS: a base (`.deck`), com teclado, trackpad e espessura, e a tampa (`.lid`), que gira na dobradiça. Fechada, ela deita sobre a base e mostra a capa com o "D"; aberta, fica paralela à página, para a tela sair nítida. Cada notebook começa fechado, abre em 1 segundo quando a pessoa chega nele (na frente da mesa ou, na lista, quando entra na tela), com a tela acendendo (`--open`, de 0 a 1), e fica aberto pelo resto da visita. Com `prefers-reduced-motion`, abre sem animação; sem JavaScript, já vem aberto. Tocar no da frente leva ao site ou ao código; tocar num vizinho o traz para a frente. Quem usa teclado ou leitor de tela passa direto para o botão, que faz o mesmo.

As telas (`assets/previews/`, 960 × 558) são capturas do site ou do programa funcionando, com letra grande. A tampa segue a proporção da imagem, então nada é cortado. Refaça quando o projeto mudar.

Projeto com tema claro e escuro tem duas telas (`nome` e `nome-light`), e a do notebook acompanha o tema do site; os de terminal também. Projeto que só tem tema escuro fica com uma.

### Images

Fotos e prévias em JPEG XL, com cópia em JPG ou WebP para navegadores sem suporte, sempre dentro de `<picture>`. Todo texto alternativo tem versão em português e em inglês (`data-alt-pt`, `data-alt-en`).

### High contrast

No modo de alto contraste do sistema (`forced-colors`), as cores são as que a pessoa escolheu. Os logos mantêm o ladrilho escuro, porque vários são brancos, e a aba e o idioma ativos usam a cor de seleção do sistema.

### Print

O botão "Baixar resumo em PDF" baixa um arquivo pronto, porque a janela de impressão falha em parte dos navegadores do iPhone. Ele não é a página impressa: é uma folha própria de 2 páginas, escrita em `folha/pt.md` e `folha/en.md` e montada por `scripts/resumo.js`. As tecnologias vêm primeiro, com ícone, nome e nota, e os projetos logo depois, porque é o que um avaliador de RH procura antes.

Ao imprimir a própria página, a folha fica branca com tinta escura, em qualquer tema, e vira um documento de 3 páginas: uma foto só, os 14 projetos com o endereço escrito e, na última página, as tecnologias com a nota em número. Notebooks, blocos, robô em 3D, carimbos e logos ficam de fora.

### Icons and share image

O ícone é o "D" de Kalam em tinta com o sublinhado vermelho, sobre a folha escura; em 16 e 32px fica só a letra. No iOS e no Android entra a quadrícula. A imagem de compartilhamento (`assets/og.jpg`, 1200 × 630) repete a abertura do site: nome, sublinhado, foto colada e linha de tinta.

### 3D Robot (robótica)

Fecha a seção de conquistas, depois do texto do campeonato e das fotos, de ponta a ponta da tela. O chão é a própria folha, dobrada: um vinco no fundo, onde o quadriculado "deita" em perspectiva, e outro na frente, onde cada linha vertical chega no mesmo pixel da linha da seção seguinte, em qualquer altura da câmera (`js/robot.js` calcula isso a cada quadro). A folha começa vista um pouco de lado (45 no controle, que vai de -100 a 100). O chão (`--floor`) muda de cor de uma vez nos dois vincos. As paredes acima e abaixo dele (`--wall`) são mais escuras que ele, mais fortes no vinco, e somem em degradê: a de cima fica atrás da legenda, a de baixo é o começo da próxima seção. O chão tem um tamanho só: de qualquer altura que se olhe, os dois vincos ficam no mesmo lugar da folha. O robô anda por ele todo, até onde a vista de agora mostra dos lados, e passa rente às bordas sem que nenhuma ponta saia da tela. O controle "Posição da câmera" leva a câmera em volta dela, até cerca de 19 graus para cada lado no computador: a folha é vista de lado, com o canto mais perto maior e mais baixo, e o robô continua em pé. O degradê das paredes acompanha o vinco, e o texto do site não inclina. O robô e a sombra têm uma câmera própria, apontada para ele: com a do chão, ele sairia achatado perto das bordas. A linha de tinta segue riscada no chão, por baixo do robô, em `--floor-ink`. Não tem botão: quando aparece na tela, monta-se sozinho em 2,5 segundos (corpo de baixo para cima, cabos, sensor e, por fim, as rodas pelos lados), uma vez por visita, e sai fazendo manobras prontas em ordem sorteada (volta completa para cada lado, giros de 30, 45, 60, 90, 180 e 360 graus para cada lado, ir para a frente e dar ré), sempre dentro da parte visível do chão. Arrastar ou usar as setas para os lados gira o robô, com o chão parado; para cima e para baixo, muda a altura da câmera (no celular, só depois de um leve giro para o lado, no mesmo gesto ou nos seguintes, até o robô voltar a andar; fora disso, e no limite da altura, a vertical rola a página), e faz o robô frear; ele volta a andar 2,5 segundos depois da última interação. Com `prefers-reduced-motion`, já vem montado e fica parado. O modelo (`assets/robo.glb`, cerca de 550 KB) é montado com peças da biblioteca LDraw, sob CC BY 4.0: o crédito na legenda e no README não pode sair. A biblioteca 3D e o modelo só são baixados perto da seção. Sem WebGL, ficam o texto e as fotos.

No controle da câmera, a bolinha anda livre e só gruda no centro, que tem uma marca e puxa a partir de 8% de cada lado. Pelo teclado, ela anda de 1 em 1. Enquanto alguém mexe, um balão mostra de 0 a 100% e o lado; é a posição no controle, não um ângulo.

Acima do palco, sob a legenda, o visitante escolhe entre os dois modos do campeonato. A cápsula cheia desliza de um para o outro. **Autônomo** (padrão): o robô anda sozinho. **Controlado** (padrão para quem pede menos movimento): o robô só anda enquanto alguém segura um dos quatro botões, as setas ou WASD, e freia antes da borda. Esquerda vira no sentido anti-horário e direita, no horário; de ré, os lados se invertem. Os dois botões de virar têm setas curvas com o sentido do giro, que se invertem junto na ré. Ao entrar no controlado, eles saem de trás do botão do meio para os lados; ao sair, voltam para ele. O botão do meio, entre os de andar e os de virar, aparece nos dois modos e traz o robô dirigindo de volta ao centro e o vira para quem olha; sem animação, ele já aparece lá. A barra de espaço troca de modo quando o foco está no robô; fora dele, rola a página. Os botões de andar ficam à esquerda e os de virar à direita, um polegar para cada, sobre a parede do palco. Todo botão só de ícone tem o nome da ação para leitores de tela.

### Printed Page (artigos)

Folha presa por um clipe cinza, reta e na largura da coluna, com o texto à esquerda e o gráfico à direita (empilhados até 960px), com carimbo "Publicado" e um desenho em linhas de tinta sobre o tema: blocos com marcadores que viram linhas de código, ou o gráfico de movimento em plano inclinado. Uma folha por artigo, do mais recente para o mais antigo.

### Tech Tile

Gráfico de barras de blocos, uma lista por área: logo, nome, projetos, barra de 1 a 5 blocos e a nota em número (autoavaliação). Os blocos que faltam ficam só no contorno. No celular, cada linha empilha nome, barra e projetos. A barra se monta quando aparece e pula sob o ponteiro. Tocar na tecnologia abre, ali mesmo, os links dos projetos dela. Ícones ficam sobre ladrilhos escuros de 30px (8px de raio), porque vários são brancos e somem no papel.

## Do's and Don'ts

### Do:

- **Do** manter uma só tinta azul (#1d3fbf) para escrever e uma só caneta vermelha (#c81e32) para corrigir e carimbar.
- **Do** desenhar a quadrícula só como papel de fundo da folha (28px e 140px).
- **Do** usar a linha de tinta contínua para ligar novas seções e carimbar apenas fatos verificáveis.
- **Do** manter títulos em Kalam Bold e texto corrido em Atkinson Hyperlegible Next, com 4.5:1 de contraste ou mais.
- **Do** respeitar `prefers-reduced-motion`: tudo visível e parado, linha de tinta completa.

### Don't:

- **Don't** voltar ao visual de template de desenvolvedor com grade de cards iguais.
- **Don't** usar emoji ou glifos como ícones.
- **Don't** colocar sombra em cartões ou botões; só em objetos colados.
- **Don't** usar easing com repique; a entrada dos carimbos usa ease-out exponencial.
- **Don't** criar carimbos de identidade ou notas inventadas.
