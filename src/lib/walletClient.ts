import { pubUrl } from './assets.ts'

export interface BetRecord {
  id: string
  ts: number
  game: string
  betCents: number
  winCents: number
  netCents: number
  note?: string
}

export interface WalletSnapshot {
  balanceCents: number
  totalWageredCents: number
  totalWonCents: number
  vipXp: number
  serverSeedHash: string
  nonce: number
  history: BetRecord[]
}

export interface SlotCatalogItem {
  slug: string
  title: string
  subtitle: string
  layout: string
  rtp: string
  tile: string
  url: string
  badge: string
  highlight: string
}

export const Z1000K_SLOTS: SlotCatalogItem[] = [
  {
    slug: 'house-of-ra',
    title: 'House of Ra',
    subtitle: 'Древний Египет • Расширяющиеся символы во фриспинах',
    layout: '5×3 • 10 линий',
    rtp: '95.18%',
    tile: pubUrl('assets/tiles/house-of-ra.webp'),
    url: pubUrl('play/house-of-ra/'),
    badge: 'Book Hit',
    highlight: '3 Солнца запускают 10 FS с расширяющимся символом до 1000×',
  },
  {
    slug: 'bumper-crop',
    title: 'Bumper Crop',
    subtitle: 'Ферма • Каскадные лавины и бонусная лестница',
    layout: '5×3 • 25 линий',
    rtp: '95.55%',
    tile: pubUrl('assets/tiles/bumper-crop.webp'),
    url: pubUrl('play/bumper-crop/'),
    badge: 'Avalanche',
    highlight: 'Выигрышные символы исчезают, сверху падают новые + бонус-амбар',
  },
  {
    slug: 'tropic-escape',
    title: 'Tropic Escape',
    subtitle: 'Тропики • Банан Wild ×2 и до 45 фриспинов',
    layout: '5×3 • 9 линий',
    rtp: '95.36%',
    tile: pubUrl('assets/tiles/tropic-escape.webp'),
    url: pubUrl('play/tropic-escape/'),
    badge: '45 Free Spins',
    highlight: '3 чемодана дают 45 бесплатных вращений с ретриггером',
  },
  {
    slug: 'samurai',
    title: 'Samurai',
    subtitle: 'Воины • Самурай расширяется на весь барабан',
    layout: '5×3 • 20 линий',
    rtp: '95.39%',
    tile: pubUrl('assets/tiles/samurai.webp'),
    url: pubUrl('play/samurai/'),
    badge: 'Expanding Wild',
    highlight: 'Во фриспинах любой Самурай превращает весь барабан в Wild',
  },
  {
    slug: 'golden-papyrus',
    title: 'Golden Papyrus',
    subtitle: 'Египетская книга • Папирус Wild/Scatter',
    layout: '5×3 • 10 линий',
    rtp: '95.11%',
    tile: pubUrl('assets/tiles/golden-papyrus.webp'),
    url: pubUrl('play/golden-papyrus/'),
    badge: 'Classic Book',
    highlight: '10 фриспинов со случайным расширяющимся символом на все линии',
  },
  {
    slug: 'pearl-reef',
    title: 'Pearl Reef',
    subtitle: 'Подводный риф • Все фриспины с множителем ×3',
    layout: '5×3 • 10 линий',
    rtp: '95.13%',
    tile: pubUrl('assets/tiles/pearl-reef.webp'),
    url: pubUrl('play/pearl-reef/'),
    badge: '×3 Free Games',
    highlight: 'Черепаха удваивает линии, 3 ракушки дают 15 FS с ×3 выплатой',
  },
  {
    slug: 'fairytale',
    title: 'Fairytale',
    subtitle: 'Сказка • Гарантированные мега-символы в бонусе',
    layout: '5×3 • 10 линий',
    rtp: '95.57%',
    tile: pubUrl('assets/tiles/fairytale.webp'),
    url: pubUrl('play/fairytale/'),
    badge: 'Guaranteed Win',
    highlight: 'Во фриспинах первые 2–3 барабана целиком закрываются одним символом',
  },
  {
    slug: 'discovery-voyage',
    title: 'Discovery Voyage',
    subtitle: 'Экспедиция • Двойной Wild во фриспинах',
    layout: '5×3 • 10 линий',
    rtp: '95.02%',
    tile: pubUrl('assets/tiles/discovery-voyage.webp'),
    url: pubUrl('play/discovery-voyage/'),
    badge: 'Dual Wild',
    highlight: '10 фриспинов, где и Капитан, и Галеон выступают как Wild',
  },
  {
    slug: 'the-dynasty',
    title: 'The Dynasty',
    subtitle: 'Королевский двор • До 45 фриспинов с коронацией Wild',
    layout: '5×3 • 20 линий',
    rtp: '94.14%',
    tile: pubUrl('assets/tiles/the-dynasty.webp'),
    url: pubUrl('play/the-dynasty/'),
    badge: 'High Volatility',
    highlight: 'Монарх ×2 Wild, наследники запускают 25–45 бесплатных игр',
  },
  {
    slug: 'scorching-hot',
    title: 'Scorching Hot',
    subtitle: 'Огненная фруктовая классика + звёздный Scatter',
    layout: '5×3 • 5 линий',
    rtp: '95.66%',
    tile: pubUrl('assets/tiles/scorching-hot.webp'),
    url: pubUrl('play/scorching-hot/'),
    badge: 'Fruit 5×3',
    highlight: 'Быстрые классические фрукты и семёрки, звёзды платят вразброс',
  },
  {
    slug: 'stellar-sevens',
    title: 'Stellar Sevens',
    subtitle: 'Классика 3×3 • Чистая математика без лишних бонусов',
    layout: '3×3 • 5 линий',
    rtp: '95.50%',
    tile: pubUrl('assets/tiles/stellar-sevens.webp'),
    url: pubUrl('play/stellar-sevens/'),
    badge: 'Retro 3×3',
    highlight: 'Полный экран семёрок заполняет все 5 линий для топ-выплаты',
  },
  {
    slug: 'nitro-hot',
    title: 'Nitro Hot',
    subtitle: 'Классика 3×3 • Множитель ×2 за полный экран фруктов',
    layout: '3×3 • 5 линий',
    rtp: '95.66%',
    tile: pubUrl('assets/tiles/nitro-hot.webp'),
    url: pubUrl('play/nitro-hot/'),
    badge: 'Full Screen ×2',
    highlight: 'Полный экран слив, апельсинов, лимонов или вишен удваивает выигрыш',
  },
]

const LOCAL_KEY = 'royale_nexus_static_wallet_v1'
let staticMode = false

interface LocalWalletStore extends WalletSnapshot {
  serverSeed: string
}

function randomHex(bytes = 16): string {
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

function loadLocalWallet(): LocalWalletStore {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (raw) return JSON.parse(raw) as LocalWalletStore
  } catch {
    // ignore
  }
  const seed = randomHex(32)
  const fresh: LocalWalletStore = {
    balanceCents: 100_000,
    totalWageredCents: 0,
    totalWonCents: 0,
    vipXp: 0,
    serverSeed: seed,
    serverSeedHash: seed.slice(0, 64),
    nonce: 0,
    history: [],
  }
  saveLocalWallet(fresh)
  return fresh
}

function saveLocalWallet(w: LocalWalletStore): WalletSnapshot {
  w.history = w.history.slice(0, 60)
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(w))
  } catch {
    // ignore
  }
  return {
    balanceCents: w.balanceCents,
    totalWageredCents: w.totalWageredCents,
    totalWonCents: w.totalWonCents,
    vipXp: w.vipXp,
    serverSeedHash: w.serverSeedHash,
    nonce: w.nonce,
    history: w.history,
  }
}

async function tryApiJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  if (staticMode) return null
  try {
    const res = await fetch(url, init)
    const ct = res.headers.get('content-type') ?? ''
    if (!ct.includes('application/json')) {
      staticMode = true
      return null
    }
    const data = (await res.json()) as T & { error?: string }
    if (!res.ok) {
      throw new Error(data.error ?? `HTTP ${res.status}`)
    }
    return data
  } catch (err) {
    if (err instanceof TypeError) {
      staticMode = true
      return null
    }
    throw err
  }
}

export async function fetchWallet(): Promise<WalletSnapshot> {
  const api = await tryApiJson<WalletSnapshot>('/api/wallet')
  if (api) return api
  return loadLocalWallet()
}

export async function refillWallet(amountCents = 100_000): Promise<WalletSnapshot> {
  const api = await tryApiJson<WalletSnapshot>('/api/wallet/refill', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amountCents }),
  })
  if (api) return api

  const w = loadLocalWallet()
  w.balanceCents += amountCents
  w.history.unshift({
    id: crypto.randomUUID(),
    ts: Date.now(),
    game: 'Касса / Пополнение',
    betCents: 0,
    winCents: amountCents,
    netCents: amountCents,
    note: 'Бесплатное пополнение баланса',
  })
  return saveLocalWallet(w)
}

export async function postArcadeBet(
  game: string,
  betCents: number,
  winCents: number,
  note?: string,
): Promise<WalletSnapshot> {
  const api = await tryApiJson<WalletSnapshot>('/api/wallet/bet', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ game, betCents, winCents, note }),
  })
  if (api) return api

  const w = loadLocalWallet()
  const cleanBet = Math.max(0, Math.round(betCents))
  const cleanWin = Math.max(0, Math.round(winCents))
  if (cleanBet > w.balanceCents) throw new Error('Недостаточно кредитов на балансе')
  w.balanceCents = w.balanceCents - cleanBet + cleanWin
  w.totalWageredCents += cleanBet
  w.totalWonCents += cleanWin
  w.vipXp += Math.max(1, Math.floor(cleanBet / 100))
  w.nonce += 1
  w.history.unshift({
    id: crypto.randomUUID(),
    ts: Date.now(),
    game,
    betCents: cleanBet,
    winCents: cleanWin,
    netCents: cleanWin - cleanBet,
    note,
  })
  return saveLocalWallet(w)
}

export async function syncRouletteWallet(
  balanceCents: number,
  betCents?: number,
  winCents?: number,
  note?: string,
): Promise<WalletSnapshot> {
  const api = await tryApiJson<WalletSnapshot>('/api/wallet/sync-roulette', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ balanceCents, betCents, winCents, note }),
  })
  if (api) return api

  const w = loadLocalWallet()
  w.balanceCents = Math.max(0, Math.round(balanceCents))
  if (betCents && betCents > 0) {
    const cleanBet = Math.round(betCents)
    const cleanWin = Math.max(0, Math.round(winCents ?? 0))
    w.totalWageredCents += cleanBet
    w.totalWonCents += cleanWin
    w.vipXp += Math.max(1, Math.floor(cleanBet / 100))
    w.nonce += 1
    w.history.unshift({
      id: crypto.randomUUID(),
      ts: Date.now(),
      game: '3D Roulette Royale',
      betCents: cleanBet,
      winCents: cleanWin,
      netCents: cleanWin - cleanBet,
      note,
    })
  }
  return saveLocalWallet(w)
}

export async function verifyProvablyFair(clientSeed: string, nonce: number) {
  const api = await tryApiJson<{ floatVal: number; dice100: number; hmac: string }>(
    '/api/provably-fair/verify',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientSeed, nonce }),
    },
  )
  if (api) return api

  const w = loadLocalWallet()
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(w.serverSeed),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${clientSeed}:${nonce}`))
  const hmac = Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('')
  const floatVal = parseInt(hmac.slice(0, 8), 16) / 0x100000000
  return {
    floatVal,
    dice100: Math.floor(floatVal * 10000) / 100,
    hmac,
  }
}

export function formatCredits(cents: number): string {
  return (cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function getVipInfo(xp: number) {
  const tiers = [
    { name: 'Bronze', min: 0, color: '#cd7f32' },
    { name: 'Silver', min: 50, color: '#cbd5e1' },
    { name: 'Gold', min: 200, color: '#facc15' },
    { name: 'Platinum', min: 600, color: '#38bdf8' },
    { name: 'Diamond', min: 1500, color: '#c084fc' },
  ]
  let current = tiers[0]
  let next = tiers[1]
  for (let i = 0; i < tiers.length; i++) {
    if (xp >= tiers[i].min) {
      current = tiers[i]
      next = tiers[i + 1] ?? null
    }
  }
  const progress = next
    ? Math.min(100, Math.round(((xp - current.min) / (next.min - current.min)) * 100))
    : 100
  return { current, next, progress }
}
