import { useCallback, useEffect, useState } from 'react'
import {
  Bomb,
  Box,
  CircleDot,
  Coins,
  Dices,
  Fish,
  Flame,
  Gem,
  Home,
  LayoutGrid,
  PlusCircle,
  Spade,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { LobbyHome, type TabId } from './components/LobbyHome.tsx'
import { ModelsTexturesVault } from './components/ModelsTexturesVault.tsx'
import { RouletteSuite } from './games/roulette/RouletteSuite.tsx'
import { SlotTheater } from './games/slots/SlotTheater.tsx'
import { GemsRoyaleSlot } from './games/slots/GemsRoyaleSlot.tsx'
import { BlackjackGame } from './games/arcade/BlackjackGame.tsx'
import { CrashGame } from './games/arcade/CrashGame.tsx'
import { MinesGame } from './games/arcade/MinesGame.tsx'
import { PlinkoGame } from './games/arcade/PlinkoGame.tsx'
import { CoinDiceGame } from './games/arcade/CoinDiceGame.tsx'
import { FishingGame } from './games/arcade/FishingGame.tsx'
import { pubUrl } from './lib/assets.ts'
import { soundFx } from './lib/audio.ts'
import { fetchWallet, formatCredits, getVipInfo, refillWallet, type WalletSnapshot } from './lib/walletClient.ts'

export default function App() {
  const [tab, setTab] = useState<TabId>('lobby')
  const [slotSlug, setSlotSlug] = useState<string | null>(null)
  const [wallet, setWallet] = useState<WalletSnapshot | null>(null)
  const [muted, setMuted] = useState(false)
  const [refilling, setRefilling] = useState(false)

  const refreshWallet = useCallback(async () => {
    try {
      const snap = await fetchWallet()
      setWallet(snap)
    } catch {
      // Ignore transient network errors
    }
  }, [])

  useEffect(() => {
    void refreshWallet()
  }, [refreshWallet])

  function navigate(nextTab: TabId, nextSlotSlug?: string) {
    soundFx.play('button', 0.35)
    setSlotSlug(nextSlotSlug ?? null)
    setTab(nextTab)
  }

  async function handleRefill() {
    setRefilling(true)
    try {
      const snap = await refillWallet(100_000)
      setWallet(snap)
      soundFx.play('cash', 0.65)
    } finally {
      setRefilling(false)
    }
  }

  function toggleMute() {
    const next = !muted
    setMuted(next)
    soundFx.muted = next
  }

  const vip = getVipInfo(wallet?.vipXp ?? 0)
  const balanceCents = wallet?.balanceCents ?? 100_000

  const navItems: { id: TabId; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'lobby', label: 'Лобби и Касса', icon: <Home size={16} /> },
    { id: 'roulette', label: '3D Рулетка + Трек', icon: <CircleDot size={16} />, badge: '3D' },
    { id: 'slots', label: '13 Слотов (Z1000k)', icon: <LayoutGrid size={16} />, badge: '13' },
    { id: 'gems-slot', label: 'Gems Royale (PixiJS)', icon: <Gem size={16} />, badge: '×64' },
    { id: 'blackjack', label: 'Blackjack VIP Стол', icon: <Spade size={16} /> },
    { id: 'crash', label: 'Восток-1 (Гагарин)', icon: <Flame size={16} />, badge: 'NEW' },
    { id: 'fishing', label: 'Рыбалка Ocean King', icon: <Fish size={16} />, badge: 'NEW' },
    { id: 'mines', label: 'Mines 5×5', icon: <Bomb size={16} /> },
    { id: 'plinko', label: 'Plinko Pro', icon: <Coins size={16} />, badge: '16R' },
    { id: 'coin-dice', label: 'Coin Flip & Dice', icon: <Dices size={16} />, badge: 'PF' },
    { id: 'vault', label: '3D Модели & Текстуры', icon: <Box size={16} /> },
  ]

  return (
    <div className="casino-shell">
      {/* Top Bar */}
      <header className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img src={pubUrl('assets/icons/coinPurple.webp')} alt="Logo" style={{ width: 32, height: 32, objectFit: 'contain' }} />
          <div>
            <div className="font-display" style={{ fontSize: 16, fontWeight: 800, color: '#ffe18c', letterSpacing: '0.06em' }}>
              ROYALE NEXUS
            </div>
            <div style={{ fontSize: 10, color: '#94a3b8' }}>UNIFIED CASINO SUITE</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* VIP Badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '5px 12px',
              borderRadius: 10,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              fontSize: 12,
            }}
          >
            <span style={{ fontWeight: 800, color: vip.current.color }}>{vip.current.name}</span>
            <div style={{ width: 54, height: 6, borderRadius: 999, background: '#1e293b', overflow: 'hidden' }}>
              <div style={{ width: `${vip.progress}%`, height: '100%', background: vip.current.color }} />
            </div>
            <span style={{ color: '#94a3b8', fontSize: 11 }}>{wallet?.vipXp ?? 0} XP</span>
          </div>

          {/* Unified Wallet Balance */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '5px 6px 5px 14px',
              borderRadius: 12,
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
            }}
          >
            <div>
              <div style={{ fontSize: 9, color: '#94a3b8', fontWeight: 700 }}>ЕДИНЫЙ БАЛАНС</div>
              <div className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#34d399' }}>
                {formatCredits(balanceCents)} CR
              </div>
            </div>
            <button
              type="button"
              disabled={refilling}
              onClick={() => void handleRefill()}
              className="gold-btn"
              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 11px', fontSize: 12 }}
              title="Добавить +1,000.00 демо-кредитов"
            >
              <PlusCircle size={14} /> +1,000
            </button>
          </div>

          <button
            type="button"
            className="secondary-btn"
            onClick={toggleMute}
            style={{ padding: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            title={muted ? 'Включить звук' : 'Выключить звук'}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside className="sidebar">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => navigate(item.id)}
            className={`nav-btn ${tab === item.id ? 'active' : ''}`}
          >
            {item.icon}
            <span style={{ flex: 1 }}>{item.label}</span>
            {item.badge && (
              <span
                style={{
                  fontSize: 10,
                  padding: '2px 6px',
                  borderRadius: 999,
                  background: 'rgba(245,196,81,0.16)',
                  color: '#ffe18c',
                  fontWeight: 700,
                }}
              >
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </aside>

      {/* Main Content Stage */}
      <main className="main-stage">
        {tab === 'lobby' && <LobbyHome wallet={wallet} onNavigate={navigate} />}
        {tab === 'roulette' && <RouletteSuite balanceCents={balanceCents} onWalletUpdated={() => void refreshWallet()} />}
        {tab === 'slots' && (
          <SlotTheater
            initialSlug={slotSlug}
            onWalletUpdated={() => void refreshWallet()}
            onNeedRefill={() => void handleRefill()}
          />
        )}
        {tab === 'gems-slot' && <GemsRoyaleSlot balanceCents={balanceCents} onWalletUpdated={() => void refreshWallet()} />}
        {tab === 'blackjack' && <BlackjackGame balanceCents={balanceCents} onWalletUpdated={() => void refreshWallet()} />}
        {tab === 'crash' && <CrashGame balanceCents={balanceCents} onWalletUpdated={() => void refreshWallet()} />}
        {tab === 'fishing' && <FishingGame balanceCents={balanceCents} onWalletUpdated={() => void refreshWallet()} />}
        {tab === 'mines' && <MinesGame balanceCents={balanceCents} onWalletUpdated={() => void refreshWallet()} />}
        {tab === 'plinko' && <PlinkoGame balanceCents={balanceCents} onWalletUpdated={() => void refreshWallet()} />}
        {tab === 'coin-dice' && (
          <CoinDiceGame
            balanceCents={balanceCents}
            serverSeedHash={wallet?.serverSeedHash ?? ''}
            nonce={wallet?.nonce ?? 0}
            onWalletUpdated={() => void refreshWallet()}
          />
        )}
        {tab === 'vault' && <ModelsTexturesVault />}
      </main>
    </div>
  )
}
