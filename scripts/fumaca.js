// Teste de fumaça: abre o site num navegador de verdade e confere o básico.
// Uso: node scripts/fumaca.js [pasta]   (no GitHub, usa o Chrome já instalado)

import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { chromium } from 'playwright-core'

const root = process.argv[2] || '.'
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.jxl': 'image/jxl',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
}
const server = createServer((request, response) => {
  const path = normalize(new URL(request.url, 'http://x').pathname)
  const file = join(root, path === '/' ? 'index.html' : path)
  if (!existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404).end()
    return
  }
  response.setHeader('Content-Type', types[extname(file)] || '')
  createReadStream(file).pipe(response)
})
await new Promise((resolve) => server.listen(0, resolve))
const address = `http://localhost:${server.address().port}/`

const problems = []

const browser = await chromium.launch({
  channel: process.env.CI ? 'chrome' : undefined,
  executablePath: process.env.CHROME_PATH,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']
})
for (const width of [320, 390, 768, 1280, 1920]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } })
  const expect = (ok, what) => {
    if (!ok) problems.push(`${width} px: ${what}`)
  }
  page.on('pageerror', (error) => expect(false, `erro de JS: ${error.message}`))
  page.on('response', (answer) =>
    expect(answer.status() < 400, `não carregou: ${answer.url()}`)
  )
  await page.goto(address, { waitUntil: 'load' })
  for (const language of ['en', 'pt']) {
    await page.click(`[data-language=${language}]`)
    const pdf = await page.request.get(
      await page.$eval('#savePdf', (link) => link.href)
    )
    expect(
      pdf.ok() && (await pdf.body()).subarray(0, 4).toString() === '%PDF',
      `o PDF não abre: ${pdf.url()}`
    )
    const sideways = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    expect(sideways <= 0, `rolagem para o lado em ${language}`)
    const lang = await page.getAttribute('html', 'lang')
    expect(lang.startsWith(language), `idioma ${lang} em vez de ${language}`)
  }
  await page.click('#themeButton')
  await page.waitForTimeout(800)
  const theme = await page.getAttribute('html', 'data-theme')
  expect(theme === 'light', 'o botão de tema não mudou o tema')
  const dark = await page.$$eval('picture[data-themed] img', (images) =>
    images.filter((image) => !image.src.includes('-light.')).map((i) => i.src)
  )
  expect(!dark.length, `telas que não seguiram o tema claro: ${dark}`)
  const missing = await page.$$eval(
    'picture[data-themed]',
    async (pictures) => {
      const files = pictures.flatMap((picture) => [
        picture.querySelector('source').srcset,
        picture.querySelector('img').src
      ])
      const answers = await Promise.all(files.map((file) => fetch(file)))
      return files.filter((_, i) => !answers[i].ok)
    }
  )
  expect(!missing.length, `telas claras que não existem: ${missing}`)
  // mesa dos projetos: quinze lugares, seta, filtro, lista e link direto
  const front = () =>
    page.$eval(
      '.steer .pick',
      (box) =>
        `${box.querySelector('#projectSeat').textContent} ${box.querySelector('select').selectedOptions[0].text}`
    )
  const seats = (await page.$$('.entry:not(.off)')).length
  expect(seats === 15, `${seats} projetos na mesa`)
  await page.click('.step.next')
  await page.waitForTimeout(1200)
  expect(/^2\/15 /.test(await front()), `a seta parou em ${await front()}`)
  const text = page.locator('.entry:nth-child(2) .button')
  const box = await text.boundingBox()
  expect(
    box.x >= 0 && box.x + box.width <= width,
    'o projeto da frente está fora da tela'
  )
  // o notebook abre quando se chega nele e continua aberto
  await page.$eval('#table', (table) =>
    table.scrollIntoView({ behavior: 'instant' })
  )
  await page.waitForTimeout(1500)
  const lid = (id) =>
    page.$eval(`#${id} .laptop`, (it) => it.style.getPropertyValue('--open'))
  expect((await lid('pyletree')) === '1.000', 'o notebook da frente não abriu')
  expect((await lid('bisca')) === '0.000', 'um notebook abriu antes da hora')
  // a mesa inteira dá a volta: antes do primeiro vem o último
  await page.click('.step.prev')
  await page.click('.step.prev')
  await page.waitForTimeout(1500)
  expect(/^15\/15 /.test(await front()), `a volta parou em ${await front()}`)
  await page.click('.step.next')
  await page.click('.step.next')
  await page.waitForTimeout(1500)
  // cinco setas seguidas andam cinco lugares
  await page.focus('.entries')
  for (let i = 0; i < 5; i += 1) await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(1500)
  expect(
    /^7\/15 /.test(await front()),
    `cinco setas pararam em ${await front()}`
  )
  expect((await lid('pyletree')) === '1.000', 'o notebook fechou de novo')
  await page.selectOption('#techFilter', { label: 'React (1)' })
  await page.waitForTimeout(300)
  expect(/^1\/1 /.test(await front()), `com o filtro ficou ${await front()}`)
  expect(
    /[?&]tech=react\b/.test(page.url()),
    'o filtro não foi para o endereço'
  )
  await page.click('#listButton')
  await page.selectOption('#techFilter', '')
  expect(await page.isVisible('#minicurso-fastapi h3'), 'a lista não abriu')
  await page.click('#listButton')
  // com muitos ou poucos blocos, todos os notebooks ficam na mesma linha
  const rows = await page.$$eval('.entry .laptop', (laptops) => [
    ...new Set(laptops.map((laptop) => laptop.offsetTop))
  ])
  expect(rows.length === 1, `notebooks em alturas diferentes: ${rows}`)
  // no gráfico das tecnologias, a barra não cobre o nome nem os projetos
  const covered = await page.$$eval('.tech li', (items) =>
    items
      .filter((item) => {
        const bar = item.querySelector('.bar').getBoundingClientRect()
        return [...item.querySelectorAll('strong, small')].some((text) => {
          const box = text.getBoundingClientRect()
          return (
            box.left < bar.right - 1 &&
            bar.left < box.right - 1 &&
            box.top < bar.bottom - 1 &&
            bar.top < box.bottom - 1
          )
        })
      })
      .map((item) => item.querySelector('strong').textContent)
  )
  expect(!covered.length, `a barra cobre: ${covered.join(', ')}`)
  const chip = page.locator('.tech li[data-uses] >> nth=0')
  await chip.locator('button').click()
  await chip.locator('.uses a >> nth=1').click()
  await page.waitForTimeout(300)
  expect(/PyleTree/.test(await front()), 'o link da tecnologia não abriu')
  await page.locator('.stage').scrollIntoViewIfNeeded()
  // 300 é a largura de um canvas em que ninguém desenhou
  await page.waitForFunction(
    () => document.querySelector('.stage canvas').width !== 300,
    null,
    { timeout: 20000 }
  )
  expect(await page.locator('.stage').isVisible(), 'o robô não apareceu')
  await page.locator('[data-mode="drive"]').click()
  expect(
    (await page.locator('[data-drive]:visible').count()) === 4,
    'os botões de dirigir o robô não apareceram'
  )
  // o clique rola a página com animação: espera ela parar antes do próximo pulo
  await page.waitForFunction(
    () => {
      const same = window.lastScroll === scrollY
      window.lastScroll = scrollY
      return same
    },
    null,
    { polling: 200 }
  )
  await page.evaluate(() => window.scrollTo({ top: 1e6, behavior: 'instant' }))
  await page.waitForTimeout(500)
  const tab = await page.getAttribute('.tab[aria-current]', 'href')
  expect(tab === '#contact', `no fim da página a aba marcada é ${tab}`)
  await page.close()
}
// o resumo: tecnologias antes dos projetos, ícones carregados e nada para o lado
for (const sheet of ['resumo.html', 'resumo-en.html']) {
  const page = await browser.newPage({ viewport: { width: 320, height: 900 } })
  await page.goto(address + sheet, { waitUntil: 'load' })
  const { sideways, broken, first } = await page.evaluate(() => ({
    sideways: document.documentElement.scrollWidth - window.innerWidth,
    broken: [...document.images].filter((it) => !it.naturalWidth).length,
    first: document.querySelectorAll('section:first-of-type .tech img').length
  }))
  if (sideways > 0) problems.push(`${sheet}: rolagem para o lado`)
  if (broken) problems.push(`${sheet}: ${broken} imagens não carregaram`)
  if (first < 20) problems.push(`${sheet}: as tecnologias não vêm primeiro`)
  await page.close()
}
await browser.close()
server.close()

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('teste de fumaça: tudo certo')
