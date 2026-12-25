import { useEffect, useState } from 'react'
import { ArrowLeft, RefreshCw, Sparkles } from 'lucide-react'
import { pubUrl } from '../../lib/assets.ts'
import { Z1000K_SLOTS, type SlotCatalogItem } from '../../lib/walletClient.ts'
import { soundFx } from '../../lib/audio.ts'

const DARKNESS_SLOT: SlotCatalogItem = {
  slug: 'darkness',
  title: 'Darkness (Vampire 5×4)',
  subtitle: 'Вампирский слот • Streak до ×64, колесо летучих мышей, до 200 FS',
  layout: '5×4 • 20 линий',
  rtp: '96.00%',
  tile: pubUrl('assets/slots-classic/bg-samurai.webp'),
  url: pubUrl('play/darkness/index.html'),
  badge: '200 FS + Wheel',
  highlight: 'Локальный режим с риск-игрой в кости и бонусным колесом ×500',
}

interface Props {
  initialSlug?: string | null
  onWalletUpdated: () => void
  onNeedRefill: () => void
}

export function SlotTheater({ initialSlug, onWalletUpdated, onNeedRefill }: Props) {
  const allSlots = [DARKNESS_SLOT, ...Z1000K_SLOTS]
  const [activeSlot, setActiveSlot] = useState<SlotCatalogItem | null>(() =>
    initialSlug ? allSlots.find((s) => s.slug === initialSlug) ?? Z1000K_SLOTS[0]! : null,
  )

  useEffect(() => {
    if (initialSlug) {
      const found = allSlots.find((s) => s.slug === initialSlug)
      if (found) setActiveSlot(found)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSlug])

  // Sync top-bar wallet when Z1000k slot is active or sends apex:low-balance
  useEffect(() => {
    if (!activeSlot) return
    const interval = window.setInterval(() => {
      onWalletUpdated()
    }, 2200)
    function onMsg(ev: MessageEvent) {
      if (ev.origin !== window.location.origin) return
      if (ev.data && typeof ev.data === 'object' && ev.data.type === 'apex:low-balance') {
        soundFx.play('error', 0.5)
        onNeedRefill()
      }
    }
    window.addEventListener('message', onMsg)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('message', onMsg)
      onWalletUpdated()
    }
  }, [activeSlot, onWalletUpdated, onNeedRefill])

  if (activeSlot) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 18px',
            background: 'rgba(10, 14, 24, 0.92)',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                soundFx.play('button', 0.35)
                setActiveSlot(null)
              }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: 12 }}
            >
              <ArrowLeft size={14} /> Все слоты
            </button>
            <div>
              <span className="font-display" style={{ fontSize: 15, color: '#ffe18c', fontWeight: 700 }}>
                {activeSlot.title}
              </span>
              <span style={{ marginLeft: 10, fontSize: 12, color: '#94a3b8' }}>
                {activeSlot.layout} • RTP {activeSlot.rtp}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="secondary-btn"
            onClick={() => onWalletUpdated()}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: 12 }}
          >
            <RefreshCw size={13} /> Синхр. баланс
          </button>
        </div>

        <iframe
          key={activeSlot.slug}
          src={activeSlot.url}
          title={activeSlot.title}
          style={{ flex: 1, width: '100%', border: 'none', background: '#05070d' }}
        />
      </div>
    )
  }

  return (
    <div style={{ padding: '22px 26px', maxWidth: 1280, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 18 }}>
        <div>
          <h2 className="font-display" style={{ margin: 0, fontSize: 22, color: '#ffe18c' }}>
            КОЛЛЕКЦИЯ СЛОТОВ (Z1000k PixiJS + Slotopol RTP + Darkness)
          </h2>
          <p style={{ margin: '6px 0 0', fontSize: 13, color: '#94a3b8' }}>
            Все 12 слотов Z1000k подключены к единому серверному кошельку (/api/game/spin) с реальной математикой Slotopol, оригинальной графикой .webp и звуком.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
        {allSlots.map((slot) => (
          <div
            key={slot.slug}
            className="glass-card"
            style={{
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              transition: 'transform 0.16s ease, border-color 0.16s ease',
            }}
          >
            <div style={{ position: 'relative', height: 150, overflow: 'hidden', background: '#0b101b' }}>
              <img
                src={slot.tile}
                alt={slot.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  top: 10,
                  left: 10,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: 'rgba(8, 12, 22, 0.82)',
                  border: '1px solid rgba(245, 196, 81, 0.45)',
                  color: '#ffe18c',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {slot.badge}
              </div>
              <div
                style={{
                  position: 'absolute',
                  bottom: 10,
                  right: 10,
                  padding: '3px 8px',
                  borderRadius: 6,
                  background: 'rgba(16, 185, 129, 0.85)',
                  color: '#04120d',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                RTP {slot.rtp}
              </div>
            </div>

            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', flex: 1, gap: 8 }}>
              <div>
                <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>
                  {slot.title}
                </div>
                <div style={{ fontSize: 11, color: '#f5c451', marginTop: 2 }}>{slot.layout}</div>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: '#94a3b8', lineHeight: 1.45, flex: 1 }}>
                {slot.highlight}
              </p>
              <button
                type="button"
                className="gold-btn"
                onClick={() => {
                  soundFx.play('open', 0.45)
                  setActiveSlot(slot)
                }}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Sparkles size={14} /> Играть
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
