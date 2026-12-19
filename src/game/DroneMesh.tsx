import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { droneActive } from '../store/skillStore.ts'
import { remotePlayer } from './net/peer.ts'
import { playerMotion } from './playerMotion.ts'

function DroneBody({ color }: { color: string }) {
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.42, 0.1, 0.42]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <sphereGeometry args={[0.08, 10, 10]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#7dd3fc" emissiveIntensity={1.2} />
      </mesh>
      {[
        [-0.22, 0.04, -0.22],
        [0.22, 0.04, -0.22],
        [-0.22, 0.04, 0.22],
        [0.22, 0.04, 0.22],
      ].map((pos) => (
        <mesh key={pos.join(',')} position={pos as [number, number, number]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.03, 10]} />
          <meshStandardMaterial color="#94a3b8" />
        </mesh>
      ))}
    </group>
  )
}

export function LocalDrone() {
  const root = useRef<Group>(null)
  useFrame((state) => {
    if (!root.current) return
    const on = droneActive()
    root.current.visible = on
    if (!on) return
    const bob = Math.sin(state.clock.elapsedTime * 4) * 0.12
    root.current.position.set(playerMotion.x, playerMotion.y + 1.85 + bob, playerMotion.z)
    root.current.rotation.y = state.clock.elapsedTime * 1.4
  })
  return (
    <group ref={root} visible={false}>
      <DroneBody color="#38bdf8" />
    </group>
  )
}

export function RemoteDrone() {
  const root = useRef<Group>(null)
  useFrame((state) => {
    if (!root.current) return
    const on = remotePlayer.active && remotePlayer.drone
    root.current.visible = on
    if (!on) return
    const bob = Math.sin(state.clock.elapsedTime * 4 + 1) * 0.12
    root.current.position.set(remotePlayer.x, remotePlayer.y + 1.85 + bob, remotePlayer.z)
    root.current.rotation.y = -state.clock.elapsedTime * 1.4
  })
  return (
    <group ref={root} visible={false}>
      <DroneBody color="#fb7185" />
    </group>
  )
}
