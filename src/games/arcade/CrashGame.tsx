import { useEffect, useRef, useState } from 'react'
import { soundFx } from '../../lib/audio.ts'
import { formatCredits, postArcadeBet } from '../../lib/walletClient.ts'

interface Props {
  balanceCents: number
  onWalletUpdated: () => void
}

function sampleCrashPoint(): number {
  // 3% instant crash at 1.00x, otherwise heavy-tailed provably-fair style curve
  const r = Math.random()
  if (r < 0.03) return 1.0
  return Math.max(1.01, Math.min(100, Math.floor((0.97 / (1 - r)) * 100) / 100))
}

export function CrashGame({ balanceCents, onWalletUpdated }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number>(0)

  const [betCredits, setBetCredits] = useState(10)
  const [autoCashout, setAutoCashout] = useState(2.0)
  const [phase, setPhase] = useState<'idle' | 'flying' | 'cashed' | 'crashed'>('idle')
  const [mult, setMult] = useState(1.0)
  const [history, setHistory] = useState<number[]>([1.84, 3.42, 1.12, 6.25, 2.15])
  const [status, setStatus] = useState('Задайте ставку и Auto-Cashout, затем запустите раунд')

  const stateRef = useRef({
    phase: 'idle' as 'idle' | 'flying' | 'cashed' | 'crashed',
    startTime: 0,
    crashAt: 2.0,
    stakeCents: 0,
    cashedOut: false,
    autoTarget: 2.0,
  })

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  function drawChart(curMult: number, crashed: boolean) {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width
    const h = canvas.height
    ctx.clearRect(0, 0, w, h)

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'
    ctx.lineWidth = 1
    for (let i = 1; i < 5; i++) {
      const y = (h / 5) * i
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }

    // Exponential curve
    const progress = Math.min(1, Math.log(curMult) / Math.log(Math.max(2.5, curMult * 1.25)))
    const endX = 40 + progress * (w - 90)
    const endY = h - 32 - Math.min(h - 70, (curMult - 1) * 48)

    const grad = ctx.createLinearGradient(40, h - 32, endX, endY)
    grad.addColorStop(0, '#f5c451')
    grad.addColorStop(1, crashed ? '#ef4444' : '#10b981')

    ctx.beginPath()
    ctx.moveTo(40, h - 32)
    ctx.quadraticCurveTo(endX * 0.55, h - 32, endX, endY)
    ctx.strokeStyle = grad
    ctx.lineWidth = 5
    ctx.stroke()

    // Glowing head
    ctx.beginPath()
    ctx.arc(endX, endY, 8, 0, Math.PI * 2)
    ctx.fillStyle = crashed ? '#ef4444' : '#ffe18c'
    ctx.fill()
  }

  async function settleRound(winCents: number, note: string, finalCrash: number) {
    const stake = stateRef.current.stakeCents
    setHistory((h) => [finalCrash, ...h.slice(0, 11)])
    await postArcadeBet('Crash', stake, winCents, note)
    onWalletUpdated()
  }

  function startRound() {
    if (stateRef.current.phase === 'flying') return
    const stakeCents = Math.round(betCredits * 100)
    if (balanceCents < stakeCents) {
      soundFx.play('error')
      setStatus('Недостаточно кредитов на балансе!')
      return
    }
    soundFx.play('spin', 0.45)
    const crashAt = sampleCrashPoint()
    stateRef.current = {
      phase: 'flying',
      startTime: performance.now(),
      crashAt,
      stakeCents,
      cashedOut: false,
      autoTarget: autoCashout,
    }
    setPhase('flying')
    setMult(1.0)
    setStatus('Полёт начался! Успейте нажать CASH OUT до обрыва.')

    const tick = () => {
      const st = stateRef.current
      if (st.phase !== 'flying') return
      const elapsedSec = (performance.now() - st.startTime) / 1000
      const cur = Math.floor(Math.exp(0.145 * elapsedSec) * 100) / 100

      if (!st.cashedOut && st.autoTarget >= 1.01 && cur >= st.autoTarget) {
        st.cashedOut = true
        st.phase = 'cashed'
        const winCents = Math.round(st.stakeCents * st.autoTarget)
        setPhase('cashed')
        setMult(st.autoTarget)
        drawChart(st.autoTarget, false)
        soundFx.play('bigwin', 0.6)
        setStatus(`AUTO CASH OUT на ×${st.autoTarget.toFixed(2)}! Выигрыш ${formatCredits(winCents)}`)
        void settleRound(winCents, `Auto Cashout ×${st.autoTarget.toFixed(2)} (краш ×${st.crashAt})`, st.crashAt)
        return
      }

      if (cur >= st.crashAt) {
        st.phase = 'crashed'
        setPhase('crashed')
        setMult(st.crashAt)
        drawChart(st.crashAt, true)
        soundFx.play('error', 0.65)
        setStatus(`BUSTED на ×${st.crashAt.toFixed(2)}!`)
        void settleRound(0, `Краш на ×${st.crashAt.toFixed(2)}`, st.crashAt)
        return
      }

      setMult(cur)
      drawChart(cur, false)
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
  }

  function cashOut() {
    const st = stateRef.current
    if (st.phase !== 'flying' || st.cashedOut) return
    st.cashedOut = true
    st.phase = 'cashed'
    cancelAnimationFrame(rafRef.current)
    const cur = Math.max(1.01, mult)
    const winCents = Math.round(st.stakeCents * cur)
    setPhase('cashed')
    drawChart(cur, false)
    soundFx.play('bigwin', 0.65)
    setStatus(`CASH OUT на ×${cur.toFixed(2)}! Выигрыш ${formatCredits(winCents)}`)
    void settleRound(winCents, `Cashout ×${cur.toFixed(2)} (краш ×${st.crashAt})`, st.crashAt)
  }

  return (
    <div style={{ padding: 24, maxWidth: 940, margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 22, color: '#ffe18c' }}>
              CRASH ROCKET (KaniCasino Style)
            </h2>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>Экспоненциальный рост множителя + Auto-Cashout</div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {history.map((h, i) => (
              <span
                key={i}
                style={{
                  padding: '4px 8px',
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 800,
                  background: h >= 2 ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)',
                  color: h >= 2 ? '#34d399' : '#f87171',
                }}
              >
                ×{h.toFixed(2)}
              </span>
            ))}
          </div>
        </div>

        <div style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', background: '#070b14', border: '1px solid rgba(255,255,255,0.08)' }}>
          <canvas ref={canvasRef} width={840} height={300} style={{ width: '100%', height: 280, display: 'block' }} />
          <div
            className="font-display"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                fontSize: 54,
                fontWeight: 900,
                color: phase === 'crashed' ? '#ef4444' : phase === 'cashed' ? '#34d399' : '#ffe18c',
                textShadow: '0 6px 24px rgba(0,0,0,0.8)',
              }}
            >
              ×{mult.toFixed(2)}
            </div>
            <div style={{ fontSize: 13, color: '#cbd5e1' }}>{status}</div>
          </div>
        </div>

        <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>Ставка:</span>
            {[5, 10, 25, 50, 100].map((v) => (
              <button
                key={v}
                type="button"
                disabled={phase === 'flying'}
                onClick={() => setBetCredits(v)}
                className={betCredits === v ? 'gold-btn' : 'secondary-btn'}
                style={{ padding: '7px 12px', fontSize: 12 }}
              >
                {v}
              </button>
            ))}
            <label style={{ fontSize: 12, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 6, marginLeft: 8 }}>
              Auto-Cashout:
              <input
                type="number"
                step="0.1"
                min="1.1"
                max="100"
                disabled={phase === 'flying'}
                value={autoCashout}
                onChange={(e) => setAutoCashout(Math.max(1.1, Number(e.target.value) || 2))}
                style={{
                  width: 68,
                  padding: '6px 8px',
                  borderRadius: 8,
                  background: '#0b101b',
                  color: '#ffe18c',
                  border: '1px solid rgba(245,196,81,0.35)',
                }}
              />
            </label>
          </div>

          {phase === 'flying' ? (
            <button
              type="button"
              onClick={cashOut}
              style={{
                padding: '11px 28px',
                borderRadius: 10,
                border: 'none',
                background: '#10b981',
                color: '#04120d',
                fontWeight: 900,
                fontSize: 15,
                cursor: 'pointer',
              }}
            >
              CASH OUT ({formatCredits(Math.round(betCredits * 100 * mult))})
            </button>
          ) : (
            <button type="button" className="gold-btn font-display" onClick={startRound} style={{ padding: '11px 28px', fontSize: 14 }}>
              ЗАПУСТИТЬ ({betCredits})
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
