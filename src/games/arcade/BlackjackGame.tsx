import { useState } from 'react'
import { pubUrl } from '../../lib/assets.ts'
import { soundFx } from '../../lib/audio.ts'
import { formatCredits, postArcadeBet } from '../../lib/walletClient.ts'

type Suit = '♠' | '♥' | '♦' | '♣'
interface Card {
  suit: Suit
  rank: string
  value: number
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣']
const RANKS = [
  { rank: 'A', value: 11 },
  { rank: '2', value: 2 },
  { rank: '3', value: 3 },
  { rank: '4', value: 4 },
  { rank: '5', value: 5 },
  { rank: '6', value: 6 },
  { rank: '7', value: 7 },
  { rank: '8', value: 8 },
  { rank: '9', value: 9 },
  { rank: '10', value: 10 },
  { rank: 'J', value: 10 },
  { rank: 'Q', value: 10 },
  { rank: 'K', value: 10 },
]

function buildDeck(): Card[] {
  const deck: Card[] = []
  for (const suit of SUITS) {
    for (const r of RANKS) deck.push({ suit, rank: r.rank, value: r.value })
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j]!, deck[i]!]
  }
  return deck
}

function handTotal(cards: Card[]): number {
  let total = cards.reduce((s, c) => s + c.value, 0)
  let aces = cards.filter((c) => c.rank === 'A').length
  while (total > 21 && aces > 0) {
    total -= 10
    aces--
  }
  return total
}

function CardView({ card, hidden }: { card: Card; hidden?: boolean }) {
  if (hidden) {
    return (
      <div
        style={{
          width: 78,
          height: 112,
          borderRadius: 10,
          background: 'linear-gradient(135deg, #1e293b, #0f172a)',
          border: '2px solid #f5c451',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 28,
          color: '#f5c451',
          boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
        }}
      >
        ✦
      </div>
    )
  }
  const isRed = card.suit === '♥' || card.suit === '♦'
  return (
    <div
      style={{
        width: 78,
        height: 112,
        borderRadius: 10,
        background: '#f8fafc',
        color: isRed ? '#dc2626' : '#0f172a',
        border: '1px solid #cbd5e1',
        padding: 8,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
        fontWeight: 800,
      }}
    >
      <div style={{ fontSize: 16, lineHeight: 1 }}>{card.rank}</div>
      <div style={{ fontSize: 28, textAlign: 'center', lineHeight: 1 }}>{card.suit}</div>
      <div style={{ fontSize: 16, textAlign: 'right', lineHeight: 1 }}>{card.rank}</div>
    </div>
  )
}

interface Props {
  balanceCents: number
  onWalletUpdated: () => void
}

export function BlackjackGame({ balanceCents, onWalletUpdated }: Props) {
  const [betCredits, setBetCredits] = useState(10)
  const [phase, setPhase] = useState<'idle' | 'playing' | 'done'>('idle')
  const [deck, setDeck] = useState<Card[]>([])
  const [player, setPlayer] = useState<Card[]>([])
  const [dealer, setDealer] = useState<Card[]>([])
  const [status, setStatus] = useState('Выберите ставку и раздайте карты (выплата 3:2 за Blackjack)')
  const [activeStakeCents, setActiveStakeCents] = useState(0)

  async function settle(pHand: Card[], dHand: Card[], stakeCents: number, blackjack = false) {
    const pVal = handTotal(pHand)
    const dVal = handTotal(dHand)
    let winCents = 0
    let msg = ''

    if (pVal > 21) {
      msg = `Перебор (${pVal}) — дилер выиграл.`
      soundFx.play('error', 0.55)
    } else if (blackjack && dVal !== 21) {
      winCents = Math.round(stakeCents * 2.5)
      msg = `BLACKJACK! Выплата 3:2 (+${formatCredits(winCents - stakeCents)})`
      soundFx.play('bigwin', 0.65)
    } else if (dVal > 21) {
      winCents = stakeCents * 2
      msg = `У дилера перебор (${dVal})! Вы выиграли ${formatCredits(winCents)}!`
      soundFx.play('win', 0.65)
    } else if (pVal > dVal) {
      winCents = stakeCents * 2
      msg = `Победа ${pVal} против ${dVal}! Выплата ${formatCredits(winCents)}.`
      soundFx.play('win', 0.65)
    } else if (pVal === dVal) {
      winCents = stakeCents
      msg = `Ничья (${pVal}:${dVal}) — возврат ставки.`
      soundFx.play('cash', 0.4)
    } else {
      msg = `Дилер сильнее (${dVal} против ${pVal}).`
      soundFx.play('error', 0.5)
    }

    setStatus(msg)
    setPhase('done')
    await postArcadeBet('Blackjack', stakeCents, winCents, msg)
    onWalletUpdated()
  }

  function deal() {
    const stakeCents = Math.round(betCredits * 100)
    if (balanceCents < stakeCents) {
      soundFx.play('error')
      setStatus('Недостаточно кредитов! Пополните баланс в шапке.')
      return
    }
    soundFx.play('open', 0.45)
    const d = buildDeck()
    const pHand = [d.pop()!, d.pop()!]
    const dHand = [d.pop()!, d.pop()!]
    setDeck(d)
    setPlayer(pHand)
    setDealer(dHand)
    setActiveStakeCents(stakeCents)

    if (handTotal(pHand) === 21) {
      void settle(pHand, dHand, stakeCents, true)
    } else {
      setPhase('playing')
      setStatus(`Ваш счёт: ${handTotal(pHand)}. Взять карту (Hit), Хватит (Stand) или Удвоить (Double)?`)
    }
  }

  function hit() {
    if (phase !== 'playing') return
    soundFx.play('whoosh', 0.4)
    const nextDeck = [...deck]
    const nextPlayer = [...player, nextDeck.pop()!]
    setDeck(nextDeck)
    setPlayer(nextPlayer)
    const tot = handTotal(nextPlayer)
    if (tot > 21) {
      void settle(nextPlayer, dealer, activeStakeCents)
    } else if (tot === 21) {
      void standWith(nextPlayer, nextDeck, activeStakeCents)
    } else {
      setStatus(`Ваш счёт: ${tot}`)
    }
  }

  async function standWith(pHand: Card[], curDeck: Card[], stakeCents: number) {
    const nextDeck = [...curDeck]
    const dHand = [...dealer]
    while (handTotal(dHand) < 17) {
      dHand.push(nextDeck.pop()!)
    }
    setDeck(nextDeck)
    setDealer(dHand)
    await settle(pHand, dHand, stakeCents)
  }

  function doubleDown() {
    if (phase !== 'playing' || player.length !== 2) return
    if (balanceCents < activeStakeCents * 2) {
      soundFx.play('error')
      setStatus('Недостаточно кредитов для Double!')
      return
    }
    soundFx.play('cash', 0.5)
    const nextDeck = [...deck]
    const nextPlayer = [...player, nextDeck.pop()!]
    const doubledStake = activeStakeCents * 2
    setDeck(nextDeck)
    setPlayer(nextPlayer)
    setActiveStakeCents(doubledStake)
    if (handTotal(nextPlayer) > 21) {
      void settle(nextPlayer, dealer, doubledStake)
    } else {
      void standWith(nextPlayer, nextDeck, doubledStake)
    }
  }

  const pScore = handTotal(player)
  const dScore = phase === 'playing' && dealer.length > 0 ? dealer[0]!.value : handTotal(dealer)

  return (
    <div style={{ padding: '24px', maxWidth: 940, margin: '0 auto' }}>
      <div
        className="glass-card"
        style={{
          padding: 24,
          background:
            'radial-gradient(circle at 50% 25%, rgba(16, 120, 72, 0.34), rgba(10, 16, 28, 0.96) 75%)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 22, color: '#ffe18c' }}>
              BLACKJACK ROYALE
            </h2>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>
              Правила Acid-Casino • Дилер тянет до 17 • Выплата 3:2 за Blackjack
            </div>
          </div>
          <img src={pubUrl('assets/icons/blackjack.svg')} alt="Blackjack" style={{ width: 38, height: 38 }} />
        </div>

        {/* Dealer Hand */}
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontSize: 12, color: '#cbd5e1', marginBottom: 8, fontWeight: 700 }}>
            ДИЛЕР {dealer.length > 0 ? `(${phase === 'playing' ? `${dScore} + ?` : dScore})` : ''}
          </div>
          <div style={{ display: 'flex', gap: 10, minHeight: 112 }}>
            {dealer.map((c, idx) => (
              <CardView key={idx} card={c} hidden={phase === 'playing' && idx === 1} />
            ))}
          </div>
        </div>

        {/* Player Hand */}
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontSize: 12, color: '#ffe18c', marginBottom: 8, fontWeight: 700 }}>
            ВАША РУКА {player.length > 0 ? `(${pScore})` : ''}
          </div>
          <div style={{ display: 'flex', gap: 10, minHeight: 112 }}>
            {player.map((c, idx) => (
              <CardView key={idx} card={c} />
            ))}
          </div>
        </div>

        <div
          style={{
            padding: '10px 14px',
            borderRadius: 10,
            background: 'rgba(8, 12, 22, 0.72)',
            border: '1px solid rgba(255,255,255,0.08)',
            marginBottom: 16,
            fontSize: 13,
            color: '#f1f5f9',
          }}
        >
          {status}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>Ставка:</span>
            {[5, 10, 25, 50, 100].map((v) => (
              <button
                key={v}
                type="button"
                disabled={phase === 'playing'}
                onClick={() => {
                  soundFx.play('button', 0.3)
                  setBetCredits(v)
                }}
                className={betCredits === v ? 'gold-btn' : 'secondary-btn'}
                style={{ padding: '7px 12px', fontSize: 12 }}
              >
                {v}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            {phase !== 'playing' ? (
              <button
                type="button"
                className="gold-btn font-display"
                onClick={deal}
                style={{ padding: '10px 24px', fontSize: 14 }}
              >
                РАЗДАТЬ ({betCredits})
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="gold-btn"
                  onClick={hit}
                  style={{ padding: '10px 18px', fontSize: 13 }}
                >
                  HIT (+Карта)
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => void standWith(player, deck, activeStakeCents)}
                  style={{ padding: '10px 18px', fontSize: 13 }}
                >
                  STAND (Хватит)
                </button>
                {player.length === 2 && (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={doubleDown}
                    style={{ padding: '10px 18px', fontSize: 13, borderColor: '#f5c451', color: '#ffe18c' }}
                  >
                    DOUBLE ×2
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
