import { useEffect, useRef, useState } from 'react'
import { soundFx } from '../../lib/audio.ts'
import { formatCredits, postArcadeBet } from '../../lib/walletClient.ts'

interface Props {
  balanceCents: number
  onWalletUpdated: () => void
}

type RowCount = 8 | 12 | 16
type RiskLevel = 'low' | 'medium' | 'high'

const MULTIPLIERS: Record<RowCount, Record<RiskLevel, number[]>> = {
  8: {
    low: [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6],
    medium: [13, 3.0, 1.3, 0.7, 0.4, 0.7, 1.3, 3.0, 13],
    high: [29, 4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 29],
  },
  12: {
    low: [10, 3.0, 1.6, 1.4, 1.1, 1.0, 0.5, 1.0, 1.1, 1.4, 1.6, 3.0, 10],
    medium: [33, 11, 4.0, 2.0, 1.1, 0.6, 0.3, 0.6, 1.1, 2.0, 4.0, 11, 33],
    high: [170, 24, 8.1, 2.0, 0.7, 0.2, 0.2, 0.2, 0.7, 2.0, 8.1, 24, 170],
  },
  16: {
    low: [16, 9, 2.0, 1.4, 1.4, 1.2, 1.1, 1.0, 0.5, 1.0, 1.1, 1.2, 1.4, 1.4, 2.0, 9, 16],
    medium: [110, 41, 10, 5.0, 3.0, 1.5, 1.0, 0.5, 0.3, 0.5, 1.0, 1.5, 3.0, 5.0, 10, 41, 110],
    high: [1000, 130, 26, 9.0, 4.0, 2.0, 0.2, 0.2, 0.2, 0.2, 0.2, 2.0, 4.0, 9.0, 26, 130, 1000],
  },
}

interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  trail: { x: number; y: number }[]
  stakeCents: number
  risk: RiskLevel
  rows: RowCount
  row: number
  path: number[]
}

interface PegPulse {
  x: number
  y: number
  age: number
}

const W = 740
const H = 500

export function PlinkoGame({ balanceCents, onWalletUpdated }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const ballsRef = useRef<Ball[]>([])
  const pulsesRef = useRef<PegPulse[]>([])
  const bucketBounceRef = useRef<number[]>([])

  const [betCredits, setBetCredits] = useState(10)
  const [risk, setRisk] = useState<RiskLevel>('medium')
  const [rows, setRows] = useState<RowCount>(12)
  const [feed, setFeed] = useState<{ mult: number; winCents: number }[]>([])

  useEffect(() => {
    let raf = 0
    const pegStartY = 46
    const usableH = H - 110
    const rowGap = usableH / rows
    const maxCols = rows + 2
    const colGap = Math.min(46, (W - 70) / maxCols)

    const loop = () => {
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.clearRect(0, 0, W, H)

          // Radial background glow
          const bg = ctx.createRadialGradient(W / 2, H * 0.4, 30, W / 2, H * 0.5, W * 0.6)
          bg.addColorStop(0, 'rgba(30, 41, 59, 0.35)')
          bg.addColorStop(1, '#060912')
          ctx.fillStyle = bg
          ctx.fillRect(0, 0, W, H)

          // Draw pegs
          const pegRadius = rows === 16 ? 3.5 : rows === 12 ? 4.2 : 5
          for (let r = 0; r < rows; r++) {
            const pegsInRow = r + 3
            const rowWidth = (pegsInRow - 1) * colGap
            const startX = W / 2 - rowWidth / 2
            const y = pegStartY + r * rowGap
            for (let c = 0; c < pegsInRow; c++) {
              const x = startX + c * colGap
              ctx.beginPath()
              ctx.arc(x, y, pegRadius, 0, Math.PI * 2)
              ctx.fillStyle = '#e2e8f0'
              ctx.fill()
            }
          }

          // Peg hit shockwaves
          const nextPulses: PegPulse[] = []
          for (const p of pulsesRef.current) {
            p.age += 0.08
            if (p.age < 1) {
              ctx.beginPath()
              ctx.arc(p.x, p.y, pegRadius + p.age * 14, 0, Math.PI * 2)
              ctx.strokeStyle = `rgba(245, 196, 81, ${1 - p.age})`
              ctx.lineWidth = 2
              ctx.stroke()
              nextPulses.push(p)
            }
          }
          pulsesRef.current = nextPulses

          // Draw multiplier buckets
          const mults = MULTIPLIERS[rows][risk]
          const bucketY = pegStartY + rows * rowGap + 16
          const bucketW = colGap - 4
          const totalW = mults.length * colGap
          const bucketStartX = W / 2 - totalW / 2
          for (let i = 0; i < mults.length; i++) {
            const bounce = bucketBounceRef.current[i] ?? 0
            if (bounce > 0) bucketBounceRef.current[i] = Math.max(0, bounce - 0.6)
            const x = bucketStartX + i * colGap + 2
            const y = bucketY + bounce
            const m = mults[i]!

            ctx.fillStyle = m >= 10 ? '#dc2626' : m >= 2 ? '#ea580c' : m >= 1 ? '#d97706' : '#1e293b'
            ctx.beginPath()
            ctx.roundRect(x, y, bucketW, 30, 6)
            ctx.fill()
            ctx.strokeStyle = 'rgba(255,255,255,0.2)'
            ctx.lineWidth = 1
            ctx.stroke()

            ctx.fillStyle = '#fff'
            ctx.font = `bold ${rows === 16 ? 9 : 11}px Montserrat, sans-serif`
            ctx.textAlign = 'center'
            ctx.fillText(m >= 100 ? `${m}` : `${m}×`, x + bucketW / 2, y + 19)
          }

          // Update & draw balls with comet trails
          const active: Ball[] = []
          const ballR = rows === 16 ? 5.8 : 7.2
          for (const b of ballsRef.current) {
            b.trail.push({ x: b.x, y: b.y })
            if (b.trail.length > 8) b.trail.shift()

            b.vy += 0.25
            b.x += b.vx
            b.y += b.vy

            const nextRowY = pegStartY + b.row * rowGap
            if (b.row < b.rows && b.y >= nextRowY - 4) {
              const dir = b.path[b.row] ?? (Math.random() < 0.5 ? -1 : 1)
              const targetOffset = (b.path.slice(0, b.row + 1).reduce((s, d) => s + d, 0) * colGap) / 2
              const desiredX = W / 2 + targetOffset
              b.vx = (desiredX - b.x) * 0.16 + dir * 0.65
              b.vy = 1.45
              pulsesRef.current.push({ x: b.x, y: nextRowY, age: 0 })
              b.row++
              soundFx.play('button', 0.09)
            }

            // Comet trail
            for (let t = 0; t < b.trail.length; t++) {
              const pt = b.trail[t]!
              const alpha = ((t + 1) / b.trail.length) * 0.45
              ctx.beginPath()
              ctx.arc(pt.x, pt.y, ballR * ((t + 1) / b.trail.length), 0, Math.PI * 2)
              ctx.fillStyle = `rgba(245, 196, 81, ${alpha})`
              ctx.fill()
            }

            // Ball body
            ctx.beginPath()
            ctx.arc(b.x, b.y, ballR, 0, Math.PI * 2)
            ctx.fillStyle = '#ffe18c'
            ctx.fill()
            ctx.strokeStyle = '#f59e0b'
            ctx.lineWidth = 2
            ctx.stroke()

            if (b.y >= bucketY) {
              const rights = b.path.filter((d) => d > 0).length
              const bucketIdx = Math.max(0, Math.min(MULTIPLIERS[b.rows][b.risk].length - 1, rights))
              bucketBounceRef.current[bucketIdx] = 6
              const m = MULTIPLIERS[b.rows][b.risk][bucketIdx]!
              const winCents = Math.round(b.stakeCents * m)
              soundFx.play(m >= 4 ? 'bigwin' : m >= 1 ? 'win' : 'error', 0.4)
              setFeed((f) => [{ mult: m, winCents }, ...f.slice(0, 7)])
              void postArcadeBet('Plinko Pro', b.stakeCents, winCents, `${b.rows}R ${b.risk.toUpperCase()} ×${m}`).then(
                () => onWalletUpdated(),
              )
            } else {
              active.push(b)
            }
          }
          ballsRef.current = active
        }
      }
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [risk, rows, onWalletUpdated])

  function dropBalls(count: number) {
    const singleStake = Math.round(betCredits * 100)
    if (balanceCents < singleStake * count) {
      soundFx.play('error')
      return
    }
    for (let i = 0; i < count; i++) {
      window.setTimeout(() => {
        const path = Array.from({ length: rows }, () => (Math.random() < 0.5 ? -1 : 1))
        ballsRef.current.push({
          x: W / 2 + (Math.random() - 0.5) * 6,
          y: 14,
          vx: 0,
          vy: 1,
          trail: [],
          stakeCents: singleStake,
          risk,
          rows,
          row: 0,
          path,
        })
      }, i * 110)
    }
  }

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1020, margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
          <div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 21, color: '#ffe18c' }}>
              PLINKO PRO (8 / 12 / 16 РЯДОВ)
            </h2>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>
              До ×1000 на 16 рядах High • Световые кольца на пинах и отскок корзин
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 4 }}>
              {([8, 12, 16] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRows(r)}
                  className={rows === r ? 'gold-btn' : 'secondary-btn'}
                  style={{ padding: '5px 10px', fontSize: 11 }}
                >
                  {r} рядов
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              {(['low', 'medium', 'high'] as const).map((rk) => (
                <button
                  key={rk}
                  type="button"
                  onClick={() => setRisk(rk)}
                  className={risk === rk ? 'gold-btn' : 'secondary-btn'}
                  style={{ padding: '5px 10px', fontSize: 11, textTransform: 'uppercase' }}
                >
                  {rk}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Feed Strip */}
        <div style={{ display: 'flex', gap: 8, minHeight: 28, marginBottom: 10, flexWrap: 'wrap' }}>
          {feed.length === 0 ? (
            <span style={{ fontSize: 12, color: '#64748b' }}>История шариков появится здесь...</span>
          ) : (
            feed.map((item, idx) => (
              <span
                key={idx}
                style={{
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 800,
                  background: item.mult >= 2 ? 'rgba(16,185,129,0.18)' : 'rgba(255,255,255,0.06)',
                  color: item.mult >= 2 ? '#34d399' : '#cbd5e1',
                  border: `1px solid ${item.mult >= 2 ? 'rgba(16,185,129,0.35)' : 'rgba(255,255,255,0.1)'}`,
                }}
              >
                ×{item.mult} ({formatCredits(item.winCents)})
              </span>
            ))
          )}
        </div>

        <div style={{ background: '#060912', borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden' }}>
          <canvas ref={canvasRef} width={W} height={H} style={{ width: '100%', maxWidth: W, display: 'block', margin: '0 auto' }} />
        </div>

        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>Ставка:</span>
            {[5, 10, 25, 50, 100].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setBetCredits(v)}
                className={betCredits === v ? 'gold-btn' : 'secondary-btn'}
                style={{ padding: '7px 12px', fontSize: 12 }}
              >
                {v}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="secondary-btn" onClick={() => dropBalls(5)} style={{ padding: '10px 16px', fontSize: 13 }}>
              5× ЗАЛП ({betCredits * 5})
            </button>
            <button type="button" className="gold-btn font-display" onClick={() => dropBalls(1)} style={{ padding: '10px 26px', fontSize: 14 }}>
              БРОСИТЬ ШАР ({betCredits})
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
