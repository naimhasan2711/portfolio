import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

/** Small building blocks shared by the 3D scenes: textures and rounded shapes. */

/** Soft radial sprite drawn once on a canvas (glows, shadows, steam). */
export function useRadialTexture(stops: [number, string][]) {
  const [texture] = useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 128
    const ctx = cv.getContext('2d')
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
      stops.forEach(([o, col]) => g.addColorStop(o, col))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 128, 128)
    }
    return [new THREE.CanvasTexture(cv)]
  }, [stops])
  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

export const SOFT_STOPS: [number, string][] = [
  [0, 'rgba(255,255,255,0.9)'],
  [0.45, 'rgba(255,255,255,0.35)'],
  [1, 'rgba(255,255,255,0)'],
]

export function useCanvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, deps: unknown[]) {
  const texture = useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = width
    cv.height = height
    const ctx = cv.getContext('2d')
    if (ctx) draw(ctx, width, height)
    const t = new THREE.CanvasTexture(cv)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
    // `draw` is recreated each render; deps control regeneration explicitly.
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

export function roundedRectShape(w: number, h: number, r: number) {
  const s = new THREE.Shape()
  s.moveTo(-w / 2 + r, -h / 2)
  s.lineTo(w / 2 - r, -h / 2)
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r)
  s.lineTo(w / 2, h / 2 - r)
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2)
  s.lineTo(-w / 2 + r, h / 2)
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
  s.lineTo(-w / 2, -h / 2 + r)
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
  return s
}

/** Flat rounded rectangle (screens, cards). */
export function useRoundedRect(w: number, h: number, r: number) {
  const geo = useMemo(() => new THREE.ShapeGeometry(roundedRectShape(w, h, r), 6), [w, h, r])
  useEffect(() => () => geo.dispose(), [geo])
  return geo
}

/** Rounded, bevelled slab (desk top, cushions). Built in XY, extruded along Z, centred. */
export function useRoundedSlab(w: number, h: number, r: number, depth: number, bevel: number) {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(roundedRectShape(w - bevel * 2, h - bevel * 2, Math.max(0.001, r - bevel)), {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 4,
      curveSegments: 10,
    })
    g.center()
    return g
  }, [w, h, r, depth, bevel])
  useEffect(() => () => geo.dispose(), [geo])
  return geo
}
