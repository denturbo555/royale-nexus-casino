import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { pubUrl } from '../lib/assets.ts'

const MODEL_FILES = [
  { label: '3D Фишка (eknowles chip.glb)', url: pubUrl('assets/models/chip.glb'), scale: 2.2 },
  { label: '3D Стол/Барабан (eknowles test.glb)', url: pubUrl('assets/models/test.glb'), scale: 0.7 },
]

const TEXTURE_GALLERY = [
  { name: 'Фишка 1 (eknowles)', url: pubUrl('assets/models/1.jpg') },
  { name: 'Фишка 5 (eknowles)', url: pubUrl('assets/models/5.jpg') },
  { name: 'Фишка 10 (eknowles)', url: pubUrl('assets/models/10.jpg') },
  { name: 'Фишка 25 (eknowles)', url: pubUrl('assets/models/25.jpg') },
  { name: 'Фишка 50 (eknowles)', url: pubUrl('assets/models/50.jpg') },
  { name: 'Сукно рулетки (eknowles)', url: pubUrl('assets/models/layout-new.png') },
  { name: 'Wild (PixiSlot)', url: pubUrl('assets/slots-classic/wild.png') },
  { name: 'Diamond (PixiSlot)', url: pubUrl('assets/slots-classic/diamond.png') },
  { name: 'Gold Bars (PixiSlot)', url: pubUrl('assets/slots-classic/goldBars.png') },
  { name: 'Coin Heads (KaniCasino)', url: pubUrl('assets/icons/coinHeads.webp') },
  { name: 'Coin Tails (KaniCasino)', url: pubUrl('assets/icons/coinTails.webp') },
  { name: 'Фон House of Ra (Z1000k)', url: pubUrl('assets/slots-classic/bg-ra.webp') },
]

export function ModelsTexturesVault() {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const [selectedModel, setSelectedModel] = useState(0)
  const [selectedSkin, setSelectedSkin] = useState<string | null>(null)
  const [loadStatus, setLoadStatus] = useState('Загрузка 3D Blender модели...')

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const w = container.clientWidth || 640
    const h = 360
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x070b14)

    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100)
    camera.position.set(0, 2.2, 4.2)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(w, h)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const amb = new THREE.AmbientLight(0xffffff, 1.3)
    const dir = new THREE.DirectionalLight(0xffe18c, 2.2)
    dir.position.set(4, 6, 4)
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.1)
    rim.position.set(-4, 3, -3)
    scene.add(amb, dir, rim)

    const grid = new THREE.GridHelper(8, 16, 0x334155, 0x1e293b)
    grid.position.y = -0.8
    scene.add(grid)

    const modelInfo = MODEL_FILES[selectedModel]!
    const loader = new GLTFLoader()
    const texLoader = new THREE.TextureLoader()
    let loadedRoot: THREE.Object3D | null = null
    let disposed = false

    setLoadStatus(`Загрузка ${modelInfo.label}...`)
    loader.load(
      modelInfo.url,
      (gltf) => {
        if (disposed) return
        const root = gltf.scene
        const box = new THREE.Box3().setFromObject(root)
        const size = new THREE.Vector3()
        const center = new THREE.Vector3()
        box.getSize(size)
        box.getCenter(center)
        const maxDim = Math.max(size.x, size.y, size.z, 0.001)
        const normScale = (2.4 / maxDim) * modelInfo.scale
        root.scale.setScalar(normScale)
        root.position.sub(center.multiplyScalar(normScale))

        if (selectedSkin) {
          const tex = texLoader.load(selectedSkin)
          tex.colorSpace = THREE.SRGBColorSpace
          root.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh
              mesh.material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.25 })
            }
          })
        }

        scene.add(root)
        loadedRoot = root
        setLoadStatus(`Модель загружена: ${modelInfo.label}`)
      },
      undefined,
      () => {
        if (!disposed) setLoadStatus(`Не удалось загрузить ${modelInfo.url}`)
      },
    )

    let raf = 0
    const animate = () => {
      if (loadedRoot) {
        loadedRoot.rotation.y += 0.009
      }
      renderer.render(scene, camera)
      raf = requestAnimationFrame(animate)
    }
    raf = requestAnimationFrame(animate)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      renderer.dispose()
    }
  }, [selectedModel, selectedSkin])

  return (
    <div style={{ padding: 24, maxWidth: 1180, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="glass-card" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 20, color: '#ffe18c' }}>
              3D BLENDER МОДЕЛИ (eknowles/roulette-ts)
            </h2>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>{loadStatus}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {MODEL_FILES.map((m, idx) => (
              <button
                key={m.url}
                type="button"
                onClick={() => setSelectedModel(idx)}
                className={selectedModel === idx ? 'gold-btn' : 'secondary-btn'}
                style={{ padding: '7px 12px', fontSize: 12 }}
              >
                {m.label}
              </button>
            ))}
            {selectedSkin && (
              <button
                type="button"
                onClick={() => setSelectedSkin(null)}
                className="secondary-btn"
                style={{ padding: '7px 12px', fontSize: 12 }}
              >
                Ориг. материал
              </button>
            )}
          </div>
        </div>

        <div ref={mountRef} style={{ width: '100%', height: 360, borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)' }} />
      </div>

      <div className="glass-card" style={{ padding: 22 }}>
        <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 17, color: '#ffe18c' }}>
          СОБРАННЫЕ ТЕКСТУРЫ И СПРАЙТЫ (Нажмите, чтобы примерить на 3D модель)
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
          {TEXTURE_GALLERY.map((t) => (
            <button
              key={t.url}
              type="button"
              onClick={() => setSelectedSkin(t.url)}
              style={{
                padding: 10,
                borderRadius: 12,
                background: selectedSkin === t.url ? 'rgba(245,196,81,0.16)' : 'rgba(255,255,255,0.03)',
                border: selectedSkin === t.url ? '1px solid #f5c451' : '1px solid rgba(255,255,255,0.08)',
                cursor: 'pointer',
                textAlign: 'center',
                color: '#e2e8f0',
              }}
            >
              <img src={t.url} alt={t.name} style={{ width: '100%', height: 84, objectFit: 'contain', borderRadius: 6 }} />
              <div style={{ marginTop: 6, fontSize: 11, fontWeight: 600 }}>{t.name}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
