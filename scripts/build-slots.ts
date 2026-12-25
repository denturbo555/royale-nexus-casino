import { build } from 'vite'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const unifiedRoot = path.resolve(__dirname, '..')
const zRoot = path.resolve(unifiedRoot, '01_Slots', 'Z1000k-open-source-slots')
const outRoot = process.env.SLOTS_OUT_DIR
  ? path.resolve(unifiedRoot, process.env.SLOTS_OUT_DIR)
  : path.join(unifiedRoot, 'public', 'play')
const siteBase = (process.env.SITE_BASE ?? '/').replace(/\/?$/, '/')

const SLOTS = [
  'bumper-crop',
  'discovery-voyage',
  'fairytale',
  'golden-papyrus',
  'house-of-ra',
  'nitro-hot',
  'pearl-reef',
  'samurai',
  'scorching-hot',
  'stellar-sevens',
  'the-dynasty',
  'tropic-escape',
]

async function main() {
  for (const slug of SLOTS) {
    const slotRoot = path.join(zRoot, slug)
    const outDir = path.join(outRoot, slug)
    if (!fs.existsSync(slotRoot)) {
      console.warn(`Missing slot directory: ${slotRoot}`)
      continue
    }
    console.log(`Building Z1000k slot: ${slug} -> ${outDir}`)
    await build({
      root: slotRoot,
      base: `${siteBase}play/${slug}/`,
      configFile: false,
      resolve: {
        alias: [
          {
            find: /^pixi\.js\/unsafe-eval$/,
            replacement: path.join(unifiedRoot, 'node_modules', 'pixi.js', 'lib', 'unsafe-eval', 'init.mjs'),
          },
          {
            find: /^pixi\.js$/,
            replacement: path.join(unifiedRoot, 'node_modules', 'pixi.js', 'lib', 'index.mjs'),
          },
        ],
      },
      build: {
        outDir,
        emptyOutDir: true,
        target: 'es2022',
      },
      logLevel: 'warn',
    })
  }
  console.log('All 12 Z1000k slots built successfully!')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
