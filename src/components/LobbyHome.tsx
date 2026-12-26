import { ArrowRight, Box, Coins, Dices, Fish, Flame, ShieldCheck, Spade, Sparkles, Trophy } from 'lucide-react'
import { Z1000K_SLOTS, formatCredits, type WalletSnapshot } from '../lib/walletClient.ts'

export type TabId =
  | 'lobby'
  | 'roulette'
  | 'slots'
  | 'gems-slot'
  | 'blackjack'
  | 'crash'
  | 'fishing'
  | 'mines'
  | 'plinko'
  | 'coin-dice'
  | 'vault'

interface Props {
  wallet: WalletSnapshot | null
  onNavigate: (tab: TabId, slotSlug?: string) => void
}

export function LobbyHome({ wallet, onNavigate }: Props) {
  const featuredSlots = Z1000K_SLOTS.slice(0, 6)

  return (
    <div style={{ padding: '24px 28px', maxWidth: 1320, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Hero Banner */}
      <div
        className="glass-card"
        style={{
          padding: '26px 28px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 20,
          background:
            'radial-gradient(circle at 85% 20%, rgba(245, 196, 81, 0.16), transparent 45%), linear-gradient(135deg, rgba(16, 24, 42, 0.96), rgba(9, 13, 22, 0.98))',
          borderColor: 'rgba(245, 196, 81, 0.35)',
        }}
      >
        <div style={{ maxWidth: 660 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 999, background: 'rgba(245,196,81,0.14)', color: '#ffe18c', fontSize: 11, fontWeight: 700, marginBottom: 10 }}>
            <Sparkles size={13} /> ROYALE NEXUS • ЕДИНАЯ СБОРКА ЛУЧШИХ КАЗИНО-ФИШЕК
          </div>
          <h1 className="font-display" style={{ margin: 0, fontSize: 28, lineHeight: 1.2, color: '#fff' }}>
            3D Рулетка, 14 Слотов, Крупье Blackjack, Гагарин Crash, Рыбалка &amp; Plinko Pro
          </h1>
          <p style={{ margin: '10px 0 18px', fontSize: 13, color: '#94a3b8', lineHeight: 1.55 }}>
            Объединены 3D-физика и текстуры из <b>Roulette Royale</b>, Racetrack и французские ставки из <b>andrzejlisek/Roulette</b>, 12 PixiJS-слотов <b>Z1000k</b> с математикой <b>Slotopol</b>, вампирский <b>Darkness</b>, кастомный слот <b>Gems Royale</b> на спрайтах <b>PixiSlot</b>, <b>3D Blender</b>-модели <b>eknowles</b>, аркады <b>KaniCasino</b>, <b>Blackjack</b> из <b>Acid-Casino</b> и общий серверный кошелёк с <b>Provably Fair HMAC-SHA256</b>.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="gold-btn" onClick={() => onNavigate('roulette')} style={{ padding: '10px 18px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
              Запустить 3D Рулетку <ArrowRight size={15} />
            </button>
            <button type="button" className="secondary-btn" onClick={() => onNavigate('slots')} style={{ padding: '10px 18px', fontSize: 13 }}>
              Открыть все 13+ слотов
            </button>
            <button type="button" className="secondary-btn" onClick={() => onNavigate('vault')} style={{ padding: '10px 18px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Box size={14} /> 3D Модели и Текстуры
            </button>
          </div>
        </div>

        {/* Live Stats Card */}
        <div style={{ minWidth: 270, padding: 16, borderRadius: 14, background: 'rgba(6, 9, 16, 0.72)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: '#ffe18c' }}>
            <Trophy size={15} /> СТАТИСТИКА СЕССИИ
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ color: '#94a3b8' }}>Всего поставлено:</span>
            <b>{wallet ? formatCredits(wallet.totalWageredCents) : '0.00'}</b>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ color: '#94a3b8' }}>Всего выиграно:</span>
            <b style={{ color: '#34d399' }}>{wallet ? formatCredits(wallet.totalWonCents) : '0.00'}</b>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ color: '#94a3b8' }}>VIP Опыт:</span>
            <b style={{ color: '#f5c451' }}>{wallet?.vipXp ?? 0} XP</b>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#34d399', paddingTop: 4, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <ShieldCheck size={14} /> Provably Fair Nonce: #{wallet?.nonce ?? 0}
          </div>
        </div>
      </div>

      {/* Core Game Modes Grid */}
      <div>
        <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 16, color: '#ffe18c' }}>
          ОСНОВНЫЕ РЕЖИМЫ КАЗИНО
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
          {[
            { id: 'roulette' as TabId, title: '3D Roulette Royale', sub: '60 FPS оптимизация + Three.js + Racetrack', icon: <Coins size={20} color="#f5c451" />, tag: '3D + 60 FPS' },
            { id: 'gems-slot' as TabId, title: 'Gems & Fruits Royale', sub: 'PixiJS v8 + BlurFilter + Streak ×64', icon: <Sparkles size={20} color="#38bdf8" />, tag: 'Custom PixiJS' },
            { id: 'blackjack' as TabId, title: 'Blackjack VIP Стол', sub: 'Стол с крупье, фишки, Hit/Stand/Double', icon: <Spade size={20} color="#34d399" />, tag: 'Крупье' },
            { id: 'crash' as TabId, title: 'Восток-1 • Гагарин', sub: 'Ракета с Гагариным, космос и катапульта', icon: <Flame size={20} color="#f97316" />, tag: 'Гагарин' },
            { id: 'fishing' as TabId, title: 'Рыбалка Ocean King', sub: 'Пушка с сетями, рыбы ×2–×120 и Босс Кракен', icon: <Fish size={20} color="#38bdf8" />, tag: 'NEW Аркада' },
            { id: 'mines' as TabId, title: 'Mines 5×5', sub: 'Сапёр с настраиваемым риском', icon: <Dices size={20} color="#a855f7" />, tag: 'Arcade' },
            { id: 'plinko' as TabId, title: 'Plinko Pro', sub: '8/12/16 рядов, вспышки пинов, залп 5×', icon: <Coins size={20} color="#f43f5e" />, tag: 'До ×1000' },
          ].map((g) => (
            <button
              key={g.id}
              type="button"
              className="glass-card"
              onClick={() => onNavigate(g.id)}
              style={{
                padding: 16,
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                color: '#fff',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {g.icon}
                <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 999, background: 'rgba(255,255,255,0.08)', color: '#cbd5e1' }}>
                  {g.tag}
                </span>
              </div>
              <div className="font-display" style={{ fontSize: 14, fontWeight: 700 }}>{g.title}</div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>{g.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Featured Z1000k Slots */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 className="font-display" style={{ margin: 0, fontSize: 16, color: '#ffe18c' }}>
            ХИТОВЫЕ СЛОТЫ (Z1000k + SLOTOPOL RTP)
          </h3>
          <button type="button" className="secondary-btn" onClick={() => onNavigate('slots')} style={{ padding: '6px 12px', fontSize: 12 }}>
            Смотреть все 13 слотов →
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
          {featuredSlots.map((s) => (
            <button
              key={s.slug}
              type="button"
              className="glass-card"
              onClick={() => onNavigate('slots', s.slug)}
              style={{ padding: 0, overflow: 'hidden', textAlign: 'left', cursor: 'pointer', color: '#fff' }}
            >
              <img src={s.tile} alt={s.title} style={{ width: '100%', height: 118, objectFit: 'cover', display: 'block' }} />
              <div style={{ padding: 12 }}>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700 }}>{s.title}</div>
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>{s.layout} • RTP {s.rtp}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Bets Table */}
      <div className="glass-card" style={{ padding: 18 }}>
        <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 15, color: '#ffe18c' }}>
          ИСТОРИЯ ОПЕРАЦИЙ ЕДИНОГО КОШЕЛЬКА
        </h3>
        {!wallet || wallet.history.length === 0 ? (
          <div style={{ fontSize: 13, color: '#94a3b8' }}>Ставок пока нет — сыграйте в любую игру, и история появится здесь.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ textAlign: 'left', color: '#94a3b8', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <th style={{ padding: '8px 6px' }}>Игра</th>
                  <th style={{ padding: '8px 6px' }}>Ставка</th>
                  <th style={{ padding: '8px 6px' }}>Выигрыш</th>
                  <th style={{ padding: '8px 6px' }}>Итог</th>
                  <th style={{ padding: '8px 6px' }}>Детали</th>
                </tr>
              </thead>
              <tbody>
                {wallet.history.slice(0, 10).map((row) => (
                  <tr key={row.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '8px 6px', fontWeight: 600 }}>{row.game}</td>
                    <td style={{ padding: '8px 6px' }}>{formatCredits(row.betCents)}</td>
                    <td style={{ padding: '8px 6px', color: row.winCents > 0 ? '#34d399' : '#94a3b8' }}>
                      {formatCredits(row.winCents)}
                    </td>
                    <td style={{ padding: '8px 6px', fontWeight: 700, color: row.netCents >= 0 ? '#34d399' : '#f87171' }}>
                      {row.netCents >= 0 ? '+' : ''}
                      {formatCredits(row.netCents)}
                    </td>
                    <td style={{ padding: '8px 6px', color: '#94a3b8' }}>{row.note ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
