import { mkdir } from 'node:fs/promises'
import { build } from 'esbuild'

// junta em src/js/three.js só as partes do three.js usadas pelo robô
await mkdir('src/js', { recursive: true })
await build({
  entryPoints: ['scripts/three.js'],
  outfile: 'src/js/three.js',
  bundle: true,
  format: 'esm',
  minify: true,
  legalComments: 'eof'
})
