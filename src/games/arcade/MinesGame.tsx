import { useState } from 'react'
import { soundFx } from '../../lib/audio.ts'
import { formatCredits, postArcadeBet } from '../../lib/walletClient.ts'

interface Props {
  balanceCents: number
  onWalletUpdated: () => void
}

function calcMinesMultiplier(mines: number, revealed: number): number {
  if (revealed === 0) return 1
  let prob = 1
  for (let i = 0; i < revealed; i++) {
    prob *= (25 - mines - i) / (25 - i)
  }
  return Math.max(1.01, Math.floor((0.97 / prob) * 100) / 100)
}

export function MinesGame({ balanceCents, onWalletUpdated }: Props) {
  const [betCredits, setBetCredits] = useState(10)
  const [minesCount, setMinesCount] = useState(5)
  const [phase, setPhase] = useState<'idle' | 'playing' | 'boom' | 'cashed'>('idle')
  const [mineSet, setMineSet] = useState<Set<number>>(new Set())
  const [revealed, setRevealed] = useState<Set<number>>(new Set())
  const [stakeCents, setStakeCents] = useState(0)
  const [status, setStatus] = useState('Выберите количество мин (1–24) и нажмите Старт')

  function startGame() {
    const bet = Math.round(betCredits * 100)
    if (balanceCents < bet) {
      soundFx.play('error')
      setStatus('Недостаточно кредитов!')
      return
    }
    const indices = Array.from({ length: 25 }, (_, i) => i)
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[indices[i], indices[j]] = [indices[j]!, indices[i]!]
    }
    setMineSet(new Set(indices.slice(0, minesCount)))
    setRevealed(new Set())
    setStakeCents(bet)
    setPhase('playing')
    soundFx.play('open', 0.45)
    setStatus('Открывайте клетки с алмазами. В любой момент можно забрать выигрыш!')
  }

  async function pickTile(idx: number) {
    if (phase !== 'playing' || revealed.has(idx)) return
    if (mineSet.has(idx)) {
      const next = new Set(revealed)
      next.add(idx)
      setRevealed(next)
      setPhase('boom')
      soundFx.play('error', 0.7)
      setStatus('БОМБА! Ставка сгорела.')
      await postArcadeBet('Mines', stakeCents, 0, `Мина на ${revealed.size + 1}-м шаге (${minesCount} мин)`)
      onWalletUpdated()
      return
    }

    const next = new Set(revealed)
    next.add(idx)
    setRevealed(next)
    const curMult = calcMinesMultiplier(minesCount, next.size)
    soundFx.play('cash', 0.45)

    if (next.size >= 25 - minesCount) {
      const winCents = Math.round(stakeCents * curMult)
      setPhase('cashed')
      soundFx.play('bigwin', 0.65)
      setStatus(`ВСЕ АЛМАЗЫ ОТКРЫТЫ! Выигрыш ${formatCredits(winCents)} (×${curMult.toFixed(2)})`)
      await postArcadeBet('Mines', stakeCents, winCents, `Полная очистка ×${curMult.toFixed(2)}`)
      onWalletUpdated()
    } else {
      setStatus(`Текущий множитель: ×${curMult.toFixed(2)} (${formatCredits(Math.round(stakeCents * curMult))})`)
    }
  }

  async function cashOut() {
    if (phase !== 'playing' || revealed.size === 0) return
    const mult = calcMinesMultiplier(minesCount, revealed.size)
    const winCents = Math.round(stakeCents * mult)
    setPhase('cashed')
    soundFx.play('win', 0.65)
    setStatus(`Забрали ${formatCredits(winCents)} (×${mult.toFixed(2)})!`)
    await postArcadeBet('Mines', stakeCents, winCents, `Cashout ×${mult.toFixed(2)} (${revealed.size} клеток)`)
    onWalletUpdated()
  }

  const curMult = calcMinesMultiplier(minesCount, revealed.size)

  return (
    <div style={{ padding: 24, maxWidth: 880, margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: 22, display: 'grid', gridTemplateColumns: '280px 1fr', gap: 22 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 20, color: '#ffe18c' }}>
              MINES 5×5
            </h2>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>Тактический сапёр с живым множителем</div>
          </div>

          <div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 6 }}>Ставка</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[5, 10, 25, 50, 100].map((v) => (
                <button
                  key={v}
                  type="button"
                  disabled={phase === 'playing'}
                  onClick={() => setBetCredits(v)}
                  className={betCredits === v ? 'gold-btn' : 'secondary-btn'}
                  style={{ padding: '6px 10px', fontSize: 12 }}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 6 }}>Количество мин: {minesCount}</div>
            <input
              type="range"
              min={1}
              max={24}
              disabled={phase === 'playing'}
              value={minesCount}
              onChange={(e) => setMinesCount(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <div style={{ padding: 12, borderRadius: 10, background: 'rgba(255,255,255,0.04)', fontSize: 12 }}>
            <div>Следующий шаг: <b style={{ color: '#ffe18c' }}>×{calcMinesMultiplier(minesCount, revealed.size + 1).toFixed(2)}</b></div>
            <div style={{ marginTop: 4, color: '#94a3b8' }}>{status}</div>
          </div>

          {phase === 'playing' ? (
            <button
              type="button"
              disabled={revealed.size === 0}
              onClick={() => void cashOut()}
              style={{
                padding: '11px 16px',
                borderRadius: 10,
                border: 'none',
                background: revealed.size > 0 ? '#10b981' : '#334155',
                color: '#04120d',
                fontWeight: 800,
                cursor: revealed.size > 0 ? 'pointer' : 'not-allowed',
              }}
            >
              ЗАБРАТЬ ({formatCredits(Math.round(stakeCents * curMult))})
            </button>
          ) : (
            <button type="button" className="gold-btn font-display" onClick={startGame} style={{ padding: '11px 16px', fontSize: 14 }}>
              СТАРТ ({betCredits})
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10 }}>
          {Array.from({ length: 25 }, (_, i) => {
            const isRev = revealed.has(i)
            const isMine = mineSet.has(i)
            const showEnd = phase === 'boom' || phase === 'cashed'
            let bg = 'rgba(255,255,255,0.06)'
            let label = '?'
            if (isRev && !isMine) {
              bg = 'rgba(16,185,129,0.22)'
              label = '💎'
            } else if (showEnd && isMine) {
              bg = isRev ? 'rgba(239,68,68,0.45)' : 'rgba(239,68,68,0.18)'
              label = '💣'
            } else if (showEnd && !isMine) {
              bg = 'rgba(255,255,255,0.03)'
              label = '💎'
            }
            return (
              <button
                key={i}
                type="button"
                disabled={phase !== 'playing' || isRev}
                onClick={() => void pickTile(i)}
                style={{
                  aspectRatio: '1',
                  borderRadius: 12,
                  border: isRev ? '1px solid rgba(245,196,81,0.5)' : '1px solid rgba(255,255,255,0.1)',
                  background: bg,
                  fontSize: 26,
                  cursor: phase === 'playing' && !isRev ? 'pointer' : 'default',
                  color: '#fff',
                  transition: 'transform 0.1s ease',
                }}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
