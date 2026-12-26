import { useEffect, useRef, useState } from 'react'
import { soundFx } from '../../lib/audio.ts'
import { formatCredits, postArcadeBet } from '../../lib/walletClient.ts'

interface Props {
  balanceCents: number
  onWalletUpdated: () => void
}

interface Species {
  name: string
  mult: number
  hp: number
  radius: number
  speed: number
  color: string
  accent: string
  isBoss?: boolean
}

const SPECIES: Species[] = [
  { name: 'Рыба-клоун', mult: 2, hp: 1, radius: 18, speed: 1.8, color: '#f97316', accent: '#fff' },
  { name: 'Скат', mult: 4, hp: 2, radius: 24, speed: 1.5, color: '#38bdf8', accent: '#bae6fd' },
  { name: 'Морская черепаха', mult: 8, hp: 3, radius: 27, speed: 1.25, color: '#10b981', accent: '#fde047' },
  { name: 'Рыба-меч', mult: 12, hp: 4, radius: 30, speed: 2.2, color: '#6366f1', accent: '#c7d2fe' },
  { name: 'Молот-рыба', mult: 20, hp: 6, radius: 36, speed: 1.4, color: '#a855f7', accent: '#f3e8ff' },
  { name: 'Золотая Акула', mult: 45, hp: 10, radius: 44, speed: 1.2, color: '#eab308', accent: '#fef08a' },
  { name: 'КРАКЕН БОСС', mult: 120, hp: 22, radius: 56, speed: 0.85, color: '#ef4444', accent: '#fde047', isBoss: true },
]

interface Fish {
  id: number
  sp: Species
  x: number
  y: number
  dir: 1 | -1
  phase: number
  hp: number
  flash: number
}

interface Bullet {
  x: number
  y: number
  vx: number
  vy: number
  betCents: number
  power: number
}

interface NetRipple {
  x: number
  y: number
  age: number
  text?: string
  win?: boolean
}

const W = 900
const H = 500

function spawnFish(nextId: number): Fish {
  const roll = Math.random()
  let sp = SPECIES[0]!
  if (roll > 0.96) sp = SPECIES[6]!
  else if (roll > 0.88) sp = SPECIES[5]!
  else if (roll > 0.76) sp = SPECIES[4]!
  else if (roll > 0.6) sp = SPECIES[3]!
  else if (roll > 0.42) sp = SPECIES[2]!
  else if (roll > 0.22) sp = SPECIES[1]!

  const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1
  return {
    id: nextId,
    sp,
    x: dir === 1 ? -70 : W + 70,
    y: 70 + Math.random() * (H - 170),
    dir,
    phase: Math.random() * Math.PI * 2,
    hp: sp.hp,
    flash: 0,
  }
}

export function FishingGame({ balanceCents, onWalletUpdated }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const balanceRef = useRef(balanceCents)
  balanceRef.current = balanceCents

  const [cannonBet, setCannonBet] = useState(5)
  const [autoFire, setAutoFire] = useState(false)
  const [lockBoss, setLockBoss] = useState(false)
  const [lastCatch, setLastCatch] = useState('Кликните по морю, чтобы стрелять сетью и ловить рыбу!')

  const stateRef = useRef({
    fishes: Array.from({ length: 14 }, (_, i) => {
      const f = spawnFish(i + 1)
      f.x = 80 + Math.random() * (W - 160)
      return f
    }),
    bullets: [] as Bullet[],
    nets: [] as NetRipple[],
    aimX: W / 2,
    aimY: H / 2,
    cannonBet: 5,
    autoFire: false,
    lockBoss: false,
    nextId: 20,
    lastShotAt: 0,
    inFlightBetCents: 0,
  })

  stateRef.current.cannonBet = cannonBet
  stateRef.current.autoFire = autoFire
  stateRef.current.lockBoss = lockBoss

  function fireAt(tx: number, ty: number) {
    const st = stateRef.current
    const now = performance.now()
    if (now - st.lastShotAt < 170) return
    const betCents = Math.round(st.cannonBet * 100)
    if (balanceRef.current - st.inFlightBetCents < betCents) {
      soundFx.play('error', 0.4)
      setLastCatch('Недостаточно кредитов! Пополните баланс в шапке.')
      return
    }
    st.lastShotAt = now
    st.inFlightBetCents += betCents

    const cx = W / 2
    const cy = H - 22
    const angle = Math.atan2(ty - cy, tx - cx)
    const speed = 11.5
    st.bullets.push({
      x: cx + Math.cos(angle) * 32,
      y: cy + Math.sin(angle) * 32,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      betCents,
      power: st.cannonBet >= 25 ? 3 : st.cannonBet >= 10 ? 2 : 1,
    })
    soundFx.play('whoosh', 0.25)
  }

  useEffect(() => {
    let raf = 0
    const bubbles = Array.from({ length: 24 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 2 + Math.random() * 4,
      s: 0.4 + Math.random() * 0.9,
    }))

    const drawFish = (ctx: CanvasRenderingContext2D, f: Fish, t: number) => {
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.scale(f.dir, 1)

      const tailWag = Math.sin(t * 8 + f.phase) * 6
      const r = f.sp.radius

      // Tail fin
      ctx.fillStyle = f.flash > 0 ? '#fff' : f.sp.accent
      ctx.beginPath()
      ctx.moveTo(-r * 0.85, 0)
      ctx.lineTo(-r * 1.45, -r * 0.55 + tailWag)
      ctx.lineTo(-r * 1.45, r * 0.55 + tailWag)
      ctx.closePath()
      ctx.fill()

      // Body
      ctx.fillStyle = f.flash > 0 ? '#fef08a' : f.sp.color
      ctx.beginPath()
      ctx.ellipse(0, 0, r, r * 0.58, 0, 0, Math.PI * 2)
      ctx.fill()

      // Dorsal fin
      ctx.beginPath()
      ctx.moveTo(-r * 0.2, -r * 0.5)
      ctx.lineTo(r * 0.1, -r * 0.92)
      ctx.lineTo(r * 0.35, -r * 0.45)
      ctx.closePath()
      ctx.fillStyle = f.sp.accent
      ctx.fill()

      // Eye
      ctx.beginPath()
      ctx.arc(r * 0.48, -r * 0.12, Math.max(2.5, r * 0.14), 0, Math.PI * 2)
      ctx.fillStyle = '#fff'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(r * 0.53, -r * 0.12, Math.max(1.2, r * 0.07), 0, Math.PI * 2)
      ctx.fillStyle = '#0f172a'
      ctx.fill()

      ctx.restore()

      // Multiplier + HP bar above fish
      ctx.fillStyle = f.sp.isBoss ? '#fde047' : '#e2e8f0'
      ctx.font = `bold ${f.sp.isBoss ? 12 : 10}px Montserrat, sans-serif`
      ctx.textAlign = 'center'
      ctx.fillText(`${f.sp.isBoss ? '👑 ' : ''}×${f.sp.mult}`, f.x, f.y - r - 10)

      if (f.sp.hp > 1) {
        const bw = 38
        const ratio = Math.max(0, f.hp / f.sp.hp)
        ctx.fillStyle = 'rgba(0,0,0,0.6)'
        ctx.fillRect(f.x - bw / 2, f.y - r - 6, bw, 4)
        ctx.fillStyle = f.sp.isBoss ? '#ef4444' : '#34d399'
        ctx.fillRect(f.x - bw / 2, f.y - r - 6, bw * ratio, 4)
      }
    }

    const loop = () => {
      const canvas = canvasRef.current
      const st = stateRef.current
      const t = performance.now() / 1000

      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          // Ocean backdrop
          const sea = ctx.createLinearGradient(0, 0, 0, H)
          sea.addColorStop(0, '#062c4d')
          sea.addColorStop(0.55, '#041b33')
          sea.addColorStop(1, '#020c1a')
          ctx.fillStyle = sea
          ctx.fillRect(0, 0, W, H)

          // Sun caustic beams
          for (let i = 0; i < 5; i++) {
            const x = 110 + i * 180 + Math.sin(t * 0.6 + i) * 24
            const beam = ctx.createLinearGradient(x, 0, x + 50, H * 0.75)
            beam.addColorStop(0, 'rgba(56, 189, 248, 0.14)')
            beam.addColorStop(1, 'rgba(56, 189, 248, 0)')
            ctx.fillStyle = beam
            ctx.beginPath()
            ctx.moveTo(x, 0)
            ctx.lineTo(x + 70, 0)
            ctx.lineTo(x + 140, H * 0.78)
            ctx.lineTo(x + 20, H * 0.78)
            ctx.closePath()
            ctx.fill()
          }

          // Bubbles
          for (const b of bubbles) {
            b.y -= b.s
            if (b.y < 0) {
              b.y = H
              b.x = Math.random() * W
            }
            ctx.beginPath()
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)'
            ctx.lineWidth = 1
            ctx.stroke()
          }

          // Update & spawn fish
          const nextFishes: Fish[] = []
          for (const f of st.fishes) {
            f.x += f.dir * f.sp.speed
            f.y += Math.sin(t * 2 + f.phase) * 0.55
            if (f.flash > 0) f.flash--
            if ((f.dir === 1 && f.x > W + 90) || (f.dir === -1 && f.x < -90)) {
              nextFishes.push(spawnFish(st.nextId++))
            } else {
              nextFishes.push(f)
              drawFish(ctx, f, t)
            }
          }
          while (nextFishes.length < 14) nextFishes.push(spawnFish(st.nextId++))
          st.fishes = nextFishes

          // Lock Boss / Auto-Fire
          if (st.lockBoss) {
            const target = [...st.fishes].sort((a, b) => b.sp.mult - a.sp.mult)[0]
            if (target && target.x > 20 && target.x < W - 20) {
              st.aimX = target.x
              st.aimY = target.y
            }
          }
          if (st.autoFire) {
            fireAt(st.aimX, st.aimY)
          }

          // Update bullets & check hits
          const activeBullets: Bullet[] = []
          for (const b of st.bullets) {
            b.x += b.vx
            b.y += b.vy
            if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) {
              st.inFlightBetCents = Math.max(0, st.inFlightBetCents - b.betCents)
              void postArcadeBet('Рыбалка Ocean King', b.betCents, 0, 'Промах').then(() => onWalletUpdated())
              continue
            }

            let hitFish: Fish | null = null
            for (const f of st.fishes) {
              const dist = Math.hypot(b.x - f.x, b.y - f.y)
              if (dist <= f.sp.radius + 8) {
                hitFish = f
                break
              }
            }

            if (hitFish) {
              st.inFlightBetCents = Math.max(0, st.inFlightBetCents - b.betCents)
              hitFish.hp -= b.power
              hitFish.flash = 6

              // Chance-weighted capture or HP depletion
              const captured = hitFish.hp <= 0 || Math.random() < 0.85 / hitFish.sp.mult
              if (captured) {
                const winCents = b.betCents * hitFish.sp.mult
                st.nets.push({
                  x: hitFish.x,
                  y: hitFish.y,
                  age: 0,
                  text: `+${formatCredits(winCents)}`,
                  win: true,
                })
                soundFx.play(hitFish.sp.mult >= 20 ? 'bigwin' : 'cash', 0.6)
                setLastCatch(`Поймана ${hitFish.sp.name} (×${hitFish.sp.mult}) — +${formatCredits(winCents)} CR!`)
                const caughtId = hitFish.id
                const caughtName = hitFish.sp.name
                const caughtMult = hitFish.sp.mult
                st.fishes = st.fishes.filter((x) => x.id !== caughtId)
                st.fishes.push(spawnFish(st.nextId++))
                void postArcadeBet('Рыбалка Ocean King', b.betCents, winCents, `${caughtName} ×${caughtMult}`).then(
                  () => onWalletUpdated(),
                )
              } else {
                st.nets.push({ x: b.x, y: b.y, age: 0 })
                soundFx.play('button', 0.25)
                void postArcadeBet('Рыбалка Ocean King', b.betCents, 0, `Попадание по ${hitFish.sp.name}`).then(
                  () => onWalletUpdated(),
                )
              }
            } else {
              activeBullets.push(b)
              ctx.beginPath()
              ctx.arc(b.x, b.y, 5 + b.power, 0, Math.PI * 2)
              ctx.fillStyle = '#fde047'
              ctx.fill()
              ctx.strokeStyle = '#38bdf8'
              ctx.lineWidth = 2
              ctx.stroke()
            }
          }
          st.bullets = activeBullets

          // Capture net ripples & floating win text
          const activeNets: NetRipple[] = []
          for (const n of st.nets) {
            n.age += 0.04
            if (n.age < 1) {
              ctx.beginPath()
              ctx.arc(n.x, n.y, 14 + n.age * 36, 0, Math.PI * 2)
              ctx.strokeStyle = n.win ? `rgba(253, 224, 71, ${1 - n.age})` : `rgba(56, 189, 248, ${1 - n.age})`
              ctx.lineWidth = 2.5
              ctx.stroke()
              if (n.text) {
                ctx.fillStyle = `rgba(253, 224, 71, ${1 - n.age})`
                ctx.font = 'bold 16px Orbitron, sans-serif'
                ctx.textAlign = 'center'
                ctx.fillText(n.text, n.x, n.y - 14 - n.age * 28)
              }
              activeNets.push(n)
            }
          }
          st.nets = activeNets

          // Draw Cannon Turret at bottom center
          const cx = W / 2
          const cy = H - 18
          const cannonAngle = Math.atan2(st.aimY - cy, st.aimX - cx)
          ctx.save()
          ctx.translate(cx, cy)
          ctx.rotate(cannonAngle)
          ctx.fillStyle = '#d4af37'
          ctx.fillRect(0, -8, 42, 16)
          ctx.fillStyle = '#38bdf8'
          ctx.fillRect(34, -10, 10, 20)
          ctx.restore()

          ctx.beginPath()
          ctx.arc(cx, cy, 26, Math.PI, 0)
          ctx.fillStyle = '#0f172a'
          ctx.fill()
          ctx.strokeStyle = '#f5c451'
          ctx.lineWidth = 3
          ctx.stroke()
        }
      }
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleCanvasMove(e: React.MouseEvent<HTMLCanvasElement>) {
    if (lockBoss) return
    const rect = e.currentTarget.getBoundingClientRect()
    stateRef.current.aimX = ((e.clientX - rect.left) / rect.width) * W
    stateRef.current.aimY = ((e.clientY - rect.top) / rect.height) * H
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * W
    const y = ((e.clientY - rect.top) / rect.height) * H
    stateRef.current.aimX = x
    stateRef.current.aimY = y
    fireAt(x, y)
  }

  return (
    <div style={{ padding: '20px 24px', maxWidth: 1020, margin: '0 auto' }}>
      <div className="glass-card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
          <div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 21, color: '#ffe18c' }}>
              РЫБАЛКА • OCEAN KING HUNTER
            </h2>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>{lastCatch}</div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => setAutoFire((v) => !v)}
              className={autoFire ? 'gold-btn' : 'secondary-btn'}
              style={{ padding: '7px 14px', fontSize: 12 }}
            >
              {autoFire ? 'АВТО-ОГОНЬ: ВКЛ' : 'АВТО-ОГОНЬ'}
            </button>
            <button
              type="button"
              onClick={() => setLockBoss((v) => !v)}
              className={lockBoss ? 'gold-btn' : 'secondary-btn'}
              style={{ padding: '7px 14px', fontSize: 12 }}
            >
              {lockBoss ? 'ЦЕЛЬ: БОСС (ВКЛ)' : 'ПРИЦЕЛ НА БОССА'}
            </button>
          </div>
        </div>

        <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid rgba(56,189,248,0.35)', cursor: 'crosshair' }}>
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            onMouseMove={handleCanvasMove}
            onClick={handleCanvasClick}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
        </div>

        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>Мощность пушки (цена выстрела):</span>
            {[1, 5, 10, 25, 50].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  soundFx.play('button', 0.3)
                  setCannonBet(v)
                }}
                className={cannonBet === v ? 'gold-btn' : 'secondary-btn'}
                style={{ padding: '7px 12px', fontSize: 12 }}
              >
                {v} CR
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, fontSize: 11, color: '#cbd5e1', flexWrap: 'wrap' }}>
            {SPECIES.map((s) => (
              <span key={s.name} style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.05)' }}>
                <b style={{ color: s.color }}>{s.name}</b> ×{s.mult}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
