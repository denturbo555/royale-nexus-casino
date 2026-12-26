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

function buildShoe(): Card[] {
  const deck: Card[] = []
  for (let s = 0; s < 4; s++) {
    for (const suit of SUITS) {
      for (const r of RANKS) deck.push({ suit, rank: r.rank, value: r.value })
    }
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

function PlayingCard({ card, hidden, index }: { card: Card; hidden?: boolean; index: number }) {
  const rot = (index - 1) * 2.2
  if (hidden) {
    return (
      <div
        style={{
          width: 78,
          height: 112,
          borderRadius: 10,
          background: 'repeating-linear-gradient(45deg, #1e293b, #1e293b 6px, #0f172a 6px, #0f172a 12px)',
          border: '2px solid #f5c451',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#f5c451',
          fontSize: 26,
          boxShadow: '0 10px 22px rgba(0,0,0,0.55)',
          transform: `rotate(${rot}deg)`,
          transition: 'transform 0.25s ease',
        }}
      >
        ✦
      </div>
    )
  }

  const isRed = card.suit === '♥' || card.suit === '♦'
  const isCourt = ['J', 'Q', 'K', 'A'].includes(card.rank)
  return (
    <div
      style={{
        width: 78,
        height: 112,
        borderRadius: 10,
        background: 'linear-gradient(160deg, #ffffff 0%, #f1f5f9 100%)',
        color: isRed ? '#dc2626' : '#0f172a',
        border: '1px solid #cbd5e1',
        padding: '7px 8px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxShadow: '0 10px 24px rgba(0,0,0,0.55)',
        fontWeight: 800,
        transform: `rotate(${rot}deg)`,
        transition: 'transform 0.25s ease',
        position: 'relative',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 15, lineHeight: 1 }}>
        <span>{card.rank}</span>
        <span style={{ fontSize: 13 }}>{card.suit}</span>
      </div>
      <div
        style={{
          fontSize: isCourt ? 30 : 28,
          textAlign: 'center',
          lineHeight: 1,
          filter: isCourt ? 'drop-shadow(0 1px 1px rgba(0,0,0,0.12))' : undefined,
        }}
      >
        {card.suit}
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 15,
          lineHeight: 1,
          transform: 'rotate(180deg)',
        }}
      >
        <span>{card.rank}</span>
        <span style={{ fontSize: 13 }}>{card.suit}</span>
      </div>
    </div>
  )
}

function CroupierAvatar({ mood, speech }: { mood: 'idle' | 'dealing' | 'win' | 'lose' | 'push'; speech: string }) {
  const browTilt = mood === 'lose' ? -6 : mood === 'win' ? 5 : 0
  const mouthPath =
    mood === 'win'
      ? 'M 52 58 Q 60 64 68 58'
      : mood === 'lose'
        ? 'M 53 60 Q 60 55 67 60'
        : 'M 54 58 Q 60 61 66 58'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 4 }}>
      {/* Speech Bubble */}
      <div
        style={{
          marginBottom: 6,
          padding: '5px 14px',
          borderRadius: 999,
          background: 'rgba(10, 14, 24, 0.92)',
          border: '1px solid rgba(245, 196, 81, 0.5)',
          color: '#ffe18c',
          fontSize: 12,
          fontWeight: 700,
          boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
          maxWidth: 420,
          textAlign: 'center',
        }}
      >
        {speech}
      </div>

      {/* Illustrated Croupier behind table */}
      <svg width="150" height="106" viewBox="0 0 120 88" style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.65))' }}>
        {/* Shoulders & Tuxedo Jacket */}
        <path d="M 16 88 C 18 65, 36 60, 60 60 C 84 60, 102 65, 104 88 Z" fill="#111827" stroke="#334155" strokeWidth="1.5" />
        {/* White Shirt V-Neck & Waistcoat */}
        <polygon points="48,60 72,60 60,86" fill="#f8fafc" />
        <path d="M 42 62 L 51 88 L 69 88 L 78 62 L 70 60 L 60 82 L 50 60 Z" fill="#7f1d1d" />
        {/* Bowtie */}
        <polygon points="52,62 60,66 52,70" fill="#f5c451" />
        <polygon points="68,62 60,66 68,70" fill="#f5c451" />
        <circle cx="60" cy="66" r="2.2" fill="#fde68a" />
        {/* Neck & Head */}
        <rect x="54" y="50" width="12" height="13" rx="4" fill="#e6b89c" />
        <ellipse cx="60" cy="40" rx="15" ry="17" fill="#f0c8ae" />
        {/* Hair */}
        <path d="M 45 36 C 45 20, 75 20, 75 36 C 72 28, 48 28, 45 36 Z" fill="#1e1b18" />
        {/* Eyes & Eyebrows */}
        <line x1="51" y1={34 + browTilt * 0.2} x2="57" y2={34 - browTilt * 0.2} stroke="#1e1b18" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="63" y1={34 - browTilt * 0.2} x2="69" y2={34 + browTilt * 0.2} stroke="#1e1b18" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="54" cy="39" r="1.8" fill="#0f172a" />
        <circle cx="66" cy="39" r="1.8" fill="#0f172a" />
        {/* Mouth */}
        <path d={mouthPath} fill="none" stroke="#881337" strokeWidth="1.8" strokeLinecap="round" />
        {/* Croupier gloved hands resting/dealing on rail */}
        <ellipse cx={mood === 'dealing' ? 32 : 28} cy={mood === 'dealing' ? 82 : 84} rx="8" ry="5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
        <ellipse cx={mood === 'dealing' ? 88 : 92} cy={mood === 'dealing' ? 79 : 84} rx="8" ry="5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
      </svg>
    </div>
  )
}

function ChipStack({ credits }: { credits: number }) {
  const color =
    credits >= 100
      ? { main: '#111827', rim: '#f5c451' }
      : credits >= 50
        ? { main: '#7c3aed', rim: '#ddd6fe' }
        : credits >= 25
          ? { main: '#059669', rim: '#a7f3d0' }
          : credits >= 10
            ? { main: '#2563eb', rim: '#bfdbfe' }
            : { main: '#dc2626', rim: '#fecaca' }
  return (
    <div
      style={{
        width: 54,
        height: 54,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${color.main} 58%, ${color.rim} 59%, ${color.main} 72%)`,
        border: `3px dashed ${color.rim}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#fff',
        fontWeight: 900,
        fontSize: 13,
        boxShadow: '0 6px 14px rgba(0,0,0,0.6), inset 0 2px 4px rgba(255,255,255,0.25)',
      }}
    >
      {credits}
    </div>
  )
}

interface Props {
  balanceCents: number
  onWalletUpdated: () => void
}

export function BlackjackGame({ balanceCents, onWalletUpdated }: Props) {
  const [betCredits, setBetCredits] = useState(25)
  const [phase, setPhase] = useState<'idle' | 'playing' | 'done'>('idle')
  const [shoe, setShoe] = useState<Card[]>([])
  const [player, setPlayer] = useState<Card[]>([])
  const [dealer, setDealer] = useState<Card[]>([])
  const [mood, setMood] = useState<'idle' | 'dealing' | 'win' | 'lose' | 'push'>('idle')
  const [status, setStatus] = useState('Добрый вечер за VIP-столом! Делайте ставку и жмите «Раздать».')
  const [activeStakeCents, setActiveStakeCents] = useState(0)

  async function settle(pHand: Card[], dHand: Card[], stakeCents: number, blackjack = false) {
    const pVal = handTotal(pHand)
    const dVal = handTotal(dHand)
    let winCents = 0
    let msg = ''

    if (pVal > 21) {
      msg = `Перебор (${pVal}) — крупье забирает ставку.`
      setMood('win')
      soundFx.play('error', 0.55)
    } else if (blackjack && dVal !== 21) {
      winCents = Math.round(stakeCents * 2.5)
      msg = `BLACKJACK 21! Поздравляю! Выплата 3:2 (+${formatCredits(winCents - stakeCents)})`
      setMood('lose')
      soundFx.play('bigwin', 0.65)
    } else if (dVal > 21) {
      winCents = stakeCents * 2
      msg = `У крупье перебор (${dVal})! Ваш выигрыш ${formatCredits(winCents)}.`
      setMood('lose')
      soundFx.play('win', 0.65)
    } else if (pVal > dVal) {
      winCents = stakeCents * 2
      msg = `Ваши ${pVal} старше ${dVal}! Выплата ${formatCredits(winCents)}.`
      setMood('lose')
      soundFx.play('win', 0.65)
    } else if (pVal === dVal) {
      winCents = stakeCents
      msg = `Ничья (${pVal}:${dVal}) — Push, ставка возвращена.`
      setMood('push')
      soundFx.play('cash', 0.4)
    } else {
      msg = `У крупье ${dVal} против ваших ${pVal}. Стол выиграл.`
      setMood('win')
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
    const d = shoe.length > 20 ? [...shoe] : buildShoe()
    const pHand = [d.pop()!, d.pop()!]
    const dHand = [d.pop()!, d.pop()!]
    setShoe(d)
    setPlayer(pHand)
    setDealer(dHand)
    setActiveStakeCents(stakeCents)
    setMood('dealing')

    if (handTotal(pHand) === 21) {
      void settle(pHand, dHand, stakeCents, true)
    } else {
      setPhase('playing')
      setStatus(`У вас ${handTotal(pHand)}. Карту (Hit), Достаточно (Stand) или Удвоить (Double)?`)
    }
  }

  function hit() {
    if (phase !== 'playing') return
    soundFx.play('whoosh', 0.4)
    const nextDeck = [...shoe]
    const nextPlayer = [...player, nextDeck.pop()!]
    setShoe(nextDeck)
    setPlayer(nextPlayer)
    const tot = handTotal(nextPlayer)
    if (tot > 21) {
      void settle(nextPlayer, dealer, activeStakeCents)
    } else if (tot === 21) {
      void standWith(nextPlayer, nextDeck, activeStakeCents)
    } else {
      setStatus(`На руке ${tot}. Ещё карту или хватит?`)
    }
  }

  async function standWith(pHand: Card[], curDeck: Card[], stakeCents: number) {
    const nextDeck = [...curDeck]
    const dHand = [...dealer]
    while (handTotal(dHand) < 17) {
      dHand.push(nextDeck.pop()!)
    }
    setShoe(nextDeck)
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
    const nextDeck = [...shoe]
    const nextPlayer = [...player, nextDeck.pop()!]
    const doubledStake = activeStakeCents * 2
    setShoe(nextDeck)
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
    <div style={{ padding: '18px 22px', maxWidth: 1020, margin: '0 auto' }}>
      {/* Croupier standing behind the table */}
      <CroupierAvatar mood={mood} speech={status} />

      {/* Semi-circular VIP Mahogany + Emerald Felt Table */}
      <div
        style={{
          marginTop: -12,
          borderRadius: '28px 28px 180px 180px',
          padding: 14,
          background: 'linear-gradient(145deg, #4a1c11, #270d07 70%, #3b140b)',
          border: '3px solid #d4af37',
          boxShadow: '0 24px 60px rgba(0,0,0,0.75), inset 0 2px 8px rgba(255,225,140,0.25)',
          position: 'relative',
        }}
      >
        <div
          style={{
            borderRadius: '20px 20px 168px 168px',
            padding: '22px 26px 30px',
            background:
              'radial-gradient(ellipse at 50% 20%, #156e43 0%, #0c4d2e 55%, #072c1a 100%)',
            border: '2px solid rgba(245, 196, 81, 0.4)',
            boxShadow: 'inset 0 0 60px rgba(0,0,0,0.55)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Chip Tray in front of croupier + Card Shoe */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            {/* Discard Rack */}
            <div
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                background: 'rgba(0,0,0,0.35)',
                border: '1px solid rgba(255,255,255,0.12)',
                fontSize: 10,
                color: '#cbd5e1',
              }}
            >
              СБРОС
            </div>

            {/* Croupier Chip Tray */}
            <div
              style={{
                display: 'flex',
                gap: 6,
                padding: '6px 14px',
                borderRadius: 12,
                background: '#090d16',
                border: '1.5px solid #d4af37',
                boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.8)',
              }}
            >
              {['#dc2626', '#2563eb', '#059669', '#7c3aed', '#111827', '#d97706'].map((col, idx) => (
                <div
                  key={idx}
                  style={{
                    width: 24,
                    height: 12,
                    borderRadius: 999,
                    background: col,
                    border: '1.5px dashed rgba(255,255,255,0.7)',
                  }}
                />
              ))}
            </div>

            {/* Card Shoe */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 8,
                background: 'linear-gradient(135deg, #1e293b, #0f172a)',
                border: '1px solid rgba(245,196,81,0.45)',
                fontSize: 10,
                fontWeight: 700,
                color: '#ffe18c',
              }}
            >
              <img src={pubUrl('assets/icons/blackjack.svg')} alt="" style={{ width: 16, height: 16 }} />
              SHOE: {shoe.length || 208}
            </div>
          </div>

          {/* Dealer Hand Zone */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minHeight: 136 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: '0.12em',
                color: '#fde68a',
                marginBottom: 8,
                padding: '2px 10px',
                borderRadius: 999,
                background: 'rgba(0,0,0,0.35)',
              }}
            >
              РУКА КРУПЬЕ {dealer.length > 0 ? `• ${phase === 'playing' ? `${dScore} + ?` : dScore}` : ''}
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', minHeight: 112 }}>
              {dealer.length === 0 ? (
                <div
                  style={{
                    width: 78,
                    height: 112,
                    borderRadius: 10,
                    border: '2px dashed rgba(245,196,81,0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    color: 'rgba(245,196,81,0.45)',
                  }}
                >
                  КРУПЬЕ
                </div>
              ) : (
                dealer.map((c, idx) => (
                  <PlayingCard key={idx} card={c} index={idx} hidden={phase === 'playing' && idx === 1} />
                ))
              )}
            </div>
          </div>

          {/* Table Felt Arc Inscription */}
          <div
            className="font-display"
            style={{
              textAlign: 'center',
              margin: '18px 0',
              padding: '8px 0',
              borderTop: '1px solid rgba(245, 196, 81, 0.25)',
              borderBottom: '1px solid rgba(245, 196, 81, 0.25)',
              color: 'rgba(255, 225, 140, 0.72)',
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: '0.18em',
            }}
          >
            BLACKJACK PAYS 3 TO 2 • DEALER MUST STAND ON 17
          </div>

          {/* Player Spot + Betting Circle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 36, flexWrap: 'wrap', minHeight: 136 }}>
            {/* Betting Circle with Chip */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div
                style={{
                  width: 82,
                  height: 82,
                  borderRadius: '50%',
                  border: '2px solid rgba(245, 196, 81, 0.65)',
                  background: 'rgba(0, 0, 0, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 'inset 0 0 18px rgba(245,196,81,0.18)',
                }}
              >
                <ChipStack credits={phase === 'playing' ? Math.round(activeStakeCents / 100) : betCredits} />
              </div>
              <span style={{ fontSize: 10, fontWeight: 700, color: '#fde68a', letterSpacing: '0.1em' }}>
                СТАВКА
              </span>
            </div>

            {/* Player Hand */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                  color: '#fff',
                  marginBottom: 8,
                  padding: '2px 10px',
                  borderRadius: 999,
                  background: 'rgba(0,0,0,0.4)',
                }}
              >
                ВАША РУКА {player.length > 0 ? `• ${pScore}` : ''}
              </div>
              <div style={{ display: 'flex', gap: 10, minHeight: 112 }}>
                {player.length === 0 ? (
                  <div
                    style={{
                      width: 78,
                      height: 112,
                      borderRadius: 10,
                      border: '2px dashed rgba(255,255,255,0.28)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 11,
                      color: 'rgba(255,255,255,0.4)',
                    }}
                  >
                    ИГРОК
                  </div>
                ) : (
                  player.map((c, idx) => <PlayingCard key={idx} card={c} index={idx} />)
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Controls Bar below the table */}
      <div
        className="glass-card"
        style={{
          marginTop: 14,
          padding: '14px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>Фишка ставки:</span>
          {[5, 10, 25, 50, 100, 250].map((v) => (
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
              style={{ padding: '11px 28px', fontSize: 14 }}
            >
              РАЗДАТЬ КАРТЫ ({betCredits})
            </button>
          ) : (
            <>
              <button type="button" className="gold-btn" onClick={hit} style={{ padding: '10px 20px', fontSize: 13 }}>
                HIT (+Карта)
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => void standWith(player, shoe, activeStakeCents)}
                style={{ padding: '10px 20px', fontSize: 13 }}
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
  )
}
