import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.resolve(__dirname, 'data')
const WALLET_FILE = path.join(DATA_DIR, 'wallet.json')

export interface BetRecord {
  id: string
  ts: number
  game: string
  betCents: number
  winCents: number
  netCents: number
  note?: string
}

export interface PendingSlotRound {
  roundId: string
  game: string
  play: string
  betCents: number
  costCents: number
  winCents: number
  round: unknown
}

export interface WalletState {
  balanceCents: number
  totalWageredCents: number
  totalWonCents: number
  vipXp: number
  serverSeed: string
  nonce: number
  history: BetRecord[]
  pendingByGame: Record<string, PendingSlotRound | null>
  processedKeys: Record<string, unknown>
}

const DEFAULT_STATE = (): WalletState => ({
  balanceCents: 100_000, // 1,000.00 credits
  totalWageredCents: 0,
  totalWonCents: 0,
  vipXp: 0,
  serverSeed: crypto.randomBytes(32).toString('hex'),
  nonce: 0,
  history: [],
  pendingByGame: {},
  processedKeys: {},
})

class WalletStore {
  private state: WalletState

  constructor() {
    fs.mkdirSync(DATA_DIR, { recursive: true })
    if (fs.existsSync(WALLET_FILE)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(WALLET_FILE, 'utf8')) as Partial<WalletState>
        this.state = { ...DEFAULT_STATE(), ...parsed }
      } catch {
        this.state = DEFAULT_STATE()
      }
    } else {
      this.state = DEFAULT_STATE()
      this.save()
    }
  }

  private save() {
    // Keep processedKeys bounded to last 200 keys
    const keys = Object.keys(this.state.processedKeys)
    if (keys.length > 200) {
      const next: Record<string, unknown> = {}
      for (const k of keys.slice(-200)) next[k] = this.state.processedKeys[k]
      this.state.processedKeys = next
    }
    this.state.history = this.state.history.slice(0, 60)
    fs.writeFileSync(WALLET_FILE, JSON.stringify(this.state, null, 2), 'utf8')
  }

  getSnapshot() {
    return {
      balanceCents: this.state.balanceCents,
      totalWageredCents: this.state.totalWageredCents,
      totalWonCents: this.state.totalWonCents,
      vipXp: this.state.vipXp,
      serverSeedHash: crypto.createHash('sha256').update(this.state.serverSeed).digest('hex'),
      nonce: this.state.nonce,
      history: this.state.history,
    }
  }

  getBalanceCents(): number {
    return this.state.balanceCents
  }

  getPending(game: string): PendingSlotRound | null {
    return this.state.pendingByGame[game] ?? null
  }

  getProcessedKey(key: string): unknown {
    return this.state.processedKeys[key]
  }

  refill(amountCents = 100_000) {
    this.state.balanceCents += amountCents
    this.state.history.unshift({
      id: crypto.randomUUID(),
      ts: Date.now(),
      game: 'Касса / Пополнение',
      betCents: 0,
      winCents: amountCents,
      netCents: amountCents,
      note: 'Бесплатное пополнение баланса',
    })
    this.save()
    return this.getSnapshot()
  }

  recordArcadeBet(game: string, betCents: number, winCents: number, note?: string) {
    const cleanBet = Math.max(0, Math.round(betCents))
    const cleanWin = Math.max(0, Math.round(winCents))
    if (cleanBet > this.state.balanceCents) {
      throw new Error('Недостаточно кредитов на балансе')
    }
    this.state.balanceCents = this.state.balanceCents - cleanBet + cleanWin
    this.state.totalWageredCents += cleanBet
    this.state.totalWonCents += cleanWin
    this.state.vipXp += Math.max(1, Math.floor(cleanBet / 100))
    this.state.nonce += 1
    this.state.history.unshift({
      id: crypto.randomUUID(),
      ts: Date.now(),
      game,
      betCents: cleanBet,
      winCents: cleanWin,
      netCents: cleanWin - cleanBet,
      note,
    })
    this.save()
    return this.getSnapshot()
  }

  syncRouletteBalance(newBalanceCents: number, betCents?: number, winCents?: number, note?: string) {
    const next = Math.max(0, Math.round(newBalanceCents))
    this.state.balanceCents = next
    if (betCents && betCents > 0) {
      const cleanBet = Math.round(betCents)
      const cleanWin = Math.max(0, Math.round(winCents ?? 0))
      this.state.totalWageredCents += cleanBet
      this.state.totalWonCents += cleanWin
      this.state.vipXp += Math.max(1, Math.floor(cleanBet / 100))
      this.state.nonce += 1
      this.state.history.unshift({
        id: crypto.randomUUID(),
        ts: Date.now(),
        game: '3D Roulette Royale',
        betCents: cleanBet,
        winCents: cleanWin,
        netCents: cleanWin - cleanBet,
        note,
      })
    }
    this.save()
    return this.getSnapshot()
  }

  startSlotRound(params: {
    key: string
    game: string
    betCents: number
    winCents: number
    round: unknown
    held: boolean
  }) {
    if (params.betCents > this.state.balanceCents) {
      throw new Error('Недостаточно кредитов на балансе.')
    }
    const roundId = crypto.randomUUID()
    this.state.balanceCents -= params.betCents
    this.state.totalWageredCents += params.betCents
    this.state.vipXp += Math.max(1, Math.floor(params.betCents / 100))
    this.state.nonce += 1

    if (params.held) {
      this.state.pendingByGame[params.game] = {
        roundId,
        game: params.game,
        play: 'base',
        betCents: params.betCents,
        costCents: params.betCents,
        winCents: params.winCents,
        round: params.round,
      }
    } else {
      this.state.balanceCents += params.winCents
      this.state.totalWonCents += params.winCents
      this.state.history.unshift({
        id: roundId,
        ts: Date.now(),
        game: `Слот: ${params.game}`,
        betCents: params.betCents,
        winCents: params.winCents,
        netCents: params.winCents - params.betCents,
      })
    }

    const answer = {
      ok: true,
      roundId,
      round: params.round,
      winCents: params.winCents,
      costCents: params.betCents,
      balanceCents: this.state.balanceCents,
      held: params.held,
    }
    this.state.processedKeys[params.key] = answer
    this.save()
    return answer
  }

  deliverSlotRound(game: string, roundId: string): number {
    const pending = this.state.pendingByGame[game]
    if (pending && pending.roundId === roundId) {
      this.state.balanceCents += pending.winCents
      this.state.totalWonCents += pending.winCents
      this.state.history.unshift({
        id: roundId,
        ts: Date.now(),
        game: `Слот: ${game} (Бонус)`,
        betCents: pending.betCents,
        winCents: pending.winCents,
        netCents: pending.winCents - pending.betCents,
      })
      this.state.pendingByGame[game] = null
      this.save()
    }
    return this.state.balanceCents
  }

  verifyProvablyFair(clientSeed: string, nonce: number, customServerSeed?: string) {
    const seed = customServerSeed || this.state.serverSeed
    const hmac = crypto.createHmac('sha256', seed).update(`${clientSeed}:${nonce}`).digest('hex')
    const floatVal = parseInt(hmac.slice(0, 8), 16) / 0x100000000
    return {
      hmac,
      serverSeedHash: crypto.createHash('sha256').update(seed).digest('hex'),
      floatVal,
      dice100: Math.floor(floatVal * 10000) / 100,
      rouletteNumber: Math.floor(floatVal * 37),
    }
  }
}

export const walletStore = new WalletStore()
