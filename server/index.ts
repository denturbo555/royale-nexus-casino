import express from 'express'
import path from 'node:path'
import fs from 'node:fs'
import crypto from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { walletStore } from './walletStore.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST_DIR = path.join(ROOT, 'dist')
const PUBLIC_DIR = path.join(ROOT, 'public')

interface SlotEngineModule {
  mulberry32: (seed: number) => () => number
  playRound: (rng: () => number) => { totalWin: number; bonus?: unknown }
}

const engineCache = new Map<string, SlotEngineModule>()

async function loadSlotEngine(slug: string): Promise<SlotEngineModule> {
  const safeSlug = slug.replace(/[^a-z0-9-]/g, '')
  const cached = engineCache.get(safeSlug)
  if (cached) return cached
  const entry = path.join(__dirname, 'engines', safeSlug, 'index.ts')
  if (!fs.existsSync(entry)) {
    throw new Error(`Unknown slot engine: ${safeSlug}`)
  }
  const mod = (await import(pathToFileURL(entry).href)) as SlotEngineModule
  engineCache.set(safeSlug, mod)
  return mod
}

const app = express()
app.use(express.json({ limit: '1mb' }))

// Unified wallet & history API
app.get('/api/wallet', (_req, res) => {
  res.json(walletStore.getSnapshot())
})

app.post('/api/wallet/refill', (req, res) => {
  const amountCents = typeof req.body?.amountCents === 'number' ? req.body.amountCents : 100_000
  res.json(walletStore.refill(amountCents))
})

app.post('/api/wallet/bet', (req, res) => {
  try {
    const { game, betCents, winCents, note } = req.body ?? {}
    if (typeof game !== 'string' || typeof betCents !== 'number' || typeof winCents !== 'number') {
      res.status(400).json({ error: 'Invalid bet payload' })
      return
    }
    res.json(walletStore.recordArcadeBet(game, betCents, winCents, note))
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Bet failed' })
  }
})

app.post('/api/wallet/sync-roulette', (req, res) => {
  const { balanceCents, betCents, winCents, note } = req.body ?? {}
  if (typeof balanceCents !== 'number') {
    res.status(400).json({ error: 'Invalid balanceCents' })
    return
  }
  res.json(walletStore.syncRouletteBalance(balanceCents, betCents, winCents, note))
})

app.post('/api/provably-fair/verify', (req, res) => {
  const clientSeed = String(req.body?.clientSeed ?? 'royale-nexus-client')
  const nonce = Number(req.body?.nonce ?? 1)
  const customServerSeed = req.body?.serverSeed ? String(req.body.serverSeed) : undefined
  res.json(walletStore.verifyProvablyFair(clientSeed, nonce, customServerSeed))
})

// Z1000k REAL-mode Slot Protocol (/api/game/session, /api/game/spin, /api/game/deliver)
app.get('/api/game/session', (req, res) => {
  const game = String(req.query.game ?? '')
  res.json({
    balanceCents: walletStore.getBalanceCents(),
    pending: walletStore.getPending(game),
  })
})

app.post('/api/game/spin', async (req, res) => {
  try {
    const { game, key, betCents } = req.body ?? {}
    if (typeof game !== 'string' || typeof key !== 'string' || typeof betCents !== 'number') {
      res.status(400).json({ ok: false, error: 'Некорректный запрос спина.' })
      return
    }

    const replay = walletStore.getProcessedKey(key)
    if (replay) {
      res.json({ ...(replay as Record<string, unknown>), replay: true })
      return
    }

    const pending = walletStore.getPending(game)
    if (pending) {
      res.status(409).json({
        ok: false,
        error: 'Сначала завершите активный бонус-раунд.',
        balanceCents: walletStore.getBalanceCents(),
        pending,
      })
      return
    }

    const engine = await loadSlotEngine(game)
    const seed = crypto.randomBytes(4).readUInt32LE(0)
    const rng = engine.mulberry32(seed)
    const round = engine.playRound(rng)
    const winCents = Math.round(round.totalWin * betCents)
    const held = Boolean(round.bonus)

    const result = walletStore.startSlotRound({
      key,
      game,
      betCents: Math.round(betCents),
      winCents,
      round,
      held,
    })
    res.json(result)
  } catch (err) {
    res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Ошибка спина.',
      balanceCents: walletStore.getBalanceCents(),
    })
  }
})

app.post('/api/game/deliver', (req, res) => {
  const { game, roundId } = req.body ?? {}
  if (typeof game !== 'string' || typeof roundId !== 'string') {
    res.status(400).json({ ok: false, error: 'Некорректный запрос deliver.' })
    return
  }
  const balanceCents = walletStore.deliverSlotRound(game, roundId)
  res.json({ ok: true, balanceCents })
})

// Serve /play/* and /assets/* from public/
app.use('/play', express.static(path.join(PUBLIC_DIR, 'play')))
app.use('/assets', express.static(path.join(PUBLIC_DIR, 'assets')))

// Serve built React app in production
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR))
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'))
  })
}

const PORT = Number(process.env.PORT ?? 3000)
app.listen(PORT, '127.0.0.1', () => {
  console.log(`ROYALE NEXUS Unified Casino running at http://127.0.0.1:${PORT}`)
})
