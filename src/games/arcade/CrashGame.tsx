import { useEffect, useRef, useState } from 'react'
import { soundFx } from '../../lib/audio.ts'
import { formatCredits, postArcadeBet } from '../../lib/walletClient.ts'

interface Props {
  balanceCents: number
  onWalletUpdated: () => void
}

function sampleCrashPoint(): number {
  const r = Math.random()
  if (r < 0.03) return 1.0
  return Math.max(1.01, Math.min(100, Math.floor((0.97 / (1 - r)) * 100) / 100))
}

interface Star {
  x: number
  y: number
  r: number
  speed: number
  alpha: number
}

function drawVostokRocketAndGagarin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  t: number,
  mode: 'idle' | 'flying' | 'cashed' | 'crashed',
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)

  if (mode === 'crashed') {
    // Fireball explosion
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 2
      const dist = 12 + (i % 3) * 14
      ctx.beginPath()
      ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, 10 + (i % 4) * 3, 0, Math.PI * 2)
      ctx.fillStyle = i % 2 === 0 ? 'rgba(239,68,68,0.85)' : 'rgba(251,191,36,0.8)'
      ctx.fill()
    }
    ctx.restore()
    return
  }

  // Animated plasma exhaust flame (pointing left/down behind rocket tail)
  if (mode === 'flying') {
    const flicker = 1 + Math.sin(t * 45) * 0.22
    const flameGrad = ctx.createLinearGradient(-22, 0, -68 * flicker, 0)
    flameGrad.addColorStop(0, '#fff7ed')
    flameGrad.addColorStop(0.35, '#fbbf24')
    flameGrad.addColorStop(0.75, '#f97316')
    flameGrad.addColorStop(1, 'rgba(239, 68, 68, 0)')
    ctx.beginPath()
    ctx.moveTo(-22, -7)
    ctx.lineTo(-70 * flicker, 0)
    ctx.lineTo(-22, 7)
    ctx.closePath()
    ctx.fillStyle = flameGrad
    ctx.fill()
  }

  // Side Vostok strap-on boosters
  ctx.fillStyle = '#94a3b8'
  ctx.beginPath()
  ctx.moveTo(-22, -13)
  ctx.lineTo(2, -9)
  ctx.lineTo(-18, -5)
  ctx.closePath()
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(-22, 13)
  ctx.lineTo(2, 9)
  ctx.lineTo(-18, 5)
  ctx.closePath()
  ctx.fill()

  // Main Rocket Fuselage
  const bodyGrad = ctx.createLinearGradient(0, -10, 0, 10)
  bodyGrad.addColorStop(0, '#f8fafc')
  bodyGrad.addColorStop(0.5, '#cbd5e1')
  bodyGrad.addColorStop(1, '#64748b')
  ctx.fillStyle = bodyGrad
  ctx.beginPath()
  ctx.moveTo(32, 0)
  ctx.quadraticCurveTo(18, -11, -20, -9)
  ctx.lineTo(-24, 0)
  ctx.lineTo(-20, 9)
  ctx.quadraticCurveTo(18, 11, 32, 0)
  ctx.closePath()
  ctx.fill()

  // Nose cone (Soviet crimson tip)
  ctx.fillStyle = '#dc2626'
  ctx.beginPath()
  ctx.moveTo(32, 0)
  ctx.quadraticCurveTo(22, -6, 16, -6.8)
  ctx.lineTo(16, 6.8)
  ctx.quadraticCurveTo(22, 6, 32, 0)
  ctx.closePath()
  ctx.fill()

  // "CCCP" / Red Star stripe
  ctx.fillStyle = '#dc2626'
  ctx.fillRect(-12, -8, 4, 16)

  // Porthole with Yuri Gagarin inside!
  ctx.beginPath()
  ctx.arc(2, 0, 8.5, 0, Math.PI * 2)
  ctx.fillStyle = '#0f172a'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#f5c451'
  ctx.stroke()

  // Helmeted Gagarin miniature face inside porthole
  ctx.beginPath()
  ctx.arc(2, 0, 6.2, 0, Math.PI * 2)
  ctx.fillStyle = '#f8fafc' // white cosmonaut helmet
  ctx.fill()
  // Visor face
  ctx.beginPath()
  ctx.arc(3.2, 0, 4.1, 0, Math.PI * 2)
  ctx.fillStyle = '#f0c8ae'
  ctx.fill()
  // Smile & eyes
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(3.2, -2, 1.3, 1.3)
  ctx.fillRect(3.2, 1, 1.3, 1.3)
  ctx.beginPath()
  ctx.arc(2, 0, 2.5, -0.7, 0.7)
  ctx.strokeStyle = '#991b1b'
  ctx.lineWidth = 1
  ctx.stroke()

  // Parachute if cashed out safely!
  if (mode === 'cashed') {
    ctx.save()
    ctx.rotate(-angle)
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(0, -10)
    ctx.lineTo(-18, -36)
    ctx.moveTo(0, -10)
    ctx.lineTo(18, -36)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, -36, 20, Math.PI, 0)
    ctx.fillStyle = '#f97316'
    ctx.fill()
    ctx.restore()
  }

  ctx.restore()
}

export function CrashGame({ balanceCents, onWalletUpdated }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number>(0)
  const starsRef = useRef<Star[]>(
    Array.from({ length: 80 }, () => ({
      x: Math.random() * 880,
      y: Math.random() * 340,
      r: 0.6 + Math.random() * 1.8,
      speed: 0.4 + Math.random() * 1.6,
      alpha: 0.35 + Math.random() * 0.65,
    })),
  )

  const [betCredits, setBetCredits] = useState(10)
  const [autoCashout, setAutoCashout] = useState(2.0)
  const [phase, setPhase] = useState<'idle' | 'flying' | 'cashed' | 'crashed'>('idle')
  const [mult, setMult] = useState(1.0)
  const [history, setHistory] = useState<number[]>([2.41, 5.18, 1.19, 8.75, 1.64, 3.05])
  const [callout, setCallout] = useState('Корабль «Восток-1» на стартовом столе. Гагарин готов!')

  const stateRef = useRef({
    phase: 'idle' as 'idle' | 'flying' | 'cashed' | 'crashed',
    startTime: 0,
    crashAt: 2.0,
    stakeCents: 0,
    cashedOut: false,
    autoTarget: 2.0,
  })

  function drawScene(curMult: number, mode: 'idle' | 'flying' | 'cashed' | 'crashed') {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width
    const h = canvas.height
    const t = performance.now() / 1000

    // Space gradient shifting from Baikonur twilight to deep cosmos as multiplier rises
    const spaceMix = Math.min(1, (curMult - 1) / 3)
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#02040a')
    sky.addColorStop(0.65, spaceMix > 0.5 ? '#060c1f' : '#0b1833')
    sky.addColorStop(1, spaceMix > 0.7 ? '#091126' : '#162d54')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)

    // Parallax stars
    for (const s of starsRef.current) {
      if (mode === 'flying') {
        s.x -= s.speed * (1 + spaceMix * 2.4)
        s.y += s.speed * 0.45
        if (s.x < 0) s.x = w
        if (s.y > h) s.y = 0
      }
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255,255,255,${s.alpha})`
      ctx.fill()
    }

    // Curved Earth Horizon glow at bottom
    const earthY = h + 165 + spaceMix * 75
    ctx.beginPath()
    ctx.arc(w * 0.5, earthY, 240, Math.PI * 1.15, Math.PI * 1.85)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)'
    ctx.lineWidth = 10
    ctx.stroke()

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'
    ctx.lineWidth = 1
    for (let i = 1; i <= 4; i++) {
      const y = (h / 5) * i
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }

    // Trajectory coordinates
    const startX = 76
    const startY = h - 46
    const progress = mode === 'idle' ? 0 : Math.min(1, Math.log(curMult) / Math.log(Math.max(2.6, curMult * 1.32)))
    const rocketX = startX + progress * (w - 190)
    const rocketY = startY - Math.min(h - 105, Math.pow(Math.max(0, curMult - 1), 0.78) * 72)

    // Launchpad gantry
    ctx.strokeStyle = 'rgba(148,163,184,0.35)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(startX - 24, h - 18)
    ctx.lineTo(startX + 24, h - 18)
    ctx.moveTo(startX - 18, h - 18)
    ctx.lineTo(startX - 14, h - 78)
    ctx.stroke()

    // Flight trajectory arc
    if (mode !== 'idle') {
      const grad = ctx.createLinearGradient(startX, startY, rocketX, rocketY)
      grad.addColorStop(0, '#f5c451')
      grad.addColorStop(0.6, '#f97316')
      grad.addColorStop(1, mode === 'crashed' ? '#ef4444' : '#34d399')

      ctx.beginPath()
      ctx.moveTo(startX, startY)
      ctx.quadraticCurveTo(startX + (rocketX - startX) * 0.55, startY, rocketX, rocketY)
      ctx.strokeStyle = grad
      ctx.lineWidth = 5
      ctx.stroke()
    }

    // Rocket + Gagarin angle tangent
    const dx = Math.max(1, rocketX - startX)
    const dy = startY - rocketY
    const angle = mode === 'idle' ? -Math.PI / 2 : -Math.atan2(dy * 1.15, dx)

    drawVostokRocketAndGagarin(ctx, rocketX, rocketY, angle, t, mode)

    // Speech tag beside rocket
    if (mode === 'flying' && curMult < 1.6) {
      ctx.fillStyle = '#ffe18c'
      ctx.font = 'bold 13px Orbitron, sans-serif'
      ctx.fillText('ПОЕХАЛИ!', rocketX + 34, rocketY - 18)
    }
  }

  useEffect(() => {
    drawScene(1.0, 'idle')
    return () => cancelAnimationFrame(rafRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function settleRound(winCents: number, note: string, finalCrash: number) {
    const stake = stateRef.current.stakeCents
    setHistory((h) => [finalCrash, ...h.slice(0, 11)])
    await postArcadeBet('Crash (Восток-1)', stake, winCents, note)
    onWalletUpdated()
  }

  function startRound() {
    if (stateRef.current.phase === 'flying') return
    const stakeCents = Math.round(betCredits * 100)
    if (balanceCents < stakeCents) {
      soundFx.play('error')
      setCallout('Недостаточно кредитов! Нажмите +1,000 в шапке.')
      return
    }
    soundFx.play('spin', 0.5)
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
    setCallout('Гагарин: «ПОЕХАЛИ!» — Нажмите КАТАПУЛЬТА до крушения!')

    const tick = () => {
      const st = stateRef.current
      if (st.phase !== 'flying') return
      const elapsedSec = (performance.now() - st.startTime) / 1000
      const cur = Math.floor(Math.exp(0.15 * elapsedSec) * 100) / 100

      if (!st.cashedOut && st.autoTarget >= 1.01 && cur >= st.autoTarget) {
        st.cashedOut = true
        st.phase = 'cashed'
        const winCents = Math.round(st.stakeCents * st.autoTarget)
        setPhase('cashed')
        setMult(st.autoTarget)
        drawScene(st.autoTarget, 'cashed')
        soundFx.play('bigwin', 0.65)
        setCallout(`Успешное приземление на ×${st.autoTarget.toFixed(2)}! Выигрыш ${formatCredits(winCents)}`)
        void settleRound(winCents, `Auto Cashout ×${st.autoTarget.toFixed(2)} (краш ×${st.crashAt})`, st.crashAt)
        return
      }

      if (cur >= st.crashAt) {
        st.phase = 'crashed'
        setPhase('crashed')
        setMult(st.crashAt)
        drawScene(st.crashAt, 'crashed')
        soundFx.play('error', 0.65)
        setCallout(`Авария ступени на ×${st.crashAt.toFixed(2)}!`)
        void settleRound(0, `Краш на ×${st.crashAt.toFixed(2)}`, st.crashAt)
        return
      }

      setMult(cur)
      drawScene(cur, 'flying')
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
    drawScene(cur, 'cashed')
    soundFx.play('bigwin', 0.65)
    setCallout(`Катапульта сработала на ×${cur.toFixed(2)}! Выигрыш ${formatCredits(winCents)}`)
    void settleRound(winCents, `Cashout ×${cur.toFixed(2)} (краш ×${st.crashAt})`, st.crashAt)
  }

  const altitudeKm = Math.round((mult - 1) * 115)
  const velocityKms = (7.8 * Math.min(2.5, 0.4 + (mult - 1) * 0.45)).toFixed(2)

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1040, margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: 20 }}>
        {/* Header + History */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Gagarin Cosmonaut Badge */}
            <svg width="46" height="46" viewBox="0 0 64 64" style={{ borderRadius: '50%', background: '#0b1833', border: '2px solid #f5c451', flexShrink: 0 }}>
              <circle cx="32" cy="34" r="22" fill="#f8fafc" />
              <circle cx="32" cy="35" r="15" fill="#f0c8ae" />
              <path d="M 18 28 Q 32 16 46 28" fill="#1e293b" />
              <circle cx="27" cy="34" r="2.1" fill="#0f172a" />
              <circle cx="37" cy="34" r="2.1" fill="#0f172a" />
              <path d="M 26 42 Q 32 47 38 42" fill="none" stroke="#991b1b" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="21" y="13" width="22" height="6" rx="3" fill="#dc2626" />
              <text x="32" y="18" textAnchor="middle" fill="#fff" fontSize="5.5" fontWeight="bold">СССР</text>
            </svg>
            <div>
              <h2 className="font-display" style={{ margin: 0, fontSize: 20, color: '#ffe18c' }}>
                ВОСТОК-1 • ГАГАРИН CRASH
              </h2>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>Запуск ракеты с Юрием Гагариным • Катапультируйтесь до взрыва!</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {history.map((h, i) => (
              <span
                key={i}
                style={{
                  padding: '4px 9px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 800,
                  background: h >= 2 ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)',
                  color: h >= 2 ? '#34d399' : '#f87171',
                  border: `1px solid ${h >= 2 ? 'rgba(16,185,129,0.35)' : 'rgba(239,68,68,0.35)'}`,
                }}
              >
                ×{h.toFixed(2)}
              </span>
            ))}
          </div>
        </div>

        {/* Space Canvas + Telemetry Overlay */}
        <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(245,196,81,0.3)' }}>
          <canvas ref={canvasRef} width={880} height={340} style={{ width: '100%', height: 320, display: 'block' }} />

          {/* Telemetry Left Box */}
          <div
            style={{
              position: 'absolute',
              top: 14,
              left: 14,
              padding: '8px 12px',
              borderRadius: 10,
              background: 'rgba(6, 10, 20, 0.78)',
              border: '1px solid rgba(255,255,255,0.1)',
              fontSize: 11,
              lineHeight: 1.6,
              color: '#cbd5e1',
            }}
          >
            <div>ВЫСОТА: <b style={{ color: '#38bdf8' }}>{altitudeKm} км</b></div>
            <div>СКОРОСТЬ: <b style={{ color: '#f5c451' }}>{velocityKms} км/с</b></div>
            <div>СТАТУС: <b style={{ color: phase === 'crashed' ? '#ef4444' : '#34d399' }}>{phase.toUpperCase()}</b></div>
          </div>

          {/* Center Multiplier */}
          <div
            className="font-display"
            style={{
              position: 'absolute',
              top: 18,
              left: '50%',
              transform: 'translateX(-50%)',
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                fontSize: 52,
                fontWeight: 900,
                color: phase === 'crashed' ? '#ef4444' : phase === 'cashed' ? '#34d399' : '#ffe18c',
                textShadow: '0 6px 24px rgba(0,0,0,0.85)',
              }}
            >
              ×{mult.toFixed(2)}
            </div>
          </div>

          {/* Callout Strip */}
          <div
            style={{
              position: 'absolute',
              bottom: 12,
              left: '50%',
              transform: 'translateX(-50%)',
              padding: '5px 14px',
              borderRadius: 999,
              background: 'rgba(6, 10, 20, 0.85)',
              border: '1px solid rgba(245,196,81,0.35)',
              fontSize: 12,
              fontWeight: 700,
              color: '#f8fafc',
              whiteSpace: 'nowrap',
            }}
          >
            {callout}
          </div>
        </div>

        {/* Control Deck */}
        <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>Ставка:</span>
            {[5, 10, 25, 50, 100, 250].map((v) => (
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
              Авто-выход:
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
                padding: '12px 28px',
                borderRadius: 10,
                border: 'none',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                color: '#fff',
                fontWeight: 900,
                fontSize: 15,
                cursor: 'pointer',
                boxShadow: '0 6px 20px rgba(16,185,129,0.4)',
              }}
            >
              КАТАПУЛЬТА ({formatCredits(Math.round(betCredits * 100 * mult))})
            </button>
          ) : (
            <button type="button" className="gold-btn font-display" onClick={startRound} style={{ padding: '12px 30px', fontSize: 14 }}>
              ПУСК РАКЕТЫ ({betCredits})
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
