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
- layout responsivo.

## Tecnologias usadas

- HTML5
- CSS3
- JavaScript
- Bootstrap

## Como executar

Como este é um site estático, não é necessário instalar dependências. O Bootstrap é mantido localmente em `css/bootstrap.min.css` e `js/bootstrap.bundle.min.js`. Abra o arquivo `index.html` no navegador ou inicie um servidor local na pasta do projeto:

```bash
python -m http.server
```

> [!TIP]
> Caso você use o **VS Code**, é possível rodar o site localmente com a extensão **Live Server**

Depois, acesse `http://localhost:8000`.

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
