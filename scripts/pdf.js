// Monta o resumo (scripts/resumo.js) e o salva em PDF, nos dois idiomas.
// Uso: node scripts/pdf.js [pasta]   (no GitHub, usa o Chrome já instalado)

import { existsSync, statSync } from 'node:fs'
import { join, normalize } from 'node:path'
import { chromium } from 'playwright-core'
import { buildSummaries, summaries } from './resumo.js'

const root = process.argv[2] || '.'
// o endereço de verdade: os links dentro do PDF precisam funcionar fora daqui
const address = 'https://davi-furtado.github.io/'
buildSummaries(root)

const browser = await chromium.launch({
  channel: process.env.CI ? 'chrome' : undefined,
  executablePath: process.env.CHROME_PATH
})
for (const { page: sheet, pdf } of Object.values(summaries)) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  await page.route('**/*', (route) => {
    const { origin, pathname } = new URL(route.request().url())
    const file = join(
      root,
      normalize(pathname === '/' ? 'index.html' : pathname)
    )
    const ours = `${origin}/` === address
    if (!ours || !existsSync(file) || !statSync(file).isFile())
      return route.fulfill({ status: 404 })
    return route.fulfill({ path: file })
  })
  await page.goto(`${address}${sheet}`, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  await page.pdf({
    path: join(root, pdf),
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
    outline: true
  })
  await page.close()
}
await browser.close()
console.log(
  `PDF pronto: ${Object.values(summaries)
    .map(({ pdf }) => pdf)
    .join(' e ')}`
)
