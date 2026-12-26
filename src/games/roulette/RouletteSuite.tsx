import { useEffect, useRef, useState } from 'react'
import { createAudio } from './royale/audio.ts'
import type { GameAudio } from './royale/audio.ts'
import type { ChipValue, SessionSave } from './royale/game/types.ts'
import type { CameraView, EngineApi, EngineEvents, HudSnapshot, QualityPreset, ViewInsets } from './royale/render/engineApi.ts'
import GameCanvas from './royale/ui/GameCanvas.tsx'
import Hud from './royale/ui/Hud.tsx'
import ResultBanner from './royale/ui/ResultBanner.tsx'
import './royale/styles.css'
import { soundFx } from '../../lib/audio.ts'
import { syncRouletteWallet } from '../../lib/walletClient.ts'

const CAMERA_CYCLE: CameraView[] = ['auto', 'table', 'wheel', 'overhead']

// European wheel sequence (clockwise)
const WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
]

const RED_SET = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36])

// French call bets mapped to exact ronpicard BetIds
const FRENCH_BETS: { name: string; desc: string; betIds: string[] }[] = [
  {
    name: 'Voisins du Zéro',
    desc: '17 чисел вокруг зеро (9 фишек)',
    betIds: [
      'trio:0-2-3',
      'trio:0-2-3',
      'split:4-7',
      'split:12-15',
      'split:18-21',
      'split:19-22',
      'corner:25-26-28-29',
      'corner:25-26-28-29',
      'split:32-35',
    ],
  },
  {
    name: 'Tiers du Cylindre',
    desc: '12 чисел напротив зеро (6 фишек)',
    betIds: ['split:5-8', 'split:10-11', 'split:13-16', 'split:23-24', 'split:27-30', 'split:33-36'],
  },
  {
    name: 'Orphelins',
    desc: '8 чисел-сирот (5 фишек)',
    betIds: ['straight:1', 'split:6-9', 'split:14-17', 'split:17-20', 'split:31-34'],
  },
  {
    name: 'Jeu Zéro',
    desc: '7 ближайших к зеро (4 фишки)',
    betIds: ['split:0-3', 'split:12-15', 'straight:26', 'split:32-35'],
  },
]

interface RouletteSuiteProps {
  balanceCents: number
  onWalletUpdated: () => void
}

export function RouletteSuite({ balanceCents, onWalletUpdated }: RouletteSuiteProps) {
  const [audio] = useState<GameAudio>(() => createAudio())
  const [muted, setMuted] = useState(false)
  const [quickSpin, setQuickSpin] = useState(false)
  const [cameraView, setCameraView] = useState<CameraView>('auto')
  const [api, setApi] = useState<EngineApi | null>(null)
  const [hud, setHud] = useState<HudSnapshot | null>(null)
  const [selectedChip, setSelectedChip] = useState<ChipValue>(5)
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null)
  const [showRacetrack, setShowRacetrack] = useState(true)
  const [neighborSpread, setNeighborSpread] = useState(2)
  const [quality, setQuality] = useState<QualityPreset>('fast')

  const messageTimerRef = useRef<number | undefined>(undefined)
  const messageIdRef = useRef(0)
  const unlockedAudioRef = useRef(false)
  const lastSpinsRef = useRef<number>(0)
  const lastWageredRef = useRef<number>(0)
  const lastReturnedRef = useRef<number>(0)
  const initialBalanceRef = useRef(Math.floor(balanceCents / 100))

  useEffect(() => () => window.clearTimeout(messageTimerRef.current), [])
  useEffect(() => () => audio.dispose(), [audio])

  // Boot directly into play mode with Unified Casino's bankroll
  useEffect(() => {
    if (!api) return
    const startBankroll = Math.max(0, Math.floor(initialBalanceRef.current))
    const initialSave: SessionSave = {
      version: 1,
      bankroll: startBankroll,
      history: [],
      stats: {
        spins: 0,
        wagered: 0,
        returned: 0,
        biggestWin: 0,
        bestBankroll: startBankroll,
        counts: new Array(37).fill(0),
      },
    }
    api.startSession(initialSave)
    api.setCameraView(cameraView)
    api.setQuickSpin(quickSpin)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api])

  // Keep 3D camera clear of the HUD bars & optional Racetrack drawer
  useEffect(() => {
    if (!api) return
    const stage = document.querySelector<HTMLElement>('.roulette-stage')
    function update() {
      if (!stage) return
      const stageRect = stage.getBoundingClientRect()
      const topBar = stage.querySelector<HTMLElement>('.hud-top-bar')
      const bottomBar = stage.querySelector<HTMLElement>('.hud-bottom-bar')
      const insets: ViewInsets = {
        left: showRacetrack ? 240 : 0,
        top: topBar ? topBar.offsetTop + topBar.offsetHeight : 0,
        right: 0,
        bottom: bottomBar ? Math.max(0, stageRect.bottom - bottomBar.getBoundingClientRect().top) : 0,
      }
      api?.setViewInsets(insets)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [api, showRacetrack, hud?.phase])

  useEffect(() => {
    function unlock() {
      if (unlockedAudioRef.current) return
      unlockedAudioRef.current = true
      audio.resume()
    }
    window.addEventListener('pointerdown', unlock)
    return () => window.removeEventListener('pointerdown', unlock)
  }, [audio])

  function handleCycleCamera() {
    setCameraView((current) => {
      const next = CAMERA_CYCLE[(CAMERA_CYCLE.indexOf(current) + 1) % CAMERA_CYCLE.length]!
      api?.setCameraView(next)
      return next
    })
  }

  function handleToggleQuickSpin() {
    setQuickSpin((current) => {
      const next = !current
      api?.setQuickSpin(next)
      return next
    })
  }

  function handleToggleMute() {
    setMuted((current) => {
      const next = !current
      audio.setMuted(next)
      return next
    })
  }

  function handleSelectChip(value: ChipValue) {
    setSelectedChip(value)
    api?.selectChip(value)
  }

  function placeFrenchBet(betIds: string[]) {
    if (!api || hud?.phase === 'spinning') return
    soundFx.play('button', 0.35)
    for (const id of betIds) {
      api.placeChip(id)
    }
  }

  function placeNeighborBet(centerNum: number) {
    if (!api || hud?.phase === 'spinning') return
    const idx = WHEEL_ORDER.indexOf(centerNum)
    if (idx === -1) return
    soundFx.play('button', 0.35)
    for (let offset = -neighborSpread; offset <= neighborSpread; offset++) {
      const n = WHEEL_ORDER[(idx + offset + WHEEL_ORDER.length) % WHEEL_ORDER.length]!
      api.placeChip(`straight:${n}`)
    }
  }

  const events: EngineEvents = {
    onHud: (snapshot) => setHud(snapshot),
    onSound: (name, intensity) => audio.play(name, intensity),
    onRolling: (level, pitch) => audio.setRolling(level, pitch),
    onMessage: (text, seconds) => {
      messageIdRef.current += 1
      const id = messageIdRef.current
      setMessage({ id, text })
      window.clearTimeout(messageTimerRef.current)
      messageTimerRef.current = window.setTimeout(() => {
        setMessage((current) => (current && current.id === id ? null : current))
      }, seconds * 1000)
    },
    onSave: (save) => {
      // Detect if a spin completed so we also append to unified history
      const spinsDelta = save.stats.spins - lastSpinsRef.current
      const wagerDelta = save.stats.wagered - lastWageredRef.current
      const returnDelta = save.stats.returned - lastReturnedRef.current
      lastSpinsRef.current = save.stats.spins
      lastWageredRef.current = save.stats.wagered
      lastReturnedRef.current = save.stats.returned

      const note =
        spinsDelta > 0 && save.history.length > 0
          ? `Выпало #${save.history[0]}`
          : undefined

      void syncRouletteWallet(
        Math.round(save.bankroll * 100),
        spinsDelta > 0 ? Math.round(wagerDelta * 100) : undefined,
        spinsDelta > 0 ? Math.round(returnDelta * 100) : undefined,
        note,
      ).then(() => {
        onWalletUpdated()
      })
    },
  }

  return (
    <div className="roulette-stage">
      <GameCanvas events={events} onReady={setApi} />

      {/* Racetrack & French Call Bets Overlay (from andrzejlisek/Roulette mechanics) */}
      <div
        style={{
          position: 'absolute',
          left: 12,
          top: 76,
          zIndex: 25,
          width: showRacetrack ? 228 : 'auto',
          background: 'rgba(7, 15, 11, 0.88)',
          border: '1px solid rgba(212, 175, 55, 0.4)',
          borderRadius: 14,
          padding: showRacetrack ? '12px' : '8px 12px',
          backdropFilter: 'blur(10px)',
          color: '#f5ecd9',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#f3d27a', letterSpacing: '0.06em' }}>
            RACETRACK &amp; СОСЕДИ
          </span>
          <button
            type="button"
            onClick={() => setShowRacetrack((v) => !v)}
            style={{
              fontSize: 11,
              padding: '3px 8px',
              borderRadius: 6,
              border: '1px solid rgba(212,175,55,0.4)',
              cursor: 'pointer',
            }}
          >
            {showRacetrack ? 'Скрыть' : 'Открыть'}
          </button>
        </div>

        {showRacetrack && (
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingBottom: 6, borderBottom: '1px solid rgba(212,175,55,0.2)' }}>
              <span style={{ fontSize: 11, color: '#cbd5e1' }}>Графика 3D:</span>
              <div style={{ display: 'flex', gap: 4 }}>
                {(
                  [
                    { id: 'fast', label: '60 FPS' },
                    { id: 'balanced', label: 'Сред.' },
                    { id: 'high', label: 'Макс' },
                  ] as const
                ).map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setQuality(q.id)
                      api?.setQuality(q.id)
                    }}
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '3px 6px',
                      borderRadius: 5,
                      border: '1px solid rgba(212,175,55,0.45)',
                      background: quality === q.id ? '#d4af37' : 'transparent',
                      color: quality === q.id ? '#07140e' : '#f3d27a',
                      cursor: 'pointer',
                    }}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ fontSize: 11, color: 'rgba(245,236,217,0.72)' }}>
              Французские ставки (фишкой {selectedChip}):
            </div>
            {FRENCH_BETS.map((fb) => (
              <button
                key={fb.name}
                type="button"
                disabled={hud?.phase === 'spinning'}
                onClick={() => placeFrenchBet(fb.betIds)}
                style={{
                  textAlign: 'left',
                  padding: '6px 8px',
                  borderRadius: 8,
                  border: '1px solid rgba(212,175,55,0.28)',
                  background: 'rgba(255,255,255,0.04)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: '#f3d27a' }}>{fb.name}</div>
                <div style={{ fontSize: 10, opacity: 0.75 }}>{fb.desc}</div>
              </button>
            ))}

            <div style={{ marginTop: 4, borderTop: '1px solid rgba(212,175,55,0.2)', paddingTop: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 6 }}>
                <span>Соседи на колесе:</span>
                <select
                  value={neighborSpread}
                  onChange={(e) => setNeighborSpread(Number(e.target.value))}
                  style={{
                    background: '#0b1812',
                    color: '#f3d27a',
                    border: '1px solid rgba(212,175,55,0.4)',
                    borderRadius: 6,
                    fontSize: 11,
                    padding: '1px 6px',
                  }}
                >
                  <option value={1}>±1 (3 числа)</option>
                  <option value={2}>±2 (5 чисел)</option>
                  <option value={3}>±3 (7 чисел)</option>
                </select>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(6, 1fr)',
                  gap: 3,
                  maxHeight: 145,
                  overflowY: 'auto',
                }}
              >
                {WHEEL_ORDER.map((n) => {
                  const bg = n === 0 ? '#0b7a3b' : RED_SET.has(n) ? '#991b1b' : '#111827'
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={hud?.phase === 'spinning'}
                      onClick={() => placeNeighborBet(n)}
                      title={`Поставить на ${n} и ±${neighborSpread} соседей`}
                      style={{
                        background: bg,
                        color: '#fff',
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '4px 0',
                        borderRadius: 4,
                        border: '1px solid rgba(255,255,255,0.18)',
                        cursor: 'pointer',
                      }}
                    >
                      {n}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="overlay-layer">
        <Hud
          hud={hud}
          selectedChip={selectedChip}
          cameraView={cameraView}
          quickSpin={quickSpin}
          muted={muted}
          onSelectChip={handleSelectChip}
          onSpin={() => api?.spin()}
          onUndo={() => api?.undo()}
          onClearBets={() => api?.clearBets()}
          onRebet={() => api?.rebet()}
          onDouble={() => api?.double()}
          onRefill={() => api?.refill()}
          onCycleCamera={handleCycleCamera}
          onToggleQuickSpin={handleToggleQuickSpin}
          onToggleMute={handleToggleMute}
          onOpenMenu={handleCycleCamera}
        />
        <ResultBanner hud={hud} message={message?.text ?? null} />
      </div>
    </div>
  )
}
