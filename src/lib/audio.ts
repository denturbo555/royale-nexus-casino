import { pubUrl } from './assets.ts'

export type CasinoSfx =
  | 'button'
  | 'cash'
  | 'error'
  | 'spin'
  | 'whoosh'
  | 'win'
  | 'bigwin'
  | 'open'
  | 'upgrade'

const SFX_PATHS: Record<CasinoSfx, string> = {
  button: pubUrl('assets/sounds/button.mp3'),
  cash: pubUrl('assets/sounds/cash.mp3'),
  error: pubUrl('assets/sounds/error.mp3'),
  spin: pubUrl('assets/sounds/spin2.mp3'),
  whoosh: pubUrl('assets/sounds/whoosh.mp3'),
  win: pubUrl('assets/sounds/win.mp3'),
  bigwin: pubUrl('assets/sounds/bigwin.mp3'),
  open: pubUrl('assets/sounds/open.mp3'),
  upgrade: pubUrl('assets/sounds/upgrade.wav'),
}

class SoundManager {
  muted = false
  private cache = new Map<CasinoSfx, HTMLAudioElement>()

  play(sfx: CasinoSfx, volume = 0.55) {
    if (this.muted) return
    try {
      let base = this.cache.get(sfx)
      if (!base) {
        base = new Audio(SFX_PATHS[sfx])
        this.cache.set(sfx, base)
      }
      const clone = base.cloneNode() as HTMLAudioElement
      clone.volume = Math.max(0, Math.min(1, volume))
      void clone.play().catch(() => {})
    } catch {
      // Ignore autoplay errors before first gesture
    }
  }
}

export const soundFx = new SoundManager()
