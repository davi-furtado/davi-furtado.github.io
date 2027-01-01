// Monta o resumo em formato de folha a partir de folha/pt.md e folha/en.md.
// No Markdown, `Python` entre crases vira o ícone e o nome da tecnologia. O
// ícone e a nota saem do index.html, para o resumo nunca discordar do site.
// Uso: node scripts/resumo.js [pasta]
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Marked } from 'marked'

export const summaries = {
  pt: {
    page: 'resumo.html',
    pdf: 'davi-furtado.pdf',
    lang: 'pt-BR',
    title: 'Davi Furtado | Resumo',
    back: 'Ver o portfólio completo',
    home: './',
    other: 'English',
    download: 'Baixar em PDF'
  },
  en: {
    page: 'resumo-en.html',
    pdf: 'davi-furtado-en.pdf',
    lang: 'en',
    title: 'Davi Furtado | Summary',
    back: 'See the full portfolio',
    home: './?lang=en',
    other: 'Português',
    download: 'Download as PDF'
  }
}

// nome da tecnologia, nos dois idiomas -> ícone e nota que estão no site
function technologies() {
  const html = readFileSync('index.html', 'utf8')
  const found = new Map()
  const section = html.slice(html.indexOf('id="skills"'))
  for (const [item] of section.matchAll(/<li[\s>][\s\S]*?<\/li>/g)) {
    const name = item.match(/<strong[^>]*>\s*([^<]+?)\s*</)?.[1]
    const english = item.match(/<strong[^>]*data-en="([^"]+)"/)?.[1]
    const tool = item.match(/<span>([^<]+)<\/span>/)?.[1]
    const icon = item.match(/src="([^"]+)"/)?.[1]
    const grade = item.match(/<b>(\d\/5)<\/b>/)?.[1]
    for (const key of [name, english, tool])
      if (key) found.set(key, { icon, grade })
  }
  return found
}

// o que cada nota quer dizer, com as palavras do site
function meanings(language) {
  const html = readFileSync('index.html', 'utf8')
  const key = html.match(/<ul class="key">[\s\S]*?<\/ul>/)?.[0] ?? ''
  const found = [
    ...key.matchAll(
      new RegExp(`<b>(\\d)</b>[\\s\\S]*?data-${language}="([^"]+)"`, 'g')
    )
  ]
  if (found.length !== 5) throw new Error('index.html: legenda das notas mudou')
  return found
    .map(([, grade, text]) => `<li>${stars(grade)} ${text}</li>`)
    .join('')
}

// as estrelas à vista e a nota em texto, para leitor de tela e busca
const stars = (grade) =>
  `<span class="stars" aria-hidden="true">${[1, 2, 3, 4, 5]
    .map(
      (it) =>
        `<svg viewBox="0 0 24 24"${it > grade ? ' class="off"' : ''}><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8l-6.2 3.3L7 14.2l-5-4.9 6.9-1z"/></svg>`
    )
    .join('')}</span><small>${grade}/5</small>`

function render(language, known) {
  const source = `folha/${language}.md`
  const text = summaries[language]
  let graded = false
  let explained = false

  const technology = (name) => {
    const file = `assets/icons/${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.svg`
    const { icon, grade } = known.get(name) ?? {}
    const dark = icon ?? (existsSync(file) ? file : undefined)
    // a folha é branca: os ícones brancos têm uma versão escura
    const light = dark?.replace('.svg', '-light.svg')
    const image = light && existsSync(light) ? light : dark
    if (!image && !known.has(name))
      throw new Error(`${source}: tecnologia sem ícone no site: ${name}`)
    return `<span class="tech">${image ? `<img src="${image}" alt="">` : `<b aria-hidden="true">${name.slice(0, 3)}</b>`}${name}${graded && grade ? ` ${stars(grade[0])}` : ''}</span>`
  }

  const marked = new Marked({
    renderer: {
      codespan: ({ text: name }) => technology(name),
      paragraph({ tokens }) {
        const only = tokens.every(
          ({ type, raw }) => type === 'codespan' || !raw.trim()
        )
        return `<p${only ? ' class="techs"' : ''}>${this.parser.parseInline(tokens)}</p>\n`
      }
    }
  })

  // cada "##" vira uma seção, e cada "###", um projeto, com o endereço escrito
  let section = 0
  let project = false
  let body = `<header><div>`
  for (const token of marked.lexer(readFileSync(source, 'utf8'))) {
    if (token.type === 'heading' && token.depth > 1) {
      if (project) body += '</article>'
      project = token.depth === 3
      if (token.depth === 2) {
        body += section
          ? '</section>'
          : '</div><img src="assets/me.jpg" alt="" width="104" height="104"></header>'
        body += '<section>'
        section += 1
        graded = section === 1
      } else body += '<article>'
    }
    body += marked.parser([token])
    // a primeira frase das tecnologias apresenta as notas
    if (graded && token.type === 'paragraph' && !explained) {
      body += `<ul class="key">${meanings(language)}</ul>`
      explained = true
    }
    if (token.type === 'heading' && token.depth === 3) {
      const { href } = token.tokens[0]
      body += `<a class="address" href="${href}" tabindex="-1" aria-hidden="true">${href.replace(/^https:\/\/|\/$/g, '')}</a>`
    }
  }
  body += '</section>'

  const other = summaries[language === 'pt' ? 'en' : 'pt']
  return `<!doctype html>
<html lang="${text.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${text.title}</title>
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<style>
${readFileSync('folha/folha.css', 'utf8')}</style>
</head>
<body>
<nav class="bar"><a href="${text.home}">${text.back}</a><a href="${other.page}" lang="${other.lang}">${text.other}</a><a class="download" href="${text.pdf}" download>${text.download}</a></nav>
<main>
${body}
</main>
</body>
</html>
`
}

export function buildSummaries(root) {
  const known = technologies()
  for (const language of Object.keys(summaries))
    writeFileSync(join(root, summaries[language].page), render(language, known))
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildSummaries(process.argv[2] || '.')
  console.log('resumo pronto: resumo.html e resumo-en.html')
}
