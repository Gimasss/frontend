import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// 16 spicchi esatti (22.5° ciascuno):
export const WHEEL_SECTORS = [
	{ label: 'OXYGEN', type: 'OXYGEN', color: '#6dd2e6fe' },
	{ label: 'FREEZE', type: 'FREEZE', color: '#43526a' },
	{ label: 'JOLLY', type: 'JOLLY', color: '#c3ed85' },
	{ label: 'OXYGEN', type: 'OXYGEN', color: '#6dd2e6fe' },
	{ label: 'FLOATING OBJECT', type: 'FLOATING OBJECT', color: '#f461b2' },
	{ label: 'FREEZE', type: 'FREEZE', color: '#869bbb' },
	{ label: 'OXYGEN', type: 'OXYGEN', color: '#6dd2e6fe' },
	{ label: 'DECEPTION', type: 'DECEPTION', color: '#a15ed5' },
	{ label: 'OXYGEN', type: 'OXYGEN', color: '#6dd2e6fe' },
	{ label: 'FLOATING OBJECT', type: 'FLOATING OBJECT', color: '#f461b2' },
	{ label: 'OXYGEN', type: 'OXYGEN', color: '#6dd2e6fe' },
	{ label: 'BLACKHOLE', type: 'BLACKHOLE', color: '#321421' },
	{ label: 'JOLLY', type: 'JOLLY', color: '#c3ed85' },
	{ label: 'OXYGEN', type: 'OXYGEN', color: '#6dd2e6fe' },
	{ label: 'FREEZE', type: 'FREEZE', color: '#869bbb' },
	{ label: 'HINT', type: 'HINT', color: '#46cb93' },
]

function createWheelTexture() {
	const canvas = document.createElement('canvas')
	canvas.width = 1024
	canvas.height = 1024
	const ctx = canvas.getContext('2d')
	const cx = 512
	const cy = 512
	const r = 492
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

		ctx.lineWidth = 4
		ctx.strokeStyle = '#0e061c'
		ctx.stroke()

		ctx.save()
		ctx.translate(cx, cy)
		ctx.rotate(startAngle + arc / 2)
		ctx.textAlign = 'right'
		ctx.fillStyle = sec.type === 'BLACKHOLE' ? '#ffffff' : '#0e061c'
		ctx.font = 'bold 32px "Share Tech Mono", monospace'
		ctx.fillText(sec.label, r - 30, 8)
		ctx.restore()
	})

	ctx.beginPath()
	ctx.arc(cx, cy, 90, 0, Math.PI * 2)
	ctx.fillStyle = '#08260b'
	ctx.fill()
	ctx.lineWidth = 8
	ctx.strokeStyle = '#ffd166'
	ctx.stroke()

	const tex = new THREE.CanvasTexture(canvas)
	tex.colorSpace = THREE.SRGBColorSpace
	tex.needsUpdate = true
	return tex
}

// Campo stellare denso a due livelli (posizionato dietro l'arena)
function DenseStarfield() {
	const starsRef = useRef()

	const { brightGeo, dustGeo } = useMemo(() => {
		const brightCount = 3500
		const brightPos = new Float32Array(brightCount * 3)
		for (let i = 0; i < brightCount; i++) {
			brightPos[i * 3] = (Math.random() - 0.5) * 40
			brightPos[i * 3 + 1] = Math.random() * 34 - 16
			brightPos[i * 3 + 2] = -4.5 - Math.random() * 22
		}
		const bGeo = new THREE.BufferGeometry()
		bGeo.setAttribute('position', new THREE.BufferAttribute(brightPos, 3))

		const dustCount = 5000
		const dustPos = new Float32Array(dustCount * 3)
		for (let i = 0; i < dustCount; i++) {
			dustPos[i * 3] = (Math.random() - 0.5) * 44
			dustPos[i * 3 + 1] = Math.random() * 38 - 18
			dustPos[i * 3 + 2] = -5.0 - Math.random() * 24
		}
		const dGeo = new THREE.BufferGeometry()
		dGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))

		return { brightGeo: bGeo, dustGeo: dGeo }
	}, [])

	useFrame((state) => {
		if (starsRef.current) {
			starsRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.03) * 0.015
		}
	})

	return (
		<group ref={starsRef}>
			<points geometry={brightGeo}>
				<pointsMaterial
					color="#ffffff"
					size={0.14}
					transparent
					opacity={0.60}
					fog={false}
				/>
			</points>
			<points geometry={dustGeo}>
				<pointsMaterial
					color="#f2a6ff"
					size={0.075}
					transparent
					opacity={0.25}
					fog={true}
				/>
			</points>
		</group>
	)
}

// Colonna Vaporwave / Dreamcore scanalata con capitello luminoso
function VaporwaveColumn({ position, height = 5.4, radius = 0.28 }) {
	return (
		<group position={position}>
			<mesh position={[0, 0.14, 0]}>
				<boxGeometry args={[radius * 2.8, 0.28, radius * 2.8]} />
				<meshStandardMaterial color="#e8dff5" roughness={0.35} metalness={0.2} />
			</mesh>
			<mesh position={[0, 0.34, 0]}>
				<cylinderGeometry args={[radius * 1.25, radius * 1.4, 0.14, 24]} />
				<meshStandardMaterial color="#ffd6f2" emissive="#ff66c4" emissiveIntensity={0.2} roughness={0.3} />
			</mesh>

			<mesh position={[0, height / 2 + 0.35, 0]}>
				<cylinderGeometry args={[radius * 0.92, radius, height, 20]} />
				<meshStandardMaterial
					color="#f3e8ff"
					emissive="#9d4edd"
					emissiveIntensity={0.14}
					roughness={0.28}
					metalness={0.15}
				/>
			</mesh>

			<mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
				<torusGeometry args={[radius * 1.05, 0.02, 12, 32]} />
				<meshBasicMaterial color="#59f0b8" />
			</mesh>
			<mesh position={[0, height + 0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
				<torusGeometry args={[radius * 1.02, 0.02, 12, 32]} />
				<meshBasicMaterial color="#ff66c4" />
			</mesh>

			<mesh position={[0, height + 0.42, 0]}>
				<cylinderGeometry args={[radius * 1.38, radius * 0.95, 0.22, 24]} />
				<meshStandardMaterial color="#ffd6f2" roughness={0.3} />
			</mesh>
			<mesh position={[0, height + 0.58, 0]}>
				<boxGeometry args={[radius * 2.9, 0.16, radius * 2.9]} />
				<meshStandardMaterial color="#e8dff5" roughness={0.35} />
			</mesh>
		</group>
	)
}

function VaporwaveFloor() {
	const { gridTexture, edgeGeo } = useMemo(() => {
		const w = 1024
		const h = 768 // proporzionato a 7.7 x 5.8 (~4:3) per piastrelle quadrate
		const canvas = document.createElement('canvas')
		canvas.width = w
		canvas.height = h
		const ctx = canvas.getContext('2d')

		const cols = 16
		const rows = 12
		const tileW = w / cols
		const tileH = h / rows

		for (let y = 0; y < rows; y++) {
			for (let x = 0; x < cols; x++) {
				const isLight = (x + y) % 2 === 0
				ctx.fillStyle = isLight ? '#dcd6e8' : '#120b1f'
				ctx.fillRect(x * tileW, y * tileH, tileW, tileH)

				ctx.strokeStyle = isLight
					? 'rgba(130, 110, 160, 0.16)'
					: 'rgba(200, 170, 230, 0.14)'
				ctx.lineWidth = 1.5
				ctx.beginPath()
				ctx.moveTo(x * tileW + Math.random() * tileW, y * tileH)
				ctx.quadraticCurveTo(
					x * tileW + tileW * 0.5,
					y * tileH + tileH * 0.5,
					x * tileW + Math.random() * tileW,
					(y + 1) * tileH
				)
				ctx.stroke()

				ctx.strokeStyle = 'rgba(10, 5, 20, 0.55)'
				ctx.lineWidth = 2
				ctx.strokeRect(x * tileW, y * tileH, tileW, tileH)
			}
		}

		const tex = new THREE.CanvasTexture(canvas)
		tex.colorSpace = THREE.SRGBColorSpace
		tex.anisotropy = 8

		const box = new THREE.BoxGeometry(7.7, 0.01, 5.8)
		const edges = new THREE.EdgesGeometry(box)
		box.dispose()

		return { gridTexture: tex, edgeGeo: edges }
	}, [])

	return (
		<group position={[0, -0.96, 0.25]}>
			<mesh position={[0, -0.08, 0]}>
				<boxGeometry args={[7.7, 0.16, 5.8]} />
				<meshStandardMaterial
					map={gridTexture}
					roughness={0.14}
					metalness={0.35}
				/>
			</mesh>
			<lineSegments position={[0, 0.005, 0]} geometry={edgeGeo}>
				<lineBasicMaterial color="#59f0b8" />
			</lineSegments>

			{/* Cornicione attorno ai 4 lati */}
			<group position={[0, -0.04, 0]}>
				<mesh position={[0, 0, -2.98]}>
					<boxGeometry args={[8.02, 0.26, 0.18]} />
					<meshStandardMaterial color="#f3e8ff" emissive="#9d4edd" emissiveIntensity={0.14} roughness={0.28} metalness={0.15} />
				</mesh>
				<mesh position={[0, 0, 2.98]}>
					<boxGeometry args={[8.02, 0.26, 0.18]} />
					<meshStandardMaterial color="#f3e8ff" emissive="#9d4edd" emissiveIntensity={0.14} roughness={0.28} metalness={0.15} />
				</mesh>
				<mesh position={[-3.93, 0, 0]}>
					<boxGeometry args={[0.18, 0.26, 5.8]} />
					<meshStandardMaterial color="#f3e8ff" emissive="#9d4edd" emissiveIntensity={0.14} roughness={0.28} metalness={0.15} />
				</mesh>
				<mesh position={[3.93, 0, 0]}>
					<boxGeometry args={[0.18, 0.26, 5.8]} />
					<meshStandardMaterial color="#f3e8ff" emissive="#9d4edd" emissiveIntensity={0.14} roughness={0.28} metalness={0.15} />
				</mesh>
			</group>
		</group>
	)
}

//function WheelBaseSemicircle({ position = [0, -0.95, 1.55] }) {
//	const r = 1.85
//	const rectDepth = 1.6 // distanza da z=1.55 fino al cordone anteriore
//	const borderThickness = 0.16 // spessore del cordolo
//	const curbHeight = 0.07 // altezza in rilievo del cordolo

//	// --- REF PER L'ANIMAZIONE DELL'ACQUA ---
//	const waterGroupRef = useRef()
//	// Texture procedurale dell'acqua (si muove in loop)

//	const waterTexture = useMemo(() => {
//		const size = 296
//		const canvas = document.createElement('canvas')
//		canvas.width = size
//		canvas.height = size
//		const ctx = canvas.getContext('2d')

//		// Base scura viola/blu
//		ctx.fillStyle = '#14082b'
//		ctx.fillRect(0, 0, size, size)

//		// Strisce morbide di luce ciano e lilla per simulare le onde
//		for (let i = 0; i < 40; i++) {
//			const x = Math.random() * size
//			const y = Math.random() * size
//			const rx = 18 + Math.random() * 45
//			const ry = 6 + Math.random() * 14
//			const grad = ctx.createRadialGradient(x, y, 2, x, y, rx)
//			grad.addColorStop(0, i % 2 === 0 ? 'rgba(76, 201, 240, 0.35)' : 'rgba(89, 240, 184, 0.25)')
//			grad.addColorStop(1, 'rgba(20, 8, 43, 0)')
//			ctx.fillStyle = grad
//			ctx.beginPath()
//			ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2)
//			ctx.fill()
//		}

//		const tex = new THREE.CanvasTexture(canvas)
//		tex.wrapS = THREE.RepeatWrapping
//		tex.wrapT = THREE.RepeatWrapping
//		tex.repeat.set(2, 2)
//		return tex
//	}, [])

//	const waterMaterial = useMemo(
//		() =>
//			new THREE.MeshStandardMaterial({
//				map: waterTexture,
//				color: '#1a0b33',
//				emissive: '#4cc9f0',
//				emissiveMap: waterTexture,
//				emissiveIntensity: 0.22,
//				roughness: 0.12,
//				metalness: 0.4,
//				transparent: true,
//				opacity: 0.78,
//			}),
//		[waterTexture]
//	)

//	useFrame((state, delta) => {
//		const t = state.clock.getElapsedTime()

//		if (waterGroupRef.current) {
//			waterGroupRef.current.position.y = Math.sin(t * 2.2) * 0.025
//		}

//		// aggiorna in automatico sia il semicerchio sia il rettangolo
//		waterMaterial.emissiveIntensity = 0.45 + Math.sin(t * 2.5) * 0.3
//	})

//	// Solo l'arco posteriore (mezza ciambella / cordolo curvo)
//	const archGeometry = useMemo(() => {
//		const outerR = r + borderThickness / 2
//		const innerR = r - borderThickness / 2
//		const shape = new THREE.Shape()
//		shape.absarc(0, 0, outerR, 0, Math.PI, false)
//		shape.absarc(0, 0, innerR, Math.PI, 0, true)
//		shape.closePath()

//		const geo = new THREE.ExtrudeGeometry(shape, {
//			depth: curbHeight,
//			bevelEnabled: false,
//			//bevelThickness: 0.02,
//			//bevelSize: 0.015,
//			//bevelSegments: 2,
//			curveSegments: 48,
//		})
//		geo.rotateX(-Math.PI / 2)
//		return geo
//	}, [r, borderThickness, curbHeight])

//	const marbleMat = (
//		<meshStandardMaterial
//			color="#f0d8f5"
//			emissive="#5a2a6b"
//			emissiveIntensity={0.18}
//			roughness={0.22}
//			metalness={0.15}
//		/>
//	)

//	return (
//		<group position={position}>
//			{/* --- ACQUA / PISCINETTA semicerchio + rett --- */}
//			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={waterMaterial}>
//				<circleGeometry args={[r - 0.02, 48, 0, Math.PI]} />
//			</mesh>

//			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, rectDepth / 2]} material={waterMaterial}>
//				<planeGeometry args={[(r - 0.02) * 2, rectDepth]} />
//			</mesh>

//			{/* --- CORDOLO 3D IN MARMO --- */}
//			{/* 1. Arco posteriore */}
//			<mesh geometry={archGeometry} position={[0, 0, 0]} castShadow receiveShadow>
//				{marbleMat}
//			</mesh>

//			{/* 2. Lato sinistro dritto */}
//			<mesh position={[-r, curbHeight / 2, rectDepth / 2]} castShadow receiveShadow>
//				<boxGeometry args={[borderThickness, curbHeight, rectDepth]} />
//				{marbleMat}
//			</mesh>

//			{/* 3. Lato destro dritto */}
//			<mesh position={[r, curbHeight / 2, rectDepth / 2]} castShadow receiveShadow>
//				<boxGeometry args={[borderThickness, curbHeight, rectDepth]} />
//				{marbleMat}
//			</mesh>

//			{/* --- FILO NEON INTERNO A PELO D'ACQUA --- */}
//			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
//				<ringGeometry args={[r - borderThickness / 2 - 0.03, r - borderThickness / 2, 48, 1, 0, Math.PI]} />
//				<meshBasicMaterial color="#59f0b8" side={THREE.DoubleSide} />
//			</mesh>
//			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[-(r - borderThickness / 2 - 0.015), 0.03, rectDepth / 2]}>
//				<planeGeometry args={[0.03, rectDepth]} />
//				<meshBasicMaterial color="#59f0b8" side={THREE.DoubleSide} />
//			</mesh>
//			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[r - borderThickness / 2 - 0.015, 0.03, rectDepth / 2]}>
//				<planeGeometry args={[0.03, rectDepth]} />
//				<meshBasicMaterial color="#59f0b8" side={THREE.DoubleSide} />
//			</mesh>

//			<FortunaGargoyle position={[r, curbHeight, rectDepth - 0.12]} rotation={[0, -0.55, 0]} />
//		</group>
//	)
//}

function WheelBaseSemicircle({ position = [0, -0.95, 1.55] }) {
	const r = 1.85
	const rectDepth = 1.6
	const borderThickness = 0.16
	const curbHeight = 0.08

	// --- SHADER PER ONDE FLUIDE E CONTINUE (ZERO FORME STATICHE) ---
	const waterMaterial = useMemo(() => {
		return new THREE.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			uniforms: {
				uTime: { value: 0 },
				uColorDeep: { value: new THREE.Color('#1e20a8') },
				uColorWave: { value: new THREE.Color('#00b3ff') },
				uColorCrest: { value: new THREE.Color('#ffffff7f') },
			},
			vertexShader: `
				varying vec3 vWorldPos;
				void main() {
					vec4 wp = modelMatrix * vec4(position, 1.0);
					vWorldPos = wp.xyz;
					gl_Position = projectionMatrix * viewMatrix * wp;
				}
			`,
			fragmentShader: `
				uniform float uTime;
				uniform vec3 uColorDeep;
				uniform vec3 uColorWave;
				uniform vec3 uColorCrest;
				varying vec3 vWorldPos;

				void main() {
					// Onde incrociate che scorrono in coordinate mondo (semicerchio e rettangolo restano uniti!)
					float w1 = sin(vWorldPos.x * 4.5 + uTime * 1.2) * 0.5 + 0.5;
					float w2 = sin(vWorldPos.z * 5.0 - uTime * 1.2 + vWorldPos.x * 1.5) * 0.5 + 0.5;
					float w3 = sin((vWorldPos.x - vWorldPos.z) * 3.5 + uTime * 1.4) * 0.5 + 0.5;
					float wave = (w1 * 0.45 + w2 * 0.35 + w3 * 0.20);

					// Colore base + riflessi delle onde + creste luminose
					vec3 col = mix(uColorDeep, uColorWave, smoothstep(0.35, 0.85, wave));
					col = mix(col, uColorCrest, smoothstep(0.82, 0.98, wave) * 0.55);

					//float alpha = mix(0.25, 0.65, smoothstep(0.4, 0.95, wave));
					//gl_FragColor = vec4(col, alpha);
					gl_FragColor = vec4(col, 0.72); // leggermente trasparente per intravedere la base di marmo
				}
			`,
		})
	}, [])

	useFrame((state) => {
		waterMaterial.uniforms.uTime.value = state.clock.getElapsedTime()
	})

	const archGeometry = useMemo(() => {
		const outerR = r + borderThickness / 2
		const innerR = r - borderThickness / 2
		const shape = new THREE.Shape()
		shape.absarc(0, 0, outerR, 0, Math.PI, false)
		shape.absarc(0, 0, innerR, Math.PI, 0, true)
		shape.closePath()

		const geo = new THREE.ExtrudeGeometry(shape, {
			depth: curbHeight,
			bevelEnabled: false,
			curveSegments: 48,
		})
		geo.rotateX(-Math.PI / 2)
		return geo
	}, [r, borderThickness, curbHeight])

	const marbleMat = (
		<meshStandardMaterial
			color="#f0d8f5"
			emissive="#5a2a6b"
			emissiveIntensity={0.18}
			roughness={0.22}
			metalness={0.15}
		/>
	)

	return (
		<group position={position}>
			{/* --- BASE / FONDO IN MARMO (STESSO DELLE COLONNE) --- */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
				<circleGeometry args={[r, 48, 0, Math.PI]} />
				{marbleMat}
			</mesh>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, rectDepth / 2]} receiveShadow>
				<planeGeometry args={[r * 2, rectDepth]} />
				{marbleMat}
			</mesh>

			{/* --- SUPERFICIE ACQUA CON ONDE IN SHADER (SEMICERCHIO + RETTANGOLO UNITI) --- */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} material={waterMaterial}>
				<circleGeometry args={[r - 0.02, 48, 0, Math.PI]} />
			</mesh>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, rectDepth / 2]} material={waterMaterial}>
				<planeGeometry args={[(r - 0.02) * 2, rectDepth]} />
			</mesh>

			{/* --- CORDOLO 3D IN MARMO --- */}
			<mesh geometry={archGeometry} position={[0, 0, 0]} castShadow receiveShadow>
				{marbleMat}
			</mesh>
			<mesh position={[-r, curbHeight / 2, rectDepth / 2]} castShadow receiveShadow>
				<boxGeometry args={[borderThickness, curbHeight, rectDepth]} />
				{marbleMat}
			</mesh>
			<mesh position={[r, curbHeight / 2, rectDepth / 2]} castShadow receiveShadow>
				<boxGeometry args={[borderThickness, curbHeight, rectDepth]} />
				{marbleMat}
			</mesh>

			{/* --- FILO NEON INTERNO A PELO D'ACQUA --- */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
				<ringGeometry args={[r - borderThickness / 2 - 0.03, r - borderThickness / 2, 48, 1, 0, Math.PI]} />
				<meshBasicMaterial color="#59f0b8" side={THREE.DoubleSide} />
			</mesh>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[-(r - borderThickness / 2 - 0.015), 0.035, rectDepth / 2]}>
				<planeGeometry args={[0.03, rectDepth]} />
				<meshBasicMaterial color="#59f0b8" side={THREE.DoubleSide} />
			</mesh>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[r - borderThickness / 2 - 0.015, 0.035, rectDepth / 2]}>
				<planeGeometry args={[0.03, rectDepth]} />
				<meshBasicMaterial color="#59f0b8" side={THREE.DoubleSide} />
			</mesh>
		</group>
	)
}

function FloatingOxygenBar({ Oxygen = 100, color = '#59f0b8', isActive = false }) {
	const ratio = Math.max(0, Math.min(1, Oxygen / 100))

	return (
		<group position={[0, 1.32, 0]} scale={[0.9, 0.9, 1]}>
			<mesh>
				<planeGeometry args={[1.05, 0.24]} />
				<meshBasicMaterial color={isActive ? '#ffd166' : '#c77dff'} side={THREE.DoubleSide} />
			</mesh>
			<mesh position={[0, 0, 0.003]}>
				<planeGeometry args={[0.99, 0.18]} />
				<meshBasicMaterial color="#0e061c" side={THREE.DoubleSide} />
			</mesh>
			<mesh position={[-(0.92 * (1 - ratio)) / 2, 0, 0.006]}>
				<planeGeometry args={[0.92 * ratio, 0.11]} />
				<meshBasicMaterial color={Oxygen <= 25 ? '#ff2a85' : color} side={THREE.DoubleSide} />
			</mesh>
		</group>
	)
}

function GlassPawn({ position, rotationY, player, isActive }) {
	const groupRef = useRef()
	const headRef = useRef()

	const oxygenVal = player.oxygen ?? player.Oxygen ?? 100
	const isEliminated = oxygenVal <= 0
	const isFrozen = player.frozen

	const bellGeometry = useMemo(() => {
		const points = [
			new THREE.Vector2(0.0, 0.0),
			new THREE.Vector2(0.42, 0.0),
			new THREE.Vector2(0.38, 0.23),
			new THREE.Vector2(0.25, 0.52),
			new THREE.Vector2(0.14, 0.62),
			new THREE.Vector2(0.0, 0.63),
		]
		return new THREE.LatheGeometry(points, 36)
	}, [])

	useFrame((state) => {
		const t = state.clock.elapsedTime
		if (groupRef.current) {
			if (isEliminated) {
				groupRef.current.position.y = position[1] + 0.18 + Math.sin(t * 2.2 + position[0]) * 0.08
			} else {
				const bob = isFrozen ? 0 : isActive ? Math.sin(t * 4) * 0.05 + 0.04 : Math.sin(t * 1.8 + position[0]) * 0.02
				groupRef.current.position.y = position[1] + bob
			}
		}
		if (headRef.current) {
			headRef.current.position.y = 0.89 + (isFrozen ? 0 : Math.sin(t * 2.5 + position[0]) * 0.025)
		}
	})

	const displayColor = isEliminated ? '#b8c0ff' : isFrozen ? '#8d99ae' : player.color

	return (
		<group ref={groupRef} position={position} scale={0.72}>
			<group rotation={[0, rotationY, 0]}>
				<mesh geometry={bellGeometry} position={[0, 0.02, 0]}>
					<meshPhysicalMaterial
						color={displayColor}
						emissive={displayColor}
						emissiveIntensity={isEliminated ? 0.15 : isActive ? 0.55 : 0.28}
						roughness={0.2}
						metalness={0.08}
						transparent
						opacity={isEliminated ? 0.28 : 0.82}
						iridescence={1.0}
						iridescenceIOR={1.35}
						clearcoat={0.9}
					/>
				</mesh>

				<mesh position={[0, 0.28, 0]} scale={[0.5, 0.7, 0.5]}>
					<sphereGeometry args={[0.35, 24, 24]} />
					<meshBasicMaterial color="#ffffff" transparent opacity={isEliminated ? 0.1 : 0.28} />
				</mesh>

				<mesh ref={headRef} position={[0, 0.89, 0]}>
					<sphereGeometry args={[0.24, 32, 32]} />
					<meshPhysicalMaterial
						color={displayColor}
						emissive={displayColor}
						emissiveIntensity={isEliminated ? 0.15 : isActive ? 0.6 : 0.32}
						roughness={0.16}
						metalness={0.08}
						transparent
						opacity={isEliminated ? 0.32 : 0.86}
						iridescence={1.0}
						iridescenceIOR={1.4}
						clearcoat={1.0}
					/>
				</mesh>
			</group>

			<FloatingOxygenBar
				Oxygen={oxygenVal}
				color={player.color}
				isActive={isActive}
			/>

			<mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
				<ringGeometry args={[0.44, 0.53, 32]} />
				<meshBasicMaterial
					color={isActive ? '#f4da9c' : displayColor}
					transparent
					opacity={isEliminated ? 0.2 : isActive ? 0.95 : 0.5}
					side={THREE.DoubleSide}
				/>
			</mesh>
		</group>
	)
}
function SpaceDebrisProjectile({ targetPosition, triggerId, onImpact }) {
	const meshRef = useRef()
	const stateRef = useRef({
		active: false,
		progress: 0,
		lastId: null,
		startPos: new THREE.Vector3(),
		endPos: new THREE.Vector3(),
		impacted: false,
	})

	if (triggerId && triggerId !== stateRef.current.lastId) {
		stateRef.current.lastId = triggerId
		stateRef.current.active = true
		stateRef.current.progress = 0
		stateRef.current.impacted = false
		const side = targetPosition[0] >= 0 ? -1 : 1
		stateRef.current.startPos.set(side * 5.2, 2.8, -1.2)
		stateRef.current.endPos.set(targetPosition[0], targetPosition[1] + 0.55, targetPosition[2])
	}

	useFrame((_, delta) => {
		const s = stateRef.current
		if (!s.active || !meshRef.current) return

		s.progress += delta * 1.15 // durata ~0.87s
		const t = Math.min(1, s.progress)

		// Traiettoria parabolica verso il pedone
		meshRef.current.position.lerpVectors(s.startPos, s.endPos, t)
		meshRef.current.position.y += Math.sin(t * Math.PI) * 1.1

		meshRef.current.rotation.x += delta * 6.5
		meshRef.current.rotation.y += delta * 5.0

		if (t >= 1) {
			s.active = false
			if (!s.impacted) {
				s.impacted = true
				onImpact?.()
			}
		}
	})

	if (!stateRef.current.active) return null

	return (
		<group ref={meshRef}>
			{/* Detrito spaziale / asteroide metallico */}
			<mesh>
				<dodecahedronGeometry args={[0.32, 0]} />
				<meshStandardMaterial
					color="#f461b2"
					emissive="#ff2a85"
					emissiveIntensity={0.65}
					metalness={0.75}
					roughness={0.22}
				/>
			</mesh>
			{/* Anello detrito neon */}
			<mesh rotation={[Math.PI / 3, 0.4, 0]}>
				<torusGeometry args={[0.45, 0.035, 8, 24]} />
				<meshBasicMaterial color="#ffd166" />
			</mesh>
		</group>
	)
}

function FortunaGargoyle({ position = [1.95, 0.14, 1.6], rotation = [0, -0.55, 0] }) {
	const marbleMat = (
		<meshStandardMaterial
			color="#f0d8f5"
			emissive="#5a2a6b"
			emissiveIntensity={0.18}
			roughness={0.22}
			metalness={0.15}
		/>
	)

	const goldMat = (
		<meshStandardMaterial
			color="#ffd166"
			emissive="#ff9f1c"
			emissiveIntensity={0.25}
			roughness={0.25}
			metalness={0.65}
		/>
	)

	return (
		<group position={position} rotation={rotation} scale={0.78}>
			{/* Piedistallo / base della statua */}
			<mesh position={[0, 0.08, 0]} castShadow receiveShadow>
				<cylinderGeometry args={[0.24, 0.28, 0.16, 16]} />
				{marbleMat}
			</mesh>
			<mesh position={[0, 0.17, 0]} castShadow>
				<torusGeometry args={[0.23, 0.02, 10, 24]} />
				<meshStandardMaterial color="#59f0b8" emissive="#59f0b8" emissiveIntensity={0.6} />
			</mesh>

			{/* Veste / busto drappeggiato (cono sagomato) */}
			<mesh position={[0, 0.52, 0]} castShadow>
				<cylinderGeometry args={[0.11, 0.22, 0.72, 16]} />
				{marbleMat}
			</mesh>

			{/* Spalle / mantello */}
			<mesh position={[0, 0.86, 0]} scale={[1.2, 0.65, 0.8]} castShadow>
				<sphereGeometry args={[0.15, 16, 16]} />
				{marbleMat}
			</mesh>

			{/* Testa */}
			<mesh position={[0, 1.08, 0.01]} castShadow>
				<sphereGeometry args={[0.12, 20, 20]} />
				{marbleMat}
			</mesh>

			{/* Benda sugli occhi (fascia dorata con nodo posteriore) */}
			<mesh position={[0, 1.09, 0.015]} rotation={[0.08, 0, 0]}>
				<cylinderGeometry args={[0.126, 0.126, 0.055, 20, 1, true]} />
				{goldMat}
			</mesh>
			{/* Nastro dietro la testa */}
			<mesh position={[-0.03, 1.04, -0.14]} rotation={[0.45, 0.2, 0.25]}>
				<boxGeometry args={[0.04, 0.16, 0.015]} />
				{goldMat}
			</mesh>
			<mesh position={[0.03, 1.04, -0.14]} rotation={[0.45, -0.2, -0.25]}>
				<boxGeometry args={[0.04, 0.16, 0.015]} />
				{goldMat}
			</mesh>

			{/* Diadema / corona */}
			<mesh position={[0, 1.19, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
				<torusGeometry args={[0.085, 0.014, 8, 20]} />
				{goldMat}
			</mesh>

			{/* Braccio sinistro che regge una piccola bilancia/sfera della fortuna */}
			<mesh position={[-0.17, 0.82, 0.08]} rotation={[0.7, 0, 0.45]} castShadow>
				<cylinderGeometry args={[0.032, 0.038, 0.34, 10]} />
				{marbleMat}
			</mesh>
			<mesh position={[-0.26, 0.96, 0.22]} castShadow>
				<sphereGeometry args={[0.065, 16, 16]} />
				<meshStandardMaterial
					color="#4cc9f0"
					emissive="#4cc9f0"
					emissiveIntensity={0.55}
					roughness={0.1}
					metalness={0.3}
				/>
			</mesh>

			{/* Braccio destro verso la mini-ruota del destino */}
			<mesh position={[0.17, 0.78, 0.07]} rotation={[0.4, 0, -0.35]} castShadow>
				<cylinderGeometry args={[0.032, 0.038, 0.32, 10]} />
				{marbleMat}
			</mesh>
			{/* Mini ruota della fortuna dorata */}
			<group position={[0.25, 0.68, 0.14]} rotation={[0, 0.3, 0]}>
				<mesh>
					<torusGeometry args={[0.13, 0.015, 8, 20]} />
					{goldMat}
				</mesh>
				<mesh>
					<boxGeometry args={[0.25, 0.012, 0.012]} />
					{goldMat}
				</mesh>
				<mesh rotation={[0, 0, Math.PI / 2]}>
					<boxGeometry args={[0.25, 0.012, 0.012]} />
					{goldMat}
				</mesh>
			</group>

			{/* Piccole ali stilizzate dietro la schiena (effetto gargoyle) */}
			<mesh position={[-0.16, 0.88, -0.14]} rotation={[0.15, -0.45, 0.35]} castShadow>
				<boxGeometry args={[0.22, 0.36, 0.025]} />
				{marbleMat}
			</mesh>
			<mesh position={[0.16, 0.88, -0.14]} rotation={[0.15, 0.45, -0.35]} castShadow>
				<boxGeometry args={[0.22, 0.36, 0.025]} />
				{marbleMat}
			</mesh>
		</group>
	)
}

export default function Game3D({
	players = [],
	activePlayerIndex = 0,
	spinTrigger = 0,
	onSpinComplete,
	flyingEvent = null,
	onFlyingImpact,
}) {
	const wheelRef = useRef()
	const wheelTexture = useMemo(() => createWheelTexture(), [])

	const spinState = useRef({
		spinning: false,
		velocity: 0,
		lastTrigger: 0,
	})

	if (spinTrigger !== spinState.current.lastTrigger && spinTrigger > 0) {
		spinState.current.lastTrigger = spinTrigger
		spinState.current.spinning = true
		spinState.current.velocity = 0.25 + Math.random() * 0.14
	}

	useFrame(() => {
		if (wheelRef.current && spinState.current.spinning) {
			wheelRef.current.rotation.y += spinState.current.velocity
			spinState.current.velocity *= 0.985

			if (spinState.current.velocity < 0.0015) {
				spinState.current.spinning = false
				spinState.current.velocity = 0

				const count = WHEEL_SECTORS.length
				const arc = (Math.PI * 2) / count
				const normalized = ((wheelRef.current.rotation.y % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
				const pointerAngle = (Math.PI * 1.5 - normalized + Math.PI * 2) % (Math.PI * 2)
				const sectorIdx = Math.floor(pointerAngle / arc) % count
				if (onSpinComplete) {
					onSpinComplete(WHEEL_SECTORS[sectorIdx])
				}
			}
		}
	})

	const wheelPos = [0, -0.84, 1.55]
	const playerTransforms = [
		{ pos: [-2.35, -0.95, 0.70], rotY: Math.atan2(2.55, 0.95) },
		{ pos: [0.0, -0.95, -0.75], rotY: 0 },
		{ pos: [2.35, -0.95, 0.70], rotY: Math.atan2(-2.55, 0.95) },
	]

	return (
		<group>
			<DenseStarfield />

			<ambientLight intensity={0.95} color="#e0c3fc" />
			<directionalLight position={[2, 7, 5]} intensity={1.6} color="#ffd6f2" />
			<pointLight position={[-4.5, 3, 2]} intensity={2.2} color="#ff66c4" />
			<pointLight position={[4.5, 3, 2]} intensity={2.2} color="#59f0b8" />
			<pointLight position={[0, 4, -3]} intensity={1.8} color="#9d4edd" />

			<VaporwaveFloor />

			<VaporwaveColumn position={[-3.45, -0.96, -2.2]} height={5.6} radius={0.26} />
			<VaporwaveColumn position={[3.45, -0.96, -2.2]} height={5.6} radius={0.26} />
			<VaporwaveColumn position={[-3.45, -0.96, 2.72]} height={4.4} radius={0.3} />
			<VaporwaveColumn position={[3.45, -0.96, 2.72]} height={4.4} radius={0.3} />

			{players.slice(0, 3).map((player, idx) => (
				<GlassPawn
					key={player.id}
					position={playerTransforms[idx].pos}
					rotationY={playerTransforms[idx].rotY}
					player={player}
					isActive={idx === activePlayerIndex}
				/>
			))}

			<WheelBaseSemicircle position={[0, -0.95, 1.55]} />

			<group position={wheelPos}>
				<mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
					<torusGeometry args={[1.22, 0.055, 16, 64]} />
					<meshStandardMaterial color="#d5d2d2" metalness={0.85} roughness={0.2} />
				</mesh>

				<group ref={wheelRef}>
					<mesh>
						<cylinderGeometry args={[1.18, 1.18, 0.14, 48]} />
						<meshStandardMaterial map={wheelTexture} roughness={0.3} metalness={0.1} />
					</mesh>

					{WHEEL_SECTORS.map((_, i) => {
						const a = (i / WHEEL_SECTORS.length) * Math.PI * 2
						return (
							<mesh key={i} position={[Math.cos(a) * 1.12, 0.11, Math.sin(a) * 1.12]}>
								<cylinderGeometry args={[0.016, 0.016, 0.09, 8]} />
								<meshStandardMaterial color="#ffffffe0" metalness={0.4} roughness={0.55} />
							</mesh>
						)
					})}

					<mesh position={[0, 0.11, 0]}>
						<cylinderGeometry args={[0.2, 0.24, 0.14, 24]} />
						<meshStandardMaterial color="#d5d2d2" metalness={0.8} roughness={0.2} />
					</mesh>
				</group>

				<mesh position={[0, 0.18, -1.22]} rotation={[Math.PI / 2, 0, 0]}>
					<coneGeometry args={[0.1, 0.26, 4]} />
					<meshStandardMaterial color="#ff2a85" emissive="#ff2a85" emissiveIntensity={0.7} />
				</mesh>
			</group>
			{flyingEvent && (
					<SpaceDebrisProjectile
						triggerId={flyingEvent.id}
						targetPosition={playerTransforms[flyingEvent.targetIdx]?.pos || [0, -0.95, 0]}
						onImpact={onFlyingImpact}
					/>
				)}
		</group>

	)
}