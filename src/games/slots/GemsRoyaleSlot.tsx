import { useEffect, useRef, useState } from 'react'
import { Application, Assets, BlurFilter, Container, Graphics, Sprite, Texture } from 'pixi.js'
import { pubUrl } from '../../lib/assets.ts'
import { soundFx } from '../../lib/audio.ts'
import { formatCredits, postArcadeBet } from '../../lib/walletClient.ts'

// Combines MateuszSuder/PixiSlot 300px crisp textures + PixiJS v8 BlurFilter,
// Alena0490 sound effects, and Darkness-Slot-Game Multiplier Streak + Gamble Dice!

interface SymbolDef {
  id: string
  label: string
  file: string
  weight: number
  pay3: number
  pay4: number
  pay5: number
  isWild?: boolean
}

const SYMBOLS: SymbolDef[] = [
  { id: 'cherry', label: 'Вишня', file: pubUrl('assets/slots-classic/cherry.png'), weight: 22, pay3: 2, pay4: 5, pay5: 15 },
  { id: 'lemon', label: 'Лимон', file: pubUrl('assets/slots-classic/lemon.png'), weight: 20, pay3: 2.5, pay4: 6, pay5: 18 },
  { id: 'grape', label: 'Виноград', file: pubUrl('assets/slots-classic/grape.png'), weight: 18, pay3: 3, pay4: 8, pay5: 25 },
  { id: 'watermelon', label: 'Арбуз', file: pubUrl('assets/slots-classic/watermelon.png'), weight: 15, pay3: 4, pay4: 12, pay5: 35 },
  { id: 'columns', label: 'Колонны', file: pubUrl('assets/slots-classic/columns.png'), weight: 11, pay3: 6, pay4: 20, pay5: 60 },
  { id: 'satchel', label: 'Мешок монет', file: pubUrl('assets/slots-classic/satchel.png'), weight: 8, pay3: 10, pay4: 35, pay5: 100 },
  { id: 'goldBars', label: 'Слитки золота', file: pubUrl('assets/slots-classic/goldBars.png'), weight: 5, pay3: 18, pay4: 60, pay5: 180 },
  { id: 'diamond', label: 'Бриллиант', file: pubUrl('assets/slots-classic/diamond.png'), weight: 3, pay3: 35, pay4: 120, pay5: 400 },
  { id: 'wild', label: 'WILD', file: pubUrl('assets/slots-classic/wild.png'), weight: 4, pay3: 50, pay4: 200, pay5: 750, isWild: true },
]

// 9 classic paylines on a 5x3 grid [col0..col4] -> row (0..2)
const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1], // middle
  [0, 0, 0, 0, 0], // top
  [2, 2, 2, 2, 2], // bottom
  [0, 1, 2, 1, 0], // V
  [2, 1, 0, 1, 2], // inverted V
  [0, 0, 1, 2, 2], // step down
  [2, 2, 1, 0, 0], // step up
  [1, 0, 1, 2, 1], // wave A
  [1, 2, 1, 0, 1], // wave B
]

const REELS = 5
const ROWS = 3
const CELL_W = 148
const CELL_H = 148
const REEL_GAP = 12
const STAGE_W = REELS * CELL_W + (REELS - 1) * REEL_GAP + 40
const STAGE_H = ROWS * CELL_H + 36

function pickWeightedSymbol(): SymbolDef {
  const total = SYMBOLS.reduce((s, sym) => s + sym.weight, 0)
  let r = Math.random() * total
  for (const sym of SYMBOLS) {
    r -= sym.weight
    if (r <= 0) return sym
  }
  return SYMBOLS[0]!
}

function evaluateGrid(grid: SymbolDef[][], totalBetCents: number) {
  let totalWinCents = 0
  const winningLines: { lineIdx: number; count: number; symbol: string; winCents: number }[] = []

  const lineBet = totalBetCents / PAYLINES.length
  for (let li = 0; li < PAYLINES.length; li++) {
    const line = PAYLINES[li]!
    const seq = line.map((row, col) => grid[col]![row]!)
    let target = seq.find((s) => !s.isWild) ?? seq[0]!
    let count = 0
    for (const s of seq) {
      if (s.id === target.id || s.isWild) count++
      else break
    }
    if (count >= 3) {
      const mult = count === 3 ? target.pay3 : count === 4 ? target.pay4 : target.pay5
      const win = Math.round(lineBet * mult)
      if (win > 0) {
        totalWinCents += win
        winningLines.push({ lineIdx: li, count, symbol: target.label, winCents: win })
      }
    }
  }
  return { totalWinCents, winningLines }
}

interface Props {
  balanceCents: number
  onWalletUpdated: () => void
}

export function GemsRoyaleSlot({ balanceCents, onWalletUpdated }: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const appRef = useRef<Application | null>(null)
  const texturesRef = useRef<Record<string, Texture>>({})
  const reelContainersRef = useRef<Container[]>([])
  const reelBlursRef = useRef<BlurFilter[]>([])
  const lineOverlayRef = useRef<Graphics | null>(null)
  const spinningRef = useRef(false)

  const [ready, setReady] = useState(false)
  const [spinning, setSpinning] = useState(false)
  const [betCredits, setBetCredits] = useState(9)
  const [streak, setStreak] = useState(1) // Darkness-style escalating multiplier: 1 -> 2 -> 4 -> 8 -> 16 -> 32 -> 64
  const [lastWinCents, setLastWinCents] = useState(0)
  const [winNote, setWinNote] = useState('Готов к вращению — 9 линий, PixiJS + Streak ×64')
  const [gamblePendingCents, setGamblePendingCents] = useState(0)
  const [gambleRoll, setGambleRoll] = useState<string | null>(null)

  useEffect(() => {
    const el = mountRef.current
    if (!el) return
    let cancelled = false

    async function initPixi() {
      const app = new Application()
      await app.init({
        width: STAGE_W,
        height: STAGE_H,
        backgroundAlpha: 0,
        antialias: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
      })
      if (cancelled) {
        app.destroy(true)
        return
      }
      app.canvas.style.width = '100%'
      app.canvas.style.height = 'auto'
      app.canvas.style.maxWidth = `${STAGE_W}px`
      el!.innerHTML = ''
      el!.appendChild(app.canvas)
      appRef.current = app

      // Load MateuszSuder-PixiSlot textures + card backs
      const texMap: Record<string, Texture> = {}
      const backTex = await Assets.load<Texture>(pubUrl('assets/slots-classic/symbolBack.png'))
      for (const sym of SYMBOLS) {
        texMap[sym.id] = await Assets.load<Texture>(sym.file)
      }
      texturesRef.current = texMap

      const boardFrame = new Graphics()
        .roundRect(8, 8, STAGE_W - 16, STAGE_H - 16, 18)
        .fill({ color: 0x090d16, alpha: 0.78 })
        .stroke({ color: 0xf5c451, width: 2.5, alpha: 0.75 })
      app.stage.addChild(boardFrame)

      const reelsWrap = new Container()
      reelsWrap.position.set(20, 18)
      const mask = new Graphics().roundRect(20, 18, STAGE_W - 40, ROWS * CELL_H, 12).fill(0xffffff)
      app.stage.addChild(mask)
      reelsWrap.mask = mask
      app.stage.addChild(reelsWrap)

      const containers: Container[] = []
      const blurs: BlurFilter[] = []

      for (let c = 0; c < REELS; c++) {
        const colContainer = new Container()
        colContainer.x = c * (CELL_W + REEL_GAP)
        const blur = new BlurFilter({ strengthX: 0, strengthY: 0, quality: 2 })
        colContainer.filters = [blur]
        blurs.push(blur)

        for (let r = 0; r < ROWS; r++) {
          const sym = pickWeightedSymbol()
          const cell = new Container()
          cell.y = r * CELL_H

          const bg = new Sprite(backTex)
          bg.width = CELL_W - 8
          bg.height = CELL_H - 8
          bg.position.set(4, 4)
          bg.alpha = 0.65

          const sp = new Sprite(texMap[sym.id])
          sp.width = CELL_W - 22
          sp.height = CELL_H - 22
          sp.position.set(11, 11)
          sp.label = 'sym'

          cell.addChild(bg, sp)
          colContainer.addChild(cell)
        }
        reelsWrap.addChild(colContainer)
        containers.push(colContainer)
      }

      const lineOverlay = new Graphics()
      app.stage.addChild(lineOverlay)
      reelContainersRef.current = containers
      reelBlursRef.current = blurs
      lineOverlayRef.current = lineOverlay
      setReady(true)
    }

    void initPixi()
    return () => {
      cancelled = true
      appRef.current?.destroy(true)
      appRef.current = null
    }
  }, [])

  function renderColumnSymbols(colIdx: number, colSyms: SymbolDef[]) {
    const col = reelContainersRef.current[colIdx]
    if (!col) return
    for (let r = 0; r < ROWS; r++) {
      const cell = col.children[r] as Container
      const sp = cell.children.find((ch) => ch.label === 'sym') as Sprite | undefined
      if (sp) sp.texture = texturesRef.current[colSyms[r]!.id]!
    }
  }

  function drawWinningLines(lineIndices: number[]) {
    const g = lineOverlayRef.current
    if (!g) return
    g.clear()
    const colors = [0xf5c451, 0x10b981, 0x38bdf8, 0xf472b6, 0xa855f7, 0xf97316, 0x22d3ee, 0xeab308, 0x4ade80]
    for (const li of lineIndices) {
      const line = PAYLINES[li]!
      g.moveTo(20 + CELL_W / 2, 18 + line[0]! * CELL_H + CELL_H / 2)
      for (let c = 1; c < REELS; c++) {
        g.lineTo(20 + c * (CELL_W + REEL_GAP) + CELL_W / 2, 18 + line[c]! * CELL_H + CELL_H / 2)
      }
      g.stroke({ color: colors[li % colors.length]!, width: 5, alpha: 0.9 })
    }
  }

  async function handleSpin() {
    if (!ready || spinningRef.current) return
    const betCents = Math.round(betCredits * 100)
    if (balanceCents < betCents) {
      soundFx.play('error', 0.6)
      setWinNote('Недостаточно кредитов! Нажмите «Пополнить» в шапке.')
      return
    }

    spinningRef.current = true
    setSpinning(true)
    setGamblePendingCents(0)
    setGambleRoll(null)
    setLastWinCents(0)
    lineOverlayRef.current?.clear()
    soundFx.play('spin', 0.55)
    setWinNote('Барабаны вращаются...')

    // Pre-generate target grid (decoupled math + Pixi animation)
    const targetGrid: SymbolDef[][] = Array.from({ length: REELS }, () =>
      Array.from({ length: ROWS }, () => pickWeightedSymbol()),
    )

    // Animate each reel with PixiJS BlurFilter + staggered stop + backout bounce
    const app = appRef.current!
    const startTime = performance.now()
    const reelDurations = [750, 980, 1210, 1440, 1680]
    const stopped = new Array(REELS).fill(false)

    await new Promise<void>((resolve) => {
      const tick = () => {
        const elapsed = performance.now() - startTime
        let allDone = true
        for (let c = 0; c < REELS; c++) {
          if (stopped[c]) continue
          const dur = reelDurations[c]!
          const col = reelContainersRef.current[c]!
          const blur = reelBlursRef.current[c]!
          if (elapsed < dur) {
            allDone = false
            blur.strengthY = 10
            // Rapidly cycle symbols during blur
            const offset = Math.sin(elapsed * 0.045 + c) * 14
            col.y = 18 + offset
            if (Math.random() < 0.45) {
              renderColumnSymbols(c, [pickWeightedSymbol(), pickWeightedSymbol(), pickWeightedSymbol()])
            }
          } else {
            stopped[c] = true
            blur.strengthY = 0
            col.y = 18
            renderColumnSymbols(c, targetGrid[c]!)
            soundFx.play('whoosh', 0.25)
          }
        }
        if (allDone) {
          app.ticker.remove(tick)
          resolve()
        }
      }
      app.ticker.add(tick)
    })

    const evalRes = evaluateGrid(targetGrid, betCents)
    const multipliedWin = evalRes.totalWinCents * streak

    if (multipliedWin > 0) {
      drawWinningLines(evalRes.winningLines.map((w) => w.lineIdx))
      setLastWinCents(multipliedWin)
      setGamblePendingCents(multipliedWin)
      const nextStreak = Math.min(64, streak * 2)
      setStreak(nextStreak)
      soundFx.play(multipliedWin >= betCents * 10 ? 'bigwin' : 'win', 0.65)
      setWinNote(
        `Выигрыш ${formatCredits(multipliedWin)} (×${streak} Streak)! Можно рискнуть в Gamble или забрать.`,
      )
      await postArcadeBet(
        'Gems & Fruits Royale',
        betCents,
        multipliedWin,
        `Линий: ${evalRes.winningLines.length}, Streak ×${streak}`,
      )
    } else {
      setStreak(1)
      setWinNote('Пустой спин — Streak сброшен на ×1. Попробуйте ещё!')
      await postArcadeBet('Gems & Fruits Royale', betCents, 0, 'Без совпадений')
    }

    onWalletUpdated()
    spinningRef.current = false
    setSpinning(false)
  }

  async function handleGamble(choice: 'red' | 'black') {
    if (gamblePendingCents <= 0 || spinning) return
    const stake = gamblePendingCents
    if (balanceCents < stake) {
      soundFx.play('error')
      setWinNote('На балансе недостаточно средств для риска.')
      return
    }
    const rolled: 'red' | 'black' = Math.random() < 0.5 ? 'red' : 'black'
    if (rolled === choice) {
      const doubled = stake * 2
      setGambleRoll(`Выпало ${rolled.toUpperCase()} — УДВОЕНИЕ до ${formatCredits(doubled)}!`)
      setGamblePendingCents(doubled)
      soundFx.play('cash', 0.7)
      await postArcadeBet('Gamble Dice (Gems Royale)', stake, doubled, `Удвоение ×2 (${rolled})`)
    } else {
      setGambleRoll(`Выпало ${rolled.toUpperCase()} — ставка сгорела.`)
      setGamblePendingCents(0)
      soundFx.play('error', 0.55)
      await postArcadeBet('Gamble Dice (Gems Royale)', stake, 0, `Проигрыш (${rolled})`)
    }
    onWalletUpdated()
  }

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1120, margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: 20, position: 'relative', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${pubUrl('assets/slots-classic/bg-ra.webp')})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.16,
            pointerEvents: 'none',
          }}
        />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <div>
              <h2 className="font-display" style={{ margin: 0, fontSize: 22, color: '#ffe18c' }}>
                GEMS &amp; FRUITS ROYALE (PixiJS v8)
              </h2>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                Спрайты PixiSlot + BlurFilter + звуки Harlequin + Darkness Multiplier Streak &amp; Gamble
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  padding: '6px 14px',
                  borderRadius: 10,
                  background: 'rgba(245, 196, 81, 0.14)',
                  border: '1px solid rgba(245, 196, 81, 0.45)',
                  fontSize: 13,
                  fontWeight: 800,
                  color: '#ffe18c',
                }}
              >
                STREAK: ×{streak}
              </div>
              <div
                style={{
                  padding: '6px 14px',
                  borderRadius: 10,
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#34d399',
                }}
              >
                LAST WIN: {formatCredits(lastWinCents)}
              </div>
            </div>
          </div>

          <div ref={mountRef} style={{ display: 'flex', justifyContent: 'center', minHeight: 320 }} />

          <div
            style={{
              marginTop: 14,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              background: 'rgba(8, 12, 22, 0.85)',
              padding: '12px 16px',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: '#94a3b8' }}>Ставка (9 линий):</span>
              {[4.5, 9, 18, 45, 90].map((v) => (
                <button
                  key={v}
                  type="button"
                  disabled={spinning}
                  onClick={() => {
                    soundFx.play('button', 0.3)
                    setBetCredits(v)
                  }}
                  className={betCredits === v ? 'gold-btn' : 'secondary-btn'}
                  style={{ padding: '6px 12px', fontSize: 12 }}
                >
                  {v}
                </button>
              ))}
            </div>

            <div style={{ fontSize: 13, color: '#e2e8f0', flex: 1, textAlign: 'center', minWidth: 220 }}>
              {gambleRoll ?? winNote}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {gamblePendingCents > 0 && !spinning && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleGamble('red')}
                    style={{
                      padding: '9px 12px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#dc2626',
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    РИСК ×2 КРАСНОЕ
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleGamble('black')}
                    style={{
                      padding: '9px 12px',
                      borderRadius: 10,
                      border: '1px solid rgba(255,255,255,0.25)',
                      background: '#111827',
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    РИСК ×2 ЧЁРНОЕ
                  </button>
                </>
              )}

              <button
                type="button"
                disabled={!ready || spinning}
                onClick={() => void handleSpin()}
                className="gold-btn font-display"
                style={{ padding: '10px 26px', fontSize: 15, letterSpacing: '0.06em' }}
              >
                {spinning ? 'SPINNING...' : 'SPIN'}
              </button>
            </div>
          </div>

          {/* Mini Paytable Strip */}
          <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 8 }}>
            {SYMBOLS.map((s) => (
              <div
                key={s.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 8px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                <img src={s.file} alt={s.label} style={{ width: 32, height: 32, objectFit: 'contain' }} />
                <div style={{ fontSize: 10, lineHeight: 1.3 }}>
                  <div style={{ fontWeight: 700, color: s.isWild ? '#ffe18c' : '#e2e8f0' }}>{s.label}</div>
                  <div style={{ color: '#94a3b8' }}>5×: {s.pay5}×</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
