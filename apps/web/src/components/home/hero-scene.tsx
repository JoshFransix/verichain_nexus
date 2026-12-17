'use client'

import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Line, MeshDistortMaterial, RoundedBox, Sparkles, Trail } from '@react-three/drei'
import * as THREE from 'three'

interface ScenePalette {
  primary: string
  brand: string
  block: string
  edge: string
  haloBlending: THREE.Blending
  haloOpacity: number
}

const DARK_PALETTE: ScenePalette = {
  primary: '#7c5cff',
  brand: '#22d3ee',
  block: '#15122b',
  edge: '#8b7bff',
  haloBlending: THREE.AdditiveBlending,
  haloOpacity: 0.9,
}

const LIGHT_PALETTE: ScenePalette = {
  primary: '#5b3df5',
  brand: '#0891b2',
  block: '#f4f2ff',
  edge: '#6d5cff',
  haloBlending: THREE.NormalBlending,
  haloOpacity: 0.35,
}

const BLOCKS = 14
const RING_RADIUS = 2.6
const PACKET_SOURCES = [0, 3, 6, 9, 12]
const AGENTS = [
  { radius: 1.3, speed: 0.55, tilt: 0.5, phase: 0 },
  { radius: 1.6, speed: -0.42, tilt: -0.35, phase: 2.1 },
  { radius: 1.9, speed: 0.33, tilt: 1.1, phase: 4.2 },
  { radius: 1.45, speed: -0.6, tilt: 1.6, phase: 1.3 },
]

let haloTexture: THREE.Texture | null = null

function getHaloTexture() {
  if (haloTexture) return haloTexture
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.45)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  haloTexture = new THREE.CanvasTexture(canvas)
  return haloTexture
}

function Halo({ color, scale, palette }: { color: string; scale: number; palette: ScenePalette }) {
  const texture = getHaloTexture()
  return (
    <sprite scale={scale}>
      <spriteMaterial
        map={texture}
        color={color}
        blending={palette.haloBlending}
        opacity={palette.haloOpacity}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  )
}

function Core({ palette }: { palette: ScenePalette }) {
  const shell = useRef<THREE.Mesh>(null)

  useFrame((_, delta) => {
    if (!shell.current) return
    shell.current.rotation.y += delta * 0.25
    shell.current.rotation.x += delta * 0.1
  })

  return (
    <group>
      <mesh ref={shell}>
        <icosahedronGeometry args={[0.8, 1]} />
        <meshBasicMaterial color={palette.edge} wireframe transparent opacity={0.45} toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.5, 64, 64]} />
        <MeshDistortMaterial
          color={palette.primary}
          emissive={palette.primary}
          emissiveIntensity={0.85}
          distort={0.38}
          speed={2.2}
          roughness={0.12}
          metalness={0.25}
        />
      </mesh>
      <Halo color={palette.primary} scale={3.2} palette={palette} />
    </group>
  )
}

function ChainRing({ palette }: { palette: ScenePalette }) {
  const group = useRef<THREE.Group>(null)
  const blocks = useRef<THREE.Mesh[]>([])
  const packets = useRef<THREE.Mesh[]>([])

  const positions = useMemo(
    () =>
      Array.from({ length: BLOCKS }, (_, i) => {
        const angle = (i / BLOCKS) * Math.PI * 2
        return new THREE.Vector3(Math.cos(angle) * RING_RADIUS, 0, Math.sin(angle) * RING_RADIUS)
      }),
    [],
  )

  const curves = useMemo(
    () =>
      PACKET_SOURCES.map((index) => {
        const start = positions[index]
        const control = start.clone().multiplyScalar(0.45).setY(1.2)
        return new THREE.QuadraticBezierCurve3(start, control, new THREE.Vector3())
      }),
    [positions],
  )

  useFrame((state, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.12
    const t = state.clock.elapsedTime
    const active = Math.floor(t * 1.6) % BLOCKS

    blocks.current.forEach((mesh, i) => {
      const material = mesh.material as THREE.MeshStandardMaterial
      material.emissiveIntensity = THREE.MathUtils.lerp(material.emissiveIntensity, i === active ? 2.4 : 0.12, 0.08)
    })

    curves.forEach((curve, i) => {
      const packet = packets.current[i]
      if (!packet) return
      const progress = (t * 0.32 + i / curves.length) % 1
      curve.getPoint(progress, packet.position)
      packet.scale.setScalar(Math.sin(progress * Math.PI) + 0.001)
    })
  })

  return (
    <group ref={group}>
      <Line points={[...positions, positions[0]]} color={palette.edge} lineWidth={1} transparent opacity={0.35} />
      {positions.map((position, i) => (
        <RoundedBox
          key={i}
          ref={(mesh: THREE.Mesh | null) => {
            if (mesh) blocks.current[i] = mesh
          }}
          args={[0.34, 0.34, 0.34]}
          radius={0.07}
          position={position}
          rotation={[0, -(i / BLOCKS) * Math.PI * 2, 0]}
        >
          <meshStandardMaterial color={palette.block} emissive={palette.brand} emissiveIntensity={0.12} metalness={0.55} roughness={0.25} />
        </RoundedBox>
      ))}
      {curves.map((curve, i) => (
        <group key={i}>
          <Line points={curve.getPoints(32)} color={palette.brand} lineWidth={1} transparent opacity={0.16} />
          <mesh
            ref={(mesh) => {
              if (mesh) packets.current[i] = mesh
            }}
          >
            <sphereGeometry args={[0.045, 16, 16]} />
            <meshBasicMaterial color={palette.brand} toneMapped={false} />
            <Halo color={palette.brand} scale={0.5} palette={palette} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Agent({ radius, speed, tilt, phase, palette }: (typeof AGENTS)[number] & { palette: ScenePalette }) {
  const node = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    if (!node.current) return
    const t = state.clock.elapsedTime * speed + phase
    node.current.position.set(Math.cos(t) * radius, Math.sin(t * 1.3) * 0.25, Math.sin(t) * radius)
  })

  return (
    <group rotation={[tilt, 0, tilt * 0.5]}>
      <Trail width={0.5} length={4} color={palette.brand} attenuation={(width) => width * width}>
        <mesh ref={node}>
          <sphereGeometry args={[0.06, 20, 20]} />
          <meshBasicMaterial color={palette.brand} toneMapped={false} />
          <Halo color={palette.brand} scale={0.6} palette={palette} />
        </mesh>
      </Trail>
    </group>
  )
}

const SCENE_HALF_WIDTH = 3.4
const BASE_DISTANCE = 6.6

function CameraFit() {
  useFrame(({ camera, size }) => {
    const perspective = camera as THREE.PerspectiveCamera
    const halfFov = THREE.MathUtils.degToRad(perspective.fov / 2)
    const aspect = size.width / size.height
    perspective.position.z = Math.max(BASE_DISTANCE, SCENE_HALF_WIDTH / (Math.tan(halfFov) * aspect))
  })

  return null
}

function Rig({ children }: { children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!group.current) return
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, state.pointer.x * 0.3, 0.04)
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, 0.32 - state.pointer.y * 0.15, 0.04)
  })

  return (
    <group ref={group} rotation={[0.32, 0, -0.1]}>
      {children}
    </group>
  )
}

interface HeroSceneProps {
  theme: 'light' | 'dark'
  frameloop: 'always' | 'demand' | 'never'
}

export default function HeroScene({ theme, frameloop }: HeroSceneProps) {
  const palette = theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE
  return (
    <Canvas
      frameloop={frameloop}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.6, 6.6], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      eventSource={document.body}
      eventPrefix="client"
      aria-hidden
    >
      <CameraFit />
      <ambientLight intensity={0.5} />
      <pointLight position={[0, 0, 0]} intensity={24} distance={7} color={palette.primary} />
      <directionalLight position={[4, 5, 3]} intensity={1.2} />
      <Rig>
        <Core palette={palette} />
        <ChainRing palette={palette} />
        {AGENTS.map((agent, i) => (
          <Agent key={i} {...agent} palette={palette} />
        ))}
      </Rig>
      <Sparkles count={70} scale={[9, 4.5, 6]} size={2.2} speed={0.3} opacity={0.7} color={palette.brand} />
    </Canvas>
  )
}
