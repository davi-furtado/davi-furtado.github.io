// Confere o site sem abrir o navegador: arquivos citados, ids, âncoras e
// traduções. Uso: node scripts/verificar.js

import { existsSync, readFileSync } from 'node:fs'

const html = readFileSync('index.html', 'utf8')
const css = readFileSync('css/style.css', 'utf8')
const manifest = JSON.parse(readFileSync('site.webmanifest', 'utf8'))
const problems = []
const attribute = (name) =>
  [...html.matchAll(new RegExp(`\\s${name}="([^"]*)"`, 'g'))].map((m) => m[1])
const tidy = (text) => text.replace(/&nbsp;|\s+/g, ' ').trim()

// todo arquivo citado existe
const cited = new Set(
  [
    ...attribute('src'),
    ...attribute('href'),
    ...attribute('srcset').flatMap((list) =>
      list.split(',').map((item) => item.trim().split(' ')[0])
    ),
    ...manifest.icons.map(({ src }) => src.replace(/^\//, '')),
    ...[...css.matchAll(/url\(['"]?([^'")]+)/g)].map(([, path]) =>
      path.replace('../', '')
    )
  ]
    .filter((path) => path && !/^(https?:|mailto:|data:|#)/.test(path))
    // gerado na publicação, por scripts/pdf.js
    .filter((path) => path !== 'davi-furtado.pdf')
    .map((path) => path.split('?')[0])
)
cited.forEach((path) => {
  if (!existsSync(path)) problems.push(`arquivo citado não existe: ${path}`)
})

// ícone com versão para fundo claro (nome-light.svg) troca com o tema em todo
// lugar: o HTML cita a clara, com data-themed
for (const [, path, themed] of html.matchAll(
  /src="(assets\/icons\/[^"]+?)\.svg"(\s+data-themed)?/g
)) {
  const base = path.replace(/-light$/, '')
  const pair = existsSync(`${base}.svg`) && existsSync(`${base}-light.svg`)
  if (pair ? path === base || !themed : themed)
    problems.push(`ícone que não troca com o tema: ${path}.svg`)
}

// filtro e máscara saem borrados no PDF
for (const path of new Set(attribute('src')))
  if (/icons\/.+\.svg$/.test(path) && existsSync(path))
    if (/<(filter|mask)\b/.test(readFileSync(path, 'utf8')))
      problems.push(`ícone com filtro ou máscara: ${path}`)

// ids únicos, e toda âncora ou referência aponta para um deles
const ids = attribute('id')
ids
  .filter((id, index) => ids.indexOf(id) !== index)
  .forEach((id) => problems.push(`id repetido: ${id}`))
const targets = [
  ...attribute('href')
    .filter((href) => /^#./.test(href))
    .map((href) => href.slice(1)),
  ...['aria-labelledby', 'aria-controls', 'aria-describedby']
    .flatMap(attribute)
    .flatMap((list) => list.split(' '))
]
targets
  .filter((id) => !ids.includes(id))
  .forEach((id) => problems.push(`referência a um id que não existe: ${id}`))

// toda tecnologia aponta para projetos que existem
const projects = attribute('data-project')
attribute('data-uses')
  .flatMap((list) => list.split(' '))
  .filter((name) => !projects.includes(name))
  .forEach((name) => problems.push(`projeto que não existe: ${name}`))

// todo texto tem os dois idiomas, e a cópia em português é igual ao conteúdo
for (const [, attributes, content] of html.matchAll(
  /<\w+((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>([^<]*)/g
)) {
  const read = (name) =>
    attributes.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
  for (const kind of ['', 'alt-', 'label-']) {
    const pt = read(`data-${kind}pt`)
    const en = read(`data-${kind}en`)
    if (Boolean(pt) !== Boolean(en))
      problems.push(`falta um dos idiomas: ${pt || en}`)
  }
  const pt = read('data-pt')
  if (pt && tidy(pt) !== tidy(content))
    problems.push(`data-pt diferente do texto: ${tidy(content)}`)
  const alt = read('data-alt-pt')
  if (alt && alt !== read('alt')) problems.push(`data-alt-pt diferente: ${alt}`)
  if (read('target') === '_blank' && !/noopener/.test(read('rel') || ''))
    problems.push(`link sem rel="noopener": ${read('href')}`)
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log(`tudo certo: ${cited.size} arquivos e ${ids.length} ids`)
