import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { revealState } from './input'
import { usePalette } from './palette'

/**
 * Glowing copper outline of the floor that rides the reveal's clip plane,
 * so the room looks "scanned" into existence from the floor up.
 */
export function ScanFrame({ w, d }: { w: number; d: number }) {
  const c = usePalette()
  const group = useRef<THREE.Group>(null)
  const fill = useRef<THREE.MeshBasicMaterial>(null)
  const line = useRef<THREE.LineBasicMaterial>(null)
  const outline = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints(
      [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => new THREE.Vector3(x, 0, z)),
    )
    return g
  }, [w, d])
  useEffect(() => () => outline.dispose(), [outline])
  const p0 = useMemo(() => new THREE.Vector3(), [])
  const up = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    const g = group.current
    const plane = revealState.plane
    const glow = revealState.glow
    if (!g) return
    g.visible = glow > 0.01 && !!plane
    if (!plane || !g.visible) return
    // slide along local Y until the frame sits exactly on the clip plane
    g.position.y = 0
    g.updateWorldMatrix(true, false)
    p0.setFromMatrixPosition(g.matrixWorld)
    up.set(0, 1, 0).transformDirection(g.matrixWorld)
    const denom = up.dot(plane.normal)
    if (Math.abs(denom) > 1e-4) {
      const scale = g.matrixWorld.getMaxScaleOnAxis()
      g.position.y = -plane.distanceToPoint(p0) / denom / scale
    }
    if (fill.current) fill.current.opacity = 0.1 * glow
    if (line.current) line.current.opacity = 0.95 * glow
  })

  return (
    <group ref={group} visible={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} userData={{ noClip: true }} renderOrder={10}>
        <planeGeometry args={[w, d]} />
        <meshBasicMaterial ref={fill} color={c.accent} transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <lineLoop geometry={outline} userData={{ noClip: true }} renderOrder={11}>
        <lineBasicMaterial ref={line} color={c.accent2} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </lineLoop>
    </group>
  )
}
