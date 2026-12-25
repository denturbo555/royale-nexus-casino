import { useState } from 'react'
import { pubUrl } from '../../lib/assets.ts'
import { soundFx } from '../../lib/audio.ts'
import { formatCredits, postArcadeBet, verifyProvablyFair } from '../../lib/walletClient.ts'

interface Props {
  balanceCents: number
  serverSeedHash: string
  nonce: number
  onWalletUpdated: () => void
}

export function CoinDiceGame({ balanceCents, serverSeedHash, nonce, onWalletUpdated }: Props) {
  const [betCredits, setBetCredits] = useState(10)

  // Coin Flip state (using KaniCasino coinHeads.webp / coinTails.webp)
  const [coinChoice, setCoinChoice] = useState<'heads' | 'tails'>('heads')
  const [coinSide, setCoinSide] = useState<'heads' | 'tails'>('heads')
  const [coinFlipping, setCoinFlipping] = useState(false)
  const [coinMsg, setCoinMsg] = useState('Выберите Орёл или Решка — выплата ×1.96')

  // Provably Fair Dice state
  const [chance, setChance] = useState(50)
  const [diceRoll, setDiceRoll] = useState<number | null>(null)
  const [diceMsg, setDiceMsg] = useState('Бросок 0.00–99.99. Выигрыш, если число ниже порога.')
  const [clientSeed, setClientSeed] = useState('royale-nexus-player')
  const [lastHmac, setLastHmac] = useState<string | null>(null)

  const diceMult = Math.floor((98 / chance) * 100) / 100

  async function flipCoin() {
    if (coinFlipping) return
    const stakeCents = Math.round(betCredits * 100)
    if (balanceCents < stakeCents) {
      soundFx.play('error')
      setCoinMsg('Недостаточно кредитов!')
      return
    }
    setCoinFlipping(true)
    soundFx.play('whoosh', 0.5)

    const pf = await verifyProvablyFair(clientSeed, nonce + 1)
    setLastHmac(pf.hmac)

    window.setTimeout(async () => {
      const landed: 'heads' | 'tails' = pf.floatVal < 0.5 ? 'heads' : 'tails'
      setCoinSide(landed)
      const won = landed === coinChoice
      const winCents = won ? Math.round(stakeCents * 1.96) : 0
      soundFx.play(won ? 'win' : 'error', 0.55)
      setCoinMsg(won ? `Выпал ${landed.toUpperCase()}! Выигрыш ${formatCredits(winCents)}` : `Выпал ${landed.toUpperCase()} — мимо.`)
      await postArcadeBet('Coin Flip', stakeCents, winCents, `Выбор: ${coinChoice}, выпало: ${landed}`)
      onWalletUpdated()
      setCoinFlipping(false)
    }, 550)
  }

  async function rollDice() {
    const stakeCents = Math.round(betCredits * 100)
    if (balanceCents < stakeCents) {
      soundFx.play('error')
      setDiceMsg('Недостаточно кредитов!')
      return
    }
    soundFx.play('spin', 0.4)

    const pf = await verifyProvablyFair(clientSeed, nonce + 1)
    setLastHmac(pf.hmac)
    setDiceRoll(pf.dice100)

    const won = pf.dice100 < chance
    const winCents = won ? Math.round(stakeCents * diceMult) : 0
    soundFx.play(won ? 'win' : 'error', 0.55)
    setDiceMsg(
      won
        ? `Выпало ${pf.dice100.toFixed(2)} (< ${chance})! Выплата ${formatCredits(winCents)} (×${diceMult})`
        : `Выпало ${pf.dice100.toFixed(2)} (>= ${chance}). Проигрыш.`,
    )
    await postArcadeBet('Provably Fair Dice', stakeCents, winCents, `Roll ${pf.dice100.toFixed(2)} < ${chance}`)
    onWalletUpdated()
  }

  return (
    <div style={{ padding: 24, maxWidth: 1020, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
      {/* Coin Flip */}
      <div className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 className="font-display" style={{ margin: 0, fontSize: 20, color: '#ffe18c' }}>
          COIN FLIP (KaniCasino Textures)
        </h2>

        <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 0' }}>
          <img
            src={coinSide === 'heads' ? pubUrl('assets/icons/coinHeads.webp') : pubUrl('assets/icons/coinTails.webp')}
            alt={coinSide}
            style={{
              width: 120,
              height: 120,
              objectFit: 'contain',
              transition: 'transform 0.5s ease',
              transform: coinFlipping ? 'rotateY(720deg) scale(1.1)' : 'rotateY(0deg)',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => setCoinChoice('heads')}
            className={coinChoice === 'heads' ? 'gold-btn' : 'secondary-btn'}
            style={{ padding: '8px 18px', fontSize: 13 }}
          >
            ОРЁЛ (HEADS)
          </button>
          <button
            type="button"
            onClick={() => setCoinChoice('tails')}
            className={coinChoice === 'tails' ? 'gold-btn' : 'secondary-btn'}
            style={{ padding: '8px 18px', fontSize: 13 }}
          >
            РЕШКА (TAILS)
          </button>
        </div>

        <div style={{ textAlign: 'center', fontSize: 13, color: '#cbd5e1', minHeight: 20 }}>{coinMsg}</div>

        <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
          {[5, 10, 25, 50, 100].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setBetCredits(v)}
              className={betCredits === v ? 'gold-btn' : 'secondary-btn'}
              style={{ padding: '6px 10px', fontSize: 12 }}
            >
              {v}
            </button>
          ))}
        </div>

        <button type="button" disabled={coinFlipping} className="gold-btn font-display" onClick={() => void flipCoin()} style={{ padding: '11px', fontSize: 14 }}>
          {coinFlipping ? 'ПОДБРАСЫВАЕМ...' : `БРОСИТЬ МОНЕТУ (${betCredits})`}
        </button>
      </div>

      {/* Provably Fair Dice */}
      <div className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 className="font-display" style={{ margin: 0, fontSize: 20, color: '#ffe18c' }}>
          PROVABLY FAIR DICE
        </h2>

        <div style={{ textAlign: 'center', padding: '10px 0' }}>
          <div className="font-display" style={{ fontSize: 44, fontWeight: 900, color: '#38bdf8' }}>
            {diceRoll !== null ? diceRoll.toFixed(2) : '50.00'}
          </div>
          <div style={{ fontSize: 12, color: '#94a3b8' }}>
            Шанс победы: <b>{chance}%</b> • Множитель: <b style={{ color: '#ffe18c' }}>×{diceMult}</b>
          </div>
        </div>

        <input
          type="range"
          min={2}
          max={95}
          value={chance}
          onChange={(e) => setChance(Number(e.target.value))}
          style={{ width: '100%' }}
        />

        <div style={{ fontSize: 13, color: '#cbd5e1', textAlign: 'center', minHeight: 20 }}>{diceMsg}</div>

        <div style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.03)', fontSize: 11, color: '#94a3b8' }}>
          <div>Client Seed:
            <input
              type="text"
              value={clientSeed}
              onChange={(e) => setClientSeed(e.target.value)}
              style={{
                marginLeft: 6,
                background: '#0b101b',
                color: '#e2e8f0',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: 6,
                padding: '2px 8px',
                fontSize: 11,
              }}
            />
          </div>
          <div style={{ marginTop: 4, wordBreak: 'break-all' }}>Server Hash: {serverSeedHash.slice(0, 28)}... (Nonce #{nonce})</div>
          {lastHmac && <div style={{ marginTop: 2, color: '#34d399', wordBreak: 'break-all' }}>Last HMAC-SHA256: {lastHmac.slice(0, 32)}...</div>}
        </div>

        <button type="button" className="gold-btn font-display" onClick={() => void rollDice()} style={{ padding: '11px', fontSize: 14, marginTop: 'auto' }}>
          БРОСИТЬ КУБИК ({betCredits})
        </button>
      </div>
    </div>
  )
}
