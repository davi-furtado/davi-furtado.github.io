# Meu Portfólio

Site pessoal e portfólio.

## Sobre o projeto

O site apresenta:

- informações sobre mim;
- tecnologias e ferramentas estudadas;
- projetos desenvolvidos;
- contato e link para o GitHub;
- artigos publicados no Latinoware 2026 e no SBC-EB 2026;
- conquistas em olimpíadas e robótica e minicursos ministrados;
- modo escuro por padrão, com opção de modo claro;
- suporte aos idiomas português e inglês;
- prévias em notebook dos projetos que estão no ar;
- modelo 3D do robô da equipe MOTORHEAD;
- layout responsivo, com versão compacta para impressão ou PDF.

## Tecnologias usadas

- HTML5
- CSS3
- JavaScript
- three.js, só no robô em 3D

## Como executar

Com o Node.js instalado, baixe as dependências. O comando também prepara o three.js na pasta `src/`:

```bash
npm install
```

Depois, inicie um servidor local na pasta do projeto. O robô em 3D não abre com o arquivo aberto direto no navegador:

```bash
python -m http.server
```

> [!TIP]
> Caso você use o **VS Code**, é possível rodar o site localmente com a extensão **Live Server**

Por fim, acesse `http://localhost:8000`.

## Imagens

As fotos e as prévias ficam em **JPEG XL** (`.jxl`), com uma cópia em JPG ou WebP ao lado para os navegadores que ainda não abrem o formato. O elemento `<picture>` escolhe qual usar. Para acrescentar uma imagem, gere o `.jxl` com o `cjxl`, do [libjxl](https://github.com/libjxl/libjxl), e guarde os dois arquivos com o mesmo nome:

```bash
cjxl foto.jpg foto.jxl
```

A imagem de compartilhamento (`assets/og.jpg`) e os ícones continuam em JPG e PNG, porque as redes sociais e os sistemas não leem JPEG XL.

## Publicação

O merge na `main` publica o site no GitHub Pages. A publicação acrescenta a versão do commit aos endereços de CSS e JS (`?v=...`), para o navegador não misturar arquivos novos com antigos guardados.

## Estrutura

```text
./
├── assets/     # Imagens, ícones, bandeiras e fontes
├── css/        # Folhas de estilo
├── js/         # Scripts de interação e troca de idioma
├── index.html
├── LICENSE
└── README.md
```

## Licença

Este projeto está disponível sob a licença _MIT_. Consulte o arquivo [LICENSE](LICENSE) para mais detalhes.
