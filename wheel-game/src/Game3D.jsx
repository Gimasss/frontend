import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export const WHEEL_SECTORS = [
  { label: '500 €', value: 500, color: '#9d4edd' },
  { label: 'PASSA', value: 'PASS', color: '#4a4e69' },
  { label: '2500 €', value: 2500, color: '#ff66c4' },
  { label: '300 €', value: 300, color: '#3a86ff' },
  { label: '750 €', value: 750, color: '#c77dff' },
  { label: 'BUCO NERO', value: 'BANKRUPT', color: '#10081c' },
  { label: '1000 €', value: 1000, color: '#59f0b8' },
  { label: '400 €', value: 400, color: '#ff9e00' },
  { label: '600 €', value: 600, color: '#e0aaff' },
  { label: '1500 €', value: 1500, color: '#f72585' },
  { label: '250 €', value: 250, color: '#4cc9f0' },
  { label: '800 €', value: 800, color: '#7209b7' },
]

function createWheelTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  const cx = 512
  const cy = 512
  const r = 490
  const count = WHEEL_SECTORS.length
  const arc = (Math.PI * 2) / count

  WHEEL_SECTORS.forEach((sec, i) => {
    const startAngle = i * arc
    const endAngle = startAngle + arc

    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, r, startAngle, endAngle)
    ctx.closePath()
    ctx.fillStyle = sec.color
    ctx.fill()

    ctx.lineWidth = 5
    ctx.strokeStyle = '#ffd6f2'
    ctx.stroke()

    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(startAngle + arc / 2)
    ctx.textAlign = 'right'
    ctx.fillStyle = sec.value === 'BANKRUPT' ? '#ff66c4' : '#ffffff'
    ctx.font = 'bold 34px "Share Tech Mono", monospace'
    ctx.shadowColor = 'rgba(0,0,0,0.85)'
    ctx.shadowBlur = 6
    ctx.fillText(sec.label, r - 45, 12)
    ctx.restore()
  })

  // Bordo esterno dorato/neon
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.lineWidth = 14
  ctx.strokeStyle = '#ffd166'
  ctx.stroke()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function GlassPawn({ position, rotationY, color, isActive }) {
  const groupRef = useRef()
  const headRef = useRef()

  const bellGeometry = useMemo(() => {
    const points = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.46, 0.0),
      new THREE.Vector2(0.42, 0.25),
      new THREE.Vector2(0.28, 0.58),
      new THREE.Vector2(0.16, 0.68),
      new THREE.Vector2(0.0, 0.69),
    ]
    return new THREE.LatheGeometry(points, 36)
  }, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (groupRef.current) {
      groupRef.current.position.y = position[1] + (isActive ? Math.sin(t * 4) * 0.06 + 0.05 : Math.sin(t * 1.8 + position[0]) * 0.02)
    }
    if (headRef.current) {
      headRef.current.position.y = 0.96 + Math.sin(t * 2.5 + position[0]) * 0.025
    }
  })

  return (
    <group ref={groupRef} position={position} rotation={[0, rotationY, 0]}>
      {/* Base/corpo traslucido satinato come da ref */}
      <mesh geometry={bellGeometry} castShadow>
        <meshPhysicalMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isActive ? 0.35 : 0.14}
          roughness={0.22}
          metalness={0.05}
          transmission={0.62}
          thickness={0.9}
          ior={1.45}
          iridescence={0.85}
          iridescenceIOR={1.3}
          clearcoat={0.7}
          clearcoatRoughness={0.18}
        />
      </mesh>

      {/* Testa sferica fluttuante */}
      <mesh ref={headRef} position={[0, 0.96, 0]} castShadow>
        <sphereGeometry args={[0.26, 32, 32]} />
        <meshPhysicalMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isActive ? 0.4 : 0.18}
          roughness={0.18}
          metalness={0.05}
          transmission={0.65}
          thickness={0.7}
          ior={1.45}
          iridescence={0.95}
          iridescenceIOR={1.35}
          clearcoat={0.85}
        />
      </mesh>

      {/* Visore/occhi orientati in avanti (verso la ruota) */}
      <group position={[0, 0.96, 0.23]}>
        <mesh position={[-0.07, 0.02, 0]}>
          <sphereGeometry args={[0.024, 12, 12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0.07, 0.02, 0]}>
          <sphereGeometry args={[0.024, 12, 12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>

      {/* Anello luminoso a terra sotto il giocatore attivo */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.48, 0.56, 32]} />
        <meshBasicMaterial
          color={isActive ? '#ffd166' : color}
          transparent
          opacity={isActive ? 0.95 : 0.3}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}

export default function GamePlayScene3D({
  players,
  activePlayerIndex,
  spinTrigger,
  onSpinComplete,
}) {
  const wheelRef = useRef()
  const wheelTexture = useMemo(() => createWheelTexture(), [])

  const spinState = useRef({
    spinning: false,
    velocity: 0,
    lastTrigger: 0,
  })

  // Avvia la rotazione quando spinTrigger incrementa
  if (spinTrigger !== spinState.current.lastTrigger && spinTrigger > 0) {
    spinState.current.lastTrigger = spinTrigger
    spinState.current.spinning = true
    spinState.current.velocity = 0.24 + Math.random() * 0.14
  }

  useFrame(() => {
    if (wheelRef.current && spinState.current.spinning) {
      wheelRef.current.rotation.y += spinState.current.velocity
      spinState.current.velocity *= 0.985 // decelerazione naturale

      if (spinState.current.velocity < 0.0015) {
        spinState.current.spinning = false
        spinState.current.velocity = 0

        // Calcola lo spicchio fermato sotto l'indicatore (lato tabellone / z negativa o positiva)
        const count = WHEEL_SECTORS.length
        const arc = (Math.PI * 2) / count
        const normalized = ((wheelRef.current.rotation.y % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
        // L'indicatore è posizionato sul lato posteriore della ruota (verso il tabellone, angolo -PI/2)
        const pointerAngle = (Math.PI * 1.5 - normalized + Math.PI * 2) % (Math.PI * 2)
        const sectorIdx = Math.floor(pointerAngle / arc) % count
        if (onSpinComplete) {
          onSpinComplete(WHEEL_SECTORS[sectorIdx])
        }
      }
    }
  })

  // Posizioni dei 3 giocatori: sinistra, centro-dietro, destra — tutti rivolti verso il centro della ruota [0, 0, 1.55]
  const playerTransforms = [
    { pos: [-2.15, -0.95, 1.25], rotY: Math.atan2(2.15, 0.3) },   // Sinistra -> guarda verso la ruota
    { pos: [0.0, -0.95, 0.05], rotY: 0 },                          // Centro-dietro -> guarda in avanti verso la ruota
    { pos: [2.15, -0.95, 1.25], rotY: Math.atan2(-2.15, 0.3) },  // Destra -> guarda verso la ruota
  ]

  return (
    <group>
      {/* Luci dedicate per far brillare i pedoni traslucidi e la ruota */}
      <ambientLight intensity={0.9} color="#e0c3fc" />
      <directionalLight position={[3, 6, 4]} intensity={1.8} color="#ffffff" />
      <pointLight position={[-3, 2, 2]} intensity={1.2} color="#ff66c4" />
      <pointLight position={[3, 2, 2]} intensity={1.2} color="#59f0b8" />

      {/* Pedana/pavimento scuro riflessivo sotto ruota e giocatori */}
      <mesh position={[0, -0.96, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4.4, 64]} />
        <meshStandardMaterial
          color="#0d071c"
          roughness={0.35}
          metalness={0.6}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* I 3 Giocatori rivolti verso la ruota */}
      {players.slice(0, 3).map((player, idx) => (
        <GlassPawn
          key={player.id}
          position={playerTransforms[idx].pos}
          rotationY={playerTransforms[idx].rotY}
          color={player.color}
          isActive={idx === activePlayerIndex}
        />
      ))}

      {/* Ruota della Fortuna 3D in primo piano in basso */}
      <group position={[0, -0.82, 1.65]}>
        {/* Disco rotante */}
        <group ref={wheelRef}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.38, 1.38, 0.14, 48]} />
            <meshStandardMaterial map={wheelTexture} roughness={0.3} metalness={0.15} />
          </mesh>

          {/* Pioli metallici lungo il bordo */}
          {Array.from({ length: 24 }).map((_, i) => {
            const a = (i / 24) * Math.PI * 2
            return (
              <mesh key={i} position={[Math.cos(a) * 1.3, 0.11, Math.sin(a) * 1.3]}>
                <cylinderGeometry args={[0.02, 0.02, 0.1, 8]} />
                <meshStandardMaterial color="#ffd166" metalness={0.8} roughness={0.2} />
              </mesh>
            )
          })}

          {/* Mozzo centrale */}
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.22, 0.25, 0.14, 24]} />
            <meshStandardMaterial color="#ffd166" metalness={0.7} roughness={0.25} />
          </mesh>
        </group>

        {/* Indicatore fisso (freccia che punta verso la ruota) */}
        <mesh position={[0, 0.16, -1.36]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.1, 0.26, 4]} />
          <meshStandardMaterial color="#ff2a85" emissive="#ff2a85" emissiveIntensity={0.5} />
        </mesh>
      </group>
    </group>
  )
}