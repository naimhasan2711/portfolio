import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { systemMapLabels } from '../../data/site'
import { revealState } from './input'
import { useDisposable, usePalette } from './palette'
import { STEAM_STOPS, useRadialTexture, useRoundedRect, useRoundedSlab } from './Workspace'
import { ScanFrame, useCanvasTexture } from './Workstation'

/**
 * Living system map: Apps → Services → AI + Data + Cloud, and back.
 * One request travels through the system on a loop, and the laptop and phone
 * screens fill in when the response arrives. Labels live in src/data/site.ts.
 */

type NodeId = 'app' | 'api' | 'ai' | 'database' | 'cloud'
type V3 = [number, number, number]

const BOARD = { w: 4.2, d: 2.8 }
const YAW = -0.38 // three-quarter starting angle

const POS: Record<NodeId, V3> = {
  app: [-1.32, 0, 0.4],
  api: [0.08, 0, -0.1],
  ai: [-0.42, 1.8, -0.9],
  database: [1.5, 0, 0.55],
  cloud: [1.12, 1.62, -0.8],
}

/* ── The story (seconds within one loop) ─────────────────────── */

const LOOP = 8.5
const TAP = 0.7
const LOADED = 5.45
type LinkId = 'app' | 'ai' | 'database' | 'cloud'
const TRIPS: { link: LinkId; start: number; end: number; back: boolean }[] = [
  { link: 'app', start: 0.9, end: 1.9, back: false },
  { link: 'database', start: 2.1, end: 2.9, back: false },
  { link: 'ai', start: 2.1, end: 2.95, back: false },
  { link: 'cloud', start: 2.1, end: 2.95, back: false },
  { link: 'database', start: 3.1, end: 3.9, back: true },
  { link: 'cloud', start: 3.15, end: 3.95, back: true },
  { link: 'ai', start: 3.35, end: 4.2, back: true },
  { link: 'app', start: 4.4, end: 5.4, back: true },
]
const HITS: Record<NodeId, number[]> = {
  app: [TAP, 5.4],
  api: [1.9, 4.2],
  ai: [2.95],
  database: [2.9],
  cloud: [2.95],
}
const TRAIL = 6

/** Data links start at the API hub. */
const LINKS: Record<LinkId, THREE.QuadraticBezierCurve3> = {
  app: new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.22, 0.5, 0), new THREE.Vector3(-0.6, 1.25, 0.1), new THREE.Vector3(-1.05, 0.95, 0.15)),
  ai: new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.9, -0.15), new THREE.Vector3(-0.02, 1.5, -0.55), new THREE.Vector3(-0.3, 1.7, -0.85)),
  database: new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.38, 0.5, 0), new THREE.Vector3(0.93, 1.25, 0.2), new THREE.Vector3(1.38, 0.78, 0.5)),
  cloud: new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.16, 0.9, -0.15), new THREE.Vector3(0.3, 1.5, -0.55), new THREE.Vector3(0.8, 1.58, -0.78)),
}
const LINK_IDS = Object.keys(LINKS) as LinkId[]

/** Story time, shared by the parts of the scene (advanced once per frame by SystemMap). */
const story = { t: LOADED + 1 }

/** 1 right after something reaches the node, fading to 0. */
function hitGlow(node: NodeId) {
  let glow = 0
  for (const at of HITS[node]) {
    const age = story.t - at
    if (age >= 0) glow = Math.max(glow, Math.exp(-age * 2.6))
  }
  return glow
}

/* ── Labels ──────────────────────────────────────────────────── */

/** `front`: keep the label this far in front of its node, whichever way the board is turned. */
function Label({ node, position, front = 0 }: { node: NodeId; position: V3; front?: number }) {
  const c = usePalette()
  const { title, detail } = systemMapLabels[node]
  const sprite = useRef<THREE.Sprite>(null)
  // small screens: only the title, drawn larger
  const compact = useThree((s) => s.size.width < 640)
  const world = useMemo(() => new THREE.Vector3(), [])
  // redraw once the site's fonts are available to the canvas
  const [fonts, setFonts] = useState(false)
  useEffect(() => {
    let alive = true
    Promise.all([document.fonts.load('700 60px "Bricolage Grotesque"'), document.fonts.load('500 36px "JetBrains Mono"')])
      .then(() => alive && setFonts(true))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  const texture = useCanvasTexture(
    512,
    176,
    (ctx, w, h) => {
      ctx.beginPath()
      ctx.roundRect(4, 4, w - 8, h - 8, 40)
      ctx.fillStyle = c.labelBg
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = c.accent
      ctx.stroke()
      ctx.textAlign = 'center'
      ctx.fillStyle = c.labelText
      ctx.font = `700 ${compact ? 100 : 68}px "Bricolage Grotesque", sans-serif`
      ctx.fillText(title, w / 2, compact ? 122 : 80, w - 40)
      if (compact) return
      ctx.fillStyle = c.labelDetail
      ctx.font = '500 44px "JetBrains Mono", monospace'
      ctx.fillText(detail, w / 2, 140, w - 40)
    },
    [title, detail, c, fonts, compact],
  )
  // appears once the build-up reveal has passed it
  useFrame(() => {
    const s = sprite.current
    if (!s) return
    if (front && s.parent) {
      const m = s.parent.matrixWorld.elements
      const yaw = Math.atan2(m[8] ?? 0, m[0] ?? 1)
      s.position.set(position[0] - Math.sin(yaw) * front, position[1], position[2] + Math.cos(yaw) * front)
    }
    if (!revealState.plane) return
    s.visible = revealState.plane.distanceToPoint(s.getWorldPosition(world)) > 0
  })
  return (
    <sprite ref={sprite} position={position} scale={compact ? [1.0, 0.344, 1] : [1.18, 0.406, 1]} renderOrder={20}>
      <spriteMaterial map={texture} transparent depthTest={false} depthWrite={false} toneMapped={false} fog={false} />
    </sprite>
  )
}

/** Ripple on the board when data reaches a node. */
function Ripple({ node, position, radius }: { node: NodeId; position: V3; radius: number }) {
  const c = usePalette()
  const mesh = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(() => {
    const glow = hitGlow(node)
    mesh.current?.scale.setScalar(radius * (1.45 - glow * 0.45))
    if (mat.current) mat.current.opacity = glow * 0.9
  })
  return (
    <mesh ref={mesh} position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.95, 1, 64]} />
      <meshBasicMaterial ref={mat} color={c.accent2} transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

/* ── Board ───────────────────────────────────────────────────── */

function Board() {
  const c = usePalette()
  const slab = useRoundedSlab(BOARD.w, BOARD.d, 0.28, 0.08, 0.02)
  const trim = useRoundedSlab(BOARD.w + 0.03, BOARD.d + 0.03, 0.29, 0.012, 0.004)
  const top = useRoundedRect(BOARD.w - 0.06, BOARD.d - 0.06, 0.26)
  const shadow = useRadialTexture(STEAM_STOPS)
  const texture = useCanvasTexture(
    1024,
    738,
    (ctx, w, h) => {
      ctx.fillStyle = c.board
      ctx.fillRect(0, 0, w, h)
      // dot grid, like an architecture canvas
      ctx.fillStyle = c.boardDots
      for (let x = 24; x < w; x += 32) for (let y = 17; y < h; y += 32) ctx.fillRect(x - 1.5, y - 1.5, 3, 3)
      // circuit traces from the hub to each node
      const px = (x: number) => (x / BOARD.w + 0.5) * w
      const py = (z: number) => (z / BOARD.d + 0.5) * h
      ctx.strokeStyle = c.accent
      ctx.globalAlpha = 0.55
      ctx.lineWidth = 4
      ctx.lineJoin = 'round'
      const [hx, , hz] = POS.api
      for (const id of LINK_IDS) {
        const [x, , z] = POS[id]
        ctx.beginPath()
        ctx.moveTo(px(hx), py(hz))
        const bend = Math.abs(z - hz) * Math.sign(x - hx)
        ctx.lineTo(px(x - bend), py(hz))
        ctx.lineTo(px(x), py(z))
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    },
    [c],
  )
  // ShapeGeometry UVs are in world units: map them to 0..1
  useEffect(() => {
    texture.repeat.set(1 / BOARD.w, 1 / BOARD.d)
    texture.offset.set(0.5, 0.5)
    texture.needsUpdate = true
  }, [texture])
  return (
    <group>
      <mesh position={[0, -0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[BOARD.w * 1.5, BOARD.d * 1.6]} />
        <meshBasicMaterial map={shadow} color={c.shadow} transparent opacity={c.shadowOpacity * 0.8} depthWrite={false} />
      </mesh>
      <mesh geometry={slab} position={[0, -0.062, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color={c.board} roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh geometry={trim} position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color={c.accent} roughness={0.35} metalness={0.7} />
      </mesh>
      <mesh geometry={top} position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <meshStandardMaterial map={texture} roughness={0.6} metalness={0.1} />
      </mesh>
      <ScanFrame w={BOARD.w} d={BOARD.d} />
    </group>
  )
}

/* ── Apps: a laptop and a phone whose screens follow the story ── */

const SCREEN = { w: 360, h: 740 }

/** Screen states: 0 ready · 1 pressed · 10+ loading · 20+ loaded (n rows in). */
function screenState(t: number) {
  if (t < TAP) return 0
  if (t < TAP + 0.25) return 1
  if (t < LOADED) return 10 + (Math.floor(t * 5) % 4)
  return 20 + Math.min(4, Math.floor((t - LOADED) / 0.16))
}

function drawScreen(ctx: CanvasRenderingContext2D, state: number, accent: string, accent2: string) {
  const { w, h } = SCREEN
  const box = (x: number, y: number, bw: number, bh: number, r: number, fill: string) => {
    ctx.beginPath()
    ctx.roundRect(x, y, bw, bh, r)
    ctx.fillStyle = fill
    ctx.fill()
  }
  ctx.fillStyle = '#0f1820'
  ctx.fillRect(0, 0, w, h)
  // header
  box(28, 62, 170, 24, 12, '#f3efe6')
  box(28, 100, 110, 14, 7, '#5d6b75')
  box(w - 78, 60, 50, 50, 25, accent)
  // hero card with a small chart
  const grad = ctx.createLinearGradient(28, 140, w - 28, 310)
  grad.addColorStop(0, accent)
  grad.addColorStop(1, accent2)
  ctx.beginPath()
  ctx.roundRect(28, 140, w - 56, 170, 26)
  ctx.fillStyle = grad
  ctx.fill()
  const loaded = state >= 20
  const rows = loaded ? state - 20 : 0
  const bars = [0.45, 0.7, 0.55, 0.9, 0.65, 1]
  bars.forEach((b, i) => {
    const bh = loaded ? 96 * b * Math.min(1, (rows + 1) / 4) : 10
    box(56 + i * 43, 286 - bh, 26, bh, 7, 'rgba(255,255,255,0.85)')
  })
  // rows: empty → skeleton → content
  const step = state >= 10 && state < 20 ? state - 10 : -1
  for (let i = 0; i < 4; i++) {
    const y = 334 + i * 76
    const on = loaded && i < rows
    box(28, y, w - 56, 64, 16, '#1b2731')
    if (state < 2) continue
    const skeleton = step === i ? '#46545f' : '#2b3944'
    box(42, y + 12, 40, 40, 12, on ? (i % 2 ? '#d99a78' : '#f3efe6') : skeleton)
    box(98, y + 15, 130 - (i % 2) * 24, 13, 6, on ? '#f3efe6' : skeleton)
    box(98, y + 37, 84 + (i % 2) * 20, 10, 5, on ? '#7f8c96' : skeleton)
    if (on) box(w - 84, y + 23, 40, 18, 9, accent)
  }
  // button
  const pressed = state === 1
  box(pressed ? 96 : 88, pressed ? 657 : 652, w - (pressed ? 192 : 176), pressed ? 42 : 52, 26, state < 2 ? (pressed ? '#ffffff' : accent) : '#24313c')
}

function Phone() {
  const c = usePalette()
  const W = 0.66
  const H = 1.32
  const body = useRoundedSlab(W, H, 0.1, 0.05, 0.014)
  const face = useRoundedRect(W - 0.05, H - 0.05, 0.08)
  const bar = useRoundedSlab(0.5, 0.15, 0.07, 0.02, 0.006)
  const base = useRoundedSlab(0.86, 0.56, 0.12, 0.05, 0.015)
  const state = useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = SCREEN.w
    cv.height = SCREEN.h
    const ctx = cv.getContext('2d')
    if (ctx) drawScreen(ctx, 24, c.accent, c.accent2)
    const texture = new THREE.CanvasTexture(cv)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    texture.repeat.set(1 / (W - 0.05), 1 / (H - 0.05))
    texture.offset.set(0.5, 0.5)
    return { ctx, texture, shown: 24 }
  }, [c.accent, c.accent2])
  useEffect(() => () => state.texture.dispose(), [state])

  useFrame(() => {
    const next = screenState(story.t)
    if (next === state.shown || !state.ctx) return
    state.shown = next
    drawScreen(state.ctx, next, c.accent, c.accent2)
    state.texture.needsUpdate = true
  })

  return (
    <group position={[POS.app[0] + 0.5, 0, POS.app[2] + 0.52]} rotation={[0, 0.3, 0]} scale={0.56}>
      <mesh geometry={base} position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={c.accent} metalness={0.7} roughness={0.32} />
      </mesh>
      <group position={[0, 0.09 + H / 2, 0]} rotation={[-0.12, 0, 0]}>
        <mesh geometry={body} castShadow>
          <meshStandardMaterial color={c.chrome} metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh geometry={face} position={[0, 0, 0.042]}>
          <meshBasicMaterial map={state.texture} toneMapped={false} />
        </mesh>
        <mesh position={[0, H / 2 - 0.07, 0.044]}>
          <circleGeometry args={[0.014, 20]} />
          <meshBasicMaterial color="#000000" />
        </mesh>
        {/* camera bar on the back */}
        <mesh geometry={bar} position={[0, H / 2 - 0.22, -0.048]} castShadow>
          <meshStandardMaterial color={c.cabinet} metalness={0.6} roughness={0.3} />
        </mesh>
        {[-0.13, 0.03].map((x) => (
          <mesh key={x} position={[x, H / 2 - 0.22, -0.068]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.02, 32]} />
            <meshStandardMaterial color="#0b1117" metalness={0.8} roughness={0.12} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

const WIDE = { w: 800, h: 500 }

/** Laptop screen: a prompt, a streamed answer and a dashboard. Same states as the phone. */
function drawDashboard(ctx: CanvasRenderingContext2D, state: number, accent: string, accent2: string) {
  const { w, h } = WIDE
  const box = (x: number, y: number, bw: number, bh: number, r: number, fill: string) => {
    ctx.beginPath()
    ctx.roundRect(x, y, bw, bh, r)
    ctx.fillStyle = fill
    ctx.fill()
  }
  const loaded = state >= 20
  const rows = loaded ? state - 20 : 0
  const step = state >= 10 && state < 20 ? state - 10 : -1
  ctx.fillStyle = '#0f1820'
  ctx.fillRect(0, 0, w, h)
  // sidebar
  box(0, 0, 92, h, 0, '#16212a')
  box(26, 28, 40, 40, 12, accent)
  for (let i = 0; i < 4; i++) box(30, 108 + i * 56, 32, 32, 9, i === 0 ? '#d99a78' : '#2b3944')
  // prompt bar with a send button
  box(120, 28, w - 148, 58, 29, '#1b2731')
  box(148, 50, state === 0 ? 210 : 330, 14, 7, state === 0 ? '#5d6b75' : '#f3efe6')
  box(w - 82, 34, 46, 46, 23, state === 1 ? '#ffffff' : accent)
  // answer, streamed line by line
  box(120, 108, 340, 364, 22, '#1b2731')
  box(144, 134, 30, 30, 15, loaded ? accent2 : '#2b3944')
  box(188, 142, 120, 14, 7, loaded ? '#f3efe6' : '#2b3944')
  const widths = [292, 262, 284, 180]
  widths.forEach((lw, i) => box(144, 196 + i * 34, lw, 13, 6, loaded && i < rows ? '#c3cacf' : step === i ? '#46545f' : '#26333d'))
  box(144, 350, 292, 96, 14, '#111b23')
  for (let i = 0; i < 3; i++) box(162, 370 + i * 24, [150, 210, 110][i] ?? 100, 10, 5, loaded && rows > 2 ? (i === 1 ? accent2 : '#7f8c96') : '#22303a')
  // chart card
  const grad = ctx.createLinearGradient(484, 108, w - 28, 300)
  grad.addColorStop(0, accent)
  grad.addColorStop(1, accent2)
  box(484, 108, w - 512, 196, 22, accent)
  ctx.fillStyle = grad
  ctx.fill()
  ;[0.4, 0.62, 0.5, 0.8, 0.7, 1].forEach((b, i) => {
    const bh = loaded ? 130 * b * Math.min(1, (rows + 1) / 4) : 12
    box(512 + i * 40, 282 - bh, 24, bh, 7, 'rgba(255,255,255,0.86)')
  })
  // two stat cards
  ;[484, 636].forEach((x, i) => {
    box(x, 326, 136, 146, 20, '#1b2731')
    box(x + 22, 350, 34, 34, 10, loaded && rows > i ? (i ? '#f3efe6' : accent2) : '#2b3944')
    box(x + 22, 404, 84, 15, 7, loaded && rows > i ? '#f3efe6' : '#2b3944')
    box(x + 22, 432, 56, 11, 5, loaded && rows > i ? '#7f8c96' : '#26333d')
  })
}

function Laptop() {
  const c = usePalette()
  const W = 1.14
  const H = 0.74
  const base = useRoundedSlab(W + 0.16, 0.98, 0.12, 0.05, 0.015)
  const deck = useRoundedSlab(W, 0.72, 0.06, 0.035, 0.01)
  const keys = useRoundedRect(W - 0.16, 0.32, 0.03)
  const pad = useRoundedRect(0.34, 0.18, 0.025)
  const lid = useRoundedSlab(W, H, 0.06, 0.02, 0.008)
  const face = useRoundedRect(W - 0.05, H - 0.05, 0.04)
  const state = useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = WIDE.w
    cv.height = WIDE.h
    const ctx = cv.getContext('2d')
    if (ctx) drawDashboard(ctx, 24, c.accent, c.accent2)
    const texture = new THREE.CanvasTexture(cv)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    texture.repeat.set(1 / (W - 0.05), 1 / (H - 0.05))
    texture.offset.set(0.5, 0.5)
    return { ctx, texture, shown: 24 }
  }, [c.accent, c.accent2])
  useEffect(() => () => state.texture.dispose(), [state])
  useFrame(() => {
    const next = screenState(story.t)
    if (next === state.shown || !state.ctx) return
    state.shown = next
    drawDashboard(state.ctx, next, c.accent, c.accent2)
    state.texture.needsUpdate = true
  })
  return (
    <group position={POS.app} rotation={[0, 0.3, 0]}>
      <mesh geometry={base} position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={c.accent} metalness={0.7} roughness={0.32} />
      </mesh>
      <mesh geometry={deck} position={[0, 0.115, 0.06]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={c.chrome} metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh geometry={keys} position={[0, 0.146, -0.04]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color="#1b2731" roughness={0.7} />
      </mesh>
      <mesh geometry={pad} position={[0, 0.146, 0.27]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color={c.steel} metalness={0.5} roughness={0.4} />
      </mesh>
      <group position={[0, 0.14, -0.3]} rotation={[-0.2, 0, 0]}>
        <mesh geometry={lid} position={[0, H / 2, 0]} castShadow>
          <meshStandardMaterial color={c.chrome} metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh geometry={face} position={[0, H / 2, 0.022]}>
          <meshBasicMaterial map={state.texture} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

/* ── AI: a glowing core inside a small neural network ────────── */

const NEURONS = (() => {
  const g = new THREE.IcosahedronGeometry(0.36, 0)
  const pos = g.getAttribute('position')
  const seen = new Map<string, V3>()
  for (let i = 0; i < pos.count; i++) {
    const v: V3 = [pos.getX(i), pos.getY(i), pos.getZ(i)]
    seen.set(v.map((n) => n.toFixed(2)).join(), v)
  }
  g.dispose()
  return [...seen.values()]
})()

function AiCore() {
  const c = usePalette()
  const float = useRef<THREE.Group>(null)
  const net = useRef<THREE.Group>(null)
  const core = useRef<THREE.MeshStandardMaterial>(null)
  const halo = useRef<THREE.SpriteMaterial>(null)
  const glowMap = useRadialTexture(STEAM_STOPS)
  // shell edges plus spokes to the core
  const wires = useDisposable(() => {
    const shell = new THREE.IcosahedronGeometry(0.36, 0)
    const edges = new THREE.EdgesGeometry(shell)
    const points = [...edges.getAttribute('position').array]
    NEURONS.forEach((v) => points.push(0, 0, 0, ...v))
    shell.dispose()
    edges.dispose()
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  }, [])
  useFrame(({ clock }, dt) => {
    // stays lit while it "thinks" (until its answer leaves)
    const thinking = story.t >= 2.95 && story.t < 3.4 ? 1 : 0
    const glow = Math.max(hitGlow('ai'), thinking)
    if (net.current) {
      net.current.rotation.y += Math.min(dt, 0.1) * (0.35 + glow * 2)
      net.current.rotation.x = 0.35
    }
    if (float.current) float.current.position.y = POS.ai[1] + Math.sin(clock.getElapsedTime() * 0.8 + 1.5) * 0.03
    if (core.current) core.current.emissiveIntensity = 0.45 + glow * 1.4
    if (halo.current) halo.current.opacity = 0.25 + glow * 0.5
  })
  return (
    <group ref={float} position={POS.ai}>
      <sprite scale={1.25}>
        <spriteMaterial ref={halo} map={glowMap} color={c.accent} transparent opacity={0.25} depthWrite={false} toneMapped={false} />
      </sprite>
      <group ref={net}>
        <mesh castShadow>
          <icosahedronGeometry args={[0.17, 1]} />
          <meshStandardMaterial ref={core} color={c.accent} emissive={c.accent} emissiveIntensity={0.45} metalness={0.4} roughness={0.25} flatShading />
        </mesh>
        <lineSegments geometry={wires}>
          <lineBasicMaterial color={c.neuron} transparent opacity={0.55} />
        </lineSegments>
        {NEURONS.map((v, i) => (
          <mesh key={i} position={v} scale={i % 3 ? 0.04 : 0.055} castShadow>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={i % 3 ? c.neuron : c.accent2} roughness={0.35} metalness={0.2} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/* ── API hub: three stacked layers with a core on top ────────── */

function ApiHub() {
  const c = usePalette()
  const l1 = useRoundedSlab(1.02, 1.02, 0.16, 0.13, 0.02)
  const l2 = useRoundedSlab(0.82, 0.82, 0.14, 0.13, 0.02)
  const l3 = useRoundedSlab(0.62, 0.62, 0.12, 0.13, 0.02)
  const seam = useMemo(() => new THREE.BoxGeometry(0.54, 0.03, 0.54), [])
  useEffect(() => () => seam.dispose(), [seam])
  const core = useRef<THREE.Mesh>(null)
  const coreMat = useRef<THREE.MeshStandardMaterial>(null)
  const seams = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const dim = useMemo(() => new THREE.Color(), [])
  const hot = useMemo(() => new THREE.Color(), [])
  useFrame(({ clock }) => {
    const glow = hitGlow('api')
    if (core.current) {
      core.current.rotation.y = clock.getElapsedTime() * 0.6
      core.current.scale.setScalar(1 + glow * 0.22)
    }
    if (coreMat.current) coreMat.current.emissiveIntensity = 0.3 + glow * 1.5
    dim.set(c.accent)
    hot.set(c.accent2)
    seams.current.forEach((m) => m?.color.copy(dim).lerp(hot, glow))
  })
  const layers = [
    { geo: l1, y: 0.09, color: c.cabinet, metal: 0.4 },
    { geo: l2, y: 0.29, color: c.accent, metal: 0.7 },
    { geo: l3, y: 0.49, color: c.block, metal: 0.05 },
  ]
  return (
    <group position={POS.api}>
      {layers.map((l) => (
        <mesh key={l.y} geometry={l.geo} position={[0, l.y, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={l.color} metalness={l.metal} roughness={0.35} />
        </mesh>
      ))}
      {[0.19, 0.39].map((y, i) => (
        <mesh key={y} geometry={seam} position={[0, y, 0]}>
          <meshBasicMaterial
            ref={(m) => {
              seams.current[i] = m
            }}
            color={c.accent}
            toneMapped={false}
          />
        </mesh>
      ))}
      <mesh ref={core} position={[0, 0.8, 0]} castShadow>
        <octahedronGeometry args={[0.17, 0]} />
        <meshStandardMaterial ref={coreMat} color={c.accent} emissive={c.accent} emissiveIntensity={0.3} metalness={0.5} roughness={0.25} flatShading />
      </mesh>
    </group>
  )
}

/* ── Database: stacked discs ─────────────────────────────────── */

function Database() {
  const c = usePalette()
  const disc = useDisposable(() => {
    const [r, h, b] = [0.44, 0.2, 0.035]
    const profile = [[0, 0], [r - b, 0], [r - b * 0.3, b * 0.3], [r, b], [r, h - b], [r - b * 0.3, h - b * 0.3], [r - b, h], [0, h]]
    return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 56)
  }, [])
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  const dim = useMemo(() => new THREE.Color(), [])
  const hot = useMemo(() => new THREE.Color(), [])
  useFrame(() => {
    dim.set(c.accent)
    hot.set(c.accent2)
    // the discs light up one after the other, like a read
    mats.current.forEach((m, i) => {
      const age = story.t - (HITS.database[0] ?? 0) - i * 0.12
      m?.color.copy(dim).lerp(hot, age >= 0 ? Math.exp(-age * 2.6) : 0)
    })
  })
  return (
    <group position={POS.database}>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0, 0.03 + (2 - i) * 0.255, 0]}>
          <mesh geometry={disc} castShadow receiveShadow>
            <meshStandardMaterial color={i === 0 ? c.block : c.disc} metalness={i === 0 ? 0.05 : 0.45} roughness={0.35} />
          </mesh>
          {/* glowing seam under each disc */}
          <mesh position={[0, -0.028, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.06, 48]} />
            <meshBasicMaterial
              ref={(m) => {
                mats.current[i] = m
              }}
              color={c.accent}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ── Cloud ───────────────────────────────────────────────────── */

const PUFFS: [number, number, number, number][] = [
  [0, 0.12, 0, 0.36], [-0.34, 0.02, 0.03, 0.25], [0.35, 0.03, 0, 0.27], [0.16, 0.2, -0.08, 0.27], [-0.17, 0.06, 0.16, 0.24], [0.18, 0, 0.17, 0.23], [-0.55, -0.06, 0, 0.16], [0.59, -0.05, 0.02, 0.17],
]

function Cloud() {
  const c = usePalette()
  const group = useRef<THREE.Group>(null)
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.55 }), [])
  useEffect(() => () => mat.dispose(), [mat])
  useEffect(() => {
    mat.color.set(c.block)
    mat.emissive.set(c.accent)
  }, [mat, c])
  useFrame(({ clock }) => {
    mat.emissiveIntensity = 0.05 + hitGlow('cloud') * 0.6
    if (group.current) group.current.position.y = POS.cloud[1] + Math.sin(clock.getElapsedTime() * 0.8) * 0.03
  })
  return (
    <group ref={group} position={POS.cloud}>
      {PUFFS.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} scale={r} material={mat} castShadow>
          <sphereGeometry args={[1, 28, 20]} />
        </mesh>
      ))}
    </group>
  )
}

/* ── Links and travelling data ───────────────────────────────── */

function Links() {
  const c = usePalette()
  const tubes = useMemo(() => LINK_IDS.map((id) => new THREE.TubeGeometry(LINKS[id], 40, 0.011, 8)), [])
  useEffect(() => () => tubes.forEach((g) => g.dispose()), [tubes])
  const glowMap = useRadialTexture(STEAM_STOPS)
  const packets = useRef<(THREE.Group | null)[]>([])
  useFrame(() => {
    TRIPS.forEach((trip, i) => {
      const g = packets.current[i]
      if (!g) return
      const p = (story.t - trip.start) / (trip.end - trip.start)
      g.visible = p > 0 && p < 1.25
      if (!g.visible) return
      g.children.forEach((o, k) => {
        const u = p - k * 0.045
        o.visible = u >= 0 && u <= 1
        if (!o.visible) return
        const e = u * u * (3 - 2 * u)
        LINKS[trip.link].getPoint((trip.link === 'app') !== trip.back ? 1 - e : e, o.position)
      })
    })
  })
  return (
    <>
      {tubes.map((geo, i) => (
        <mesh key={LINK_IDS[i]} geometry={geo}>
          <meshBasicMaterial color={c.accent} transparent opacity={0.6} toneMapped={false} />
        </mesh>
      ))}
      {TRIPS.map((trip, i) => (
        <group
          key={i}
          visible={false}
          ref={(g) => {
            packets.current[i] = g
          }}
        >
          {Array.from({ length: TRAIL }, (_, k) => (
            <group key={k}>
              <mesh scale={0.05 * (1 - k / (TRAIL + 1))}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshBasicMaterial color={trip.back ? c.packetBack : c.accent2} transparent opacity={1 - k * 0.12} toneMapped={false} />
              </mesh>
              {k === 0 && (
                <sprite scale={0.36}>
                  <spriteMaterial map={glowMap} color={c.accent2} transparent opacity={0.6} depthWrite={false} toneMapped={false} />
                </sprite>
              )}
            </group>
          ))}
        </group>
      ))}
    </>
  )
}

/* ── Scene ───────────────────────────────────────────────────── */

export function SystemMap({ still = false }: { still?: boolean }) {
  // start just before the first tap, once the build-up reveal has finished
  const time = useRef(-2.6)
  useFrame((_, dt) => {
    if (still) {
      story.t = LOADED + 1 // reduced motion: a finished, composed frame
      return
    }
    time.current += Math.min(dt, 0.1)
    story.t = time.current < 0 ? 0 : time.current % LOOP
  }, -1)
  return (
    <group rotation={[0, YAW, 0]}>
      <Board />
      <Laptop />
      <Phone />
      <AiCore />
      <ApiHub />
      <Database />
      <Cloud />
      <Links />
      <Ripple node="app" position={[POS.app[0], 0.008, POS.app[2]]} radius={0.72} />
      <Ripple node="api" position={[POS.api[0], 0.008, POS.api[2]]} radius={0.8} />
      <Ripple node="database" position={[POS.database[0], 0.008, POS.database[2]]} radius={0.6} />
      <Label node="app" position={[POS.app[0] - 0.05, 1.3, POS.app[2] - 0.1]} />
      <Label node="api" position={[POS.api[0], 0.05, POS.api[2]]} front={1.3} />
      <Label node="database" position={[POS.database[0], 1.22, POS.database[2]]} />
      <Label node="ai" position={[POS.ai[0], POS.ai[1] + 0.62, POS.ai[2]]} />
      <Label node="cloud" position={[POS.cloud[0], POS.cloud[1] + 0.76, POS.cloud[2]]} />
    </group>
  )
}
