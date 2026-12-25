import { useEffect, useRef, useState } from 'react'
import { soundFx } from '../../lib/audio.ts'
import { formatCredits, postArcadeBet } from '../../lib/walletClient.ts'

interface Props {
  balanceCents: number
  onWalletUpdated: () => void
}

const MULTIPLIERS: Record<'low' | 'medium' | 'high', number[]> = {
  low: [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6],
  medium: [13, 3.0, 1.3, 0.7, 0.4, 0.7, 1.3, 3.0, 13],
  high: [29, 4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 29],
}

interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  stakeCents: number
  risk: 'low' | 'medium' | 'high'
  row: number
  path: number[] // -1 left, +1 right at each row
}

const ROWS = 8
const W = 680
const H = 430

export function PlinkoGame({ balanceCents, onWalletUpdated }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const ballsRef = useRef<Ball[]>([])
  const [betCredits, setBetCredits] = useState(10)
  const [risk, setRisk] = useState<'low' | 'medium' | 'high'>('medium')
  const [lastResult, setLastResult] = useState('Бросьте шарик через пирамиду колышков')

  useEffect(() => {
    let raf = 0
    const pegStartY = 58
    const rowGap = 38
    const colGap = 46

    const loop = () => {
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.clearRect(0, 0, W, H)

          // Draw pegs
          for (let r = 0; r < ROWS; r++) {
            const pegsInRow = r + 3
            const rowWidth = (pegsInRow - 1) * colGap
            const startX = W / 2 - rowWidth / 2
            const y = pegStartY + r * rowGap
            for (let c = 0; c < pegsInRow; c++) {
              const x = startX + c * colGap
              ctx.beginPath()
              ctx.arc(x, y, 4.5, 0, Math.PI * 2)
              ctx.fillStyle = '#cbd5e1'
              ctx.fill()
            }
          }

          // Draw multiplier buckets
          const mults = MULTIPLIERS[risk]
          const bucketY = pegStartY + ROWS * rowGap + 18
          const bucketW = colGap - 4
          const totalW = mults.length * colGap
          const bucketStartX = W / 2 - totalW / 2
          for (let i = 0; i < mults.length; i++) {
            const x = bucketStartX + i * colGap + 2
            const m = mults[i]!
            ctx.fillStyle = m >= 3 ? '#dc2626' : m >= 1 ? '#d97706' : '#1e293b'
            ctx.beginPath()
            ctx.roundRect(x, bucketY, bucketW, 30, 6)
            ctx.fill()
            ctx.fillStyle = '#fff'
            ctx.font = 'bold 11px Montserrat, sans-serif'
            ctx.textAlign = 'center'
            ctx.fillText(`${m}×`, x + bucketW / 2, bucketY + 19)
          }

          // Update & draw balls
          const active: Ball[] = []
          for (const b of ballsRef.current) {
            b.vy += 0.24
            b.x += b.vx
            b.y += b.vy

            const nextRowY = pegStartY + b.row * rowGap
            if (b.row < ROWS && b.y >= nextRowY - 6) {
              const dir = b.path[b.row] ?? (Math.random() < 0.5 ? -1 : 1)
              b.vx = dir * 1.45 + (Math.random() - 0.5) * 0.2
              b.vy = 1.6
              b.row++
              soundFx.play('button', 0.12)
            }

            ctx.beginPath()
            ctx.arc(b.x, b.y, 7.5, 0, Math.PI * 2)
            ctx.fillStyle = '#ffe18c'
            ctx.fill()
            ctx.strokeStyle = '#f59e0b'
            ctx.lineWidth = 2
            ctx.stroke()

            if (b.y >= bucketY) {
              const rights = b.path.filter((d) => d > 0).length
              const bucketIdx = Math.max(0, Math.min(MULTIPLIERS[b.risk].length - 1, rights))
              const m = MULTIPLIERS[b.risk][bucketIdx]!
              const winCents = Math.round(b.stakeCents * m)
              soundFx.play(m >= 3 ? 'bigwin' : m >= 1 ? 'win' : 'error', 0.45)
              setLastResult(`Корзина ×${m} — выплата ${formatCredits(winCents)}`)
              void postArcadeBet('Plinko', b.stakeCents, winCents, `${b.risk.toUpperCase()} ×${m}`).then(() => {
                onWalletUpdated()
              })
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
  }, [risk, onWalletUpdated])

  function dropBall() {
    const stakeCents = Math.round(betCredits * 100)
    if (balanceCents < stakeCents) {
      soundFx.play('error')
      setLastResult('Недостаточно кредитов для запуска шарика!')
      return
    }
    const path = Array.from({ length: ROWS }, () => (Math.random() < 0.5 ? -1 : 1))
    ballsRef.current.push({
      x: W / 2 + (Math.random() - 0.5) * 8,
      y: 20,
      vx: 0,
      vy: 1,
      stakeCents,
      risk,
      row: 0,
      path,
    })
  }

  return (
    <div style={{ padding: 24, maxWidth: 920, margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 22, color: '#ffe18c' }}>
              PLINKO PHYSICS
            </h2>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>{lastResult}</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['low', 'medium', 'high'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRisk(r)}
                className={risk === r ? 'gold-btn' : 'secondary-btn'}
                style={{ padding: '6px 12px', fontSize: 12, textTransform: 'uppercase' }}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div style={{ background: '#070b14', borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden' }}>
          <canvas ref={canvasRef} width={W} height={H} style={{ width: '100%', maxWidth: W, display: 'block', margin: '0 auto' }} />
        </div>

        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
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
          <button type="button" className="gold-btn font-display" onClick={dropBall} style={{ padding: '10px 26px', fontSize: 14 }}>
            БРОСИТЬ ШАР ({betCredits})
          </button>
        </div>
      </div>
    </div>
  )
}
