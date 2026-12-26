import { useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import languages from './utils/languageData.json'
import { loadFonts } from './utils/fonts'
import { buildAtlas } from './utils/textAtlas'
import { buildFlower } from './utils/petalCoordinates'
import Experience from './components/Experience'

const PRESETS = {
  low: { label: 'Fast', density: 0.35, segments: 3, glowPass: false, dpr: 1, reflectorRes: 0, reflectorBlur: [0, 0], bloom: false, msaa: 0, dust: 280 },
  medium: { label: 'Balanced', density: 0.6, segments: 4, glowPass: true, dpr: 1.25, reflectorRes: 256, reflectorBlur: [0, 0], bloom: true, msaa: 0, dust: 480 },
  high: { label: 'Ultra', density: 1.0, segments: 6, glowPass: true, dpr: 1.5, reflectorRes: 512, reflectorBlur: [100, 28], bloom: true, msaa: 2, dust: 700 },
}
const NEXT_Q = { low: 'medium', medium: 'high', high: 'low' }

function detectQuality() {
  const param = new URLSearchParams(window.location.search).get('q')
  if (param === 'low' || param === 'medium' || param === 'high') return param
  const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || Math.min(window.innerWidth, window.innerHeight) < 700
  const lowCores = (navigator.hardwareConcurrency || 8) <= 4
  return isMobile || lowCores ? 'low' : 'medium'
}

const initialQuality = detectQuality()

// Press R to replay the growth. Use ?q=low | medium | high to force a quality tier.
export default function App() {
  const [data, setData] = useState(null)
  const [playId, setPlayId] = useState(0)
  const preset = PRESETS[initialQuality]

  useEffect(() => {
    loadFonts().then((stacks) => {
      const atlas = buildAtlas(languages, stacks)
      const t0 = performance.now()
      const flower = buildFlower(atlas.entries, { density: preset.density })
      console.info(`[flower] ${initialQuality} · ${flower.count} sentences · ${flower.languages} languages · ${(performance.now() - t0) | 0} ms`)
      setData({ atlas, flower })
    })
    const onKey = (e) => (e.key === 'r' || e.key === 'R') && setPlayId((n) => n + 1)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [preset.density])

  const cycleQuality = () => {
    const url = new URL(window.location.href)
    url.searchParams.set('q', NEXT_Q[initialQuality] || 'medium')
    window.location.href = url.toString()
  }

  return (
    <>
      <Canvas
        dpr={[1, preset.dpr]}
        gl={{ antialias: initialQuality === 'high', powerPreference: 'high-performance' }}
        camera={{ fov: 38, near: 0.05, far: 250, position: [3, 2, 4] }}
      >
        {data && <Experience key={playId} atlas={data.atlas} flower={data.flower} playId={playId} preset={preset} />}
      </Canvas>
      <div className="hud">
        <button onClick={() => setPlayId((n) => n + 1)} title="Replay (R)">Replay</button>
        <button onClick={cycleQuality} title="Graphics quality">{preset.label}</button>
      </div>
    </>
  )
}
