
import { useRef, useMemo, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import Lobby from './Lobby'
import ProfileCustomize from './Profile'
import Game3D from './Game3D'
import GamePlay from './GamePlay'

const vertexShader = /* glsl */ `
	varying vec2 vUv;
	void main() {
		vUv = uv;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
	}
`
const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uScreen; // 0.0 = Buco Nero (Landing/Login), 1.0 = Alta Atmosfera (Lobby)
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.0 + vec2(100.0);
      a *= 0.5;
    }
    return v;
  }

  vec2 curveCRT(vec2 uv) {
    uv = uv * 2.0 - 1.0;
    vec2 offset = abs(uv.yx) / vec2(4.2, 3.5);
    uv = uv + uv * offset * offset;
    uv = uv * 0.5 + 0.5;
    return uv;
  }

  // Scena 1: Galassia + Buco Nero (Landing e Login)
  vec3 renderCosmos(vec2 uv, float time) {
    vec2 p = (uv - 0.5) * 2.0;
    p.x *= uResolution.x / uResolution.y;

    float r = length(p);

    // Grandezza del buco nero
    float bhRadius = 0.34;
    float lens = 0.075 / (r + 0.05);
    vec2 warpedP = p * (1.0 - lens * 0.6);

    float rotSpeed = time * 0.08;
    mat2 rot = mat2(cos(rotSpeed), -sin(rotSpeed), sin(rotSpeed), cos(rotSpeed));
    vec2 galUv = rot * warpedP * 1.8;

    float n1 = fbm(galUv + vec2(time * 0.03, -time * 0.02));
    float n2 = fbm(galUv * 2.2 - n1 * 1.5);

    vec3 deepSpace = vec3(0.07, 0.04, 0.11);
    vec3 neonPink = vec3(0.95, 0.45, 0.78);
    vec3 acidGreen = vec3(0.35, 0.92, 0.68);
    vec3 softViolet = vec3(0.48, 0.28, 0.78);

    vec3 col = mix(deepSpace, softViolet, smoothstep(0.2, 0.7, n1));
    col = mix(col, neonPink, smoothstep(0.45, 0.85, n2) * 0.75);
    col = mix(col, acidGreen, smoothstep(0.62, 0.92, n1 * n2 * 1.6) * 0.65);

    // Campo stellare
    vec2 starGrid = fract(warpedP * 18.0 + vec2(0.0, time * 0.02)) - 0.5;
    vec2 starId = floor(warpedP * 18.0 + vec2(0.0, time * 0.02));
    float starRnd = hash(starId);
    if (starRnd > 0.94) {
      float d = length(starGrid);
      float twinkle = 0.6 + 0.4 * sin(time * 3.0 + starRnd * 50.0);
      float star = smoothstep(0.08, 0.0, d) * twinkle;
      col += vec3(1.0, 0.92, 0.98) * star;
    }

    // Disco di accrescimento
    vec2 diskP = p;
    diskP.y *= 2.8;
    float tilt = -0.25;
    diskP = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * diskP;
    float diskR = length(diskP);
    float swirl = fbm(vec2(atan(diskP.y, diskP.x) * 3.0 + time * 1.2, diskR * 12.0));

    float diskMask = smoothstep(bhRadius * 0.85, bhRadius * 1.25, diskR) *
                     smoothstep(bhRadius * 2.9, bhRadius * 1.25, diskR);
    vec3 diskColor = mix(vec3(1.0, 0.55, 0.85), vec3(1.0, 0.95, 0.85), swirl);
    col += diskColor * diskMask * (0.9 + 0.5 * swirl);

    // Anello luminoso (Photon Ring)
    float photonRing = smoothstep(0.045, 0.0, abs(r - bhRadius));
    col += vec3(1.0, 0.78, 0.92) * photonRing * 1.3;

    // Nucleo nero assoluto
    float eventHorizon = smoothstep(bhRadius, bhRadius - 0.012, r);
    col = mix(col, vec3(0.01, 0.005, 0.02), eventHorizon);

    return col;
  }

  // Scena 2: Strato più alto dell'atmosfera (Lobby)
  vec3 renderAtmosphere(vec2 uv, float time) {
    vec2 p = uv;
    p.x *= uResolution.x / uResolution.y;

    vec3 upperSpace = vec3(0.04, 0.03, 0.10);
    vec3 midStratosphere = vec3(0.16, 0.09, 0.28);
    vec3 horizonGlow = vec3(0.38, 0.20, 0.46);

    vec3 col = mix(horizonGlow, midStratosphere, smoothstep(0.0, 0.55, uv.y));
    col = mix(col, upperSpace, smoothstep(0.45, 1.0, uv.y));

    // Stelle più nitide verso l'alto
    vec2 starUv = p * 22.0 + vec2(time * 0.015, 0.0);
    vec2 starGrid = fract(starUv) - 0.5;
    vec2 starId = floor(starUv);
    float starRnd = hash(starId);
    if (starRnd > 0.92) {
      float d = length(starGrid);
      float twinkle = 0.55 + 0.45 * sin(time * 2.5 + starRnd * 60.0);
      float altitudeFade = smoothstep(0.05, 0.65, uv.y);
      float star = smoothstep(0.07, 0.0, d) * twinkle * altitudeFade;
      col += vec3(0.92, 0.96, 1.0) * star;
    }

    // Strato 1 di nuvole soffuse
    vec2 cloudUv1 = vec2(p.x * 1.6 - time * 0.045, p.y * 3.2);
    float c1 = fbm(cloudUv1);
    float cloudMask1 = smoothstep(0.42, 0.82, c1);
    vec3 cloudColor1 = mix(vec3(0.32, 0.22, 0.52), vec3(0.85, 0.52, 0.82), smoothstep(0.5, 0.9, c1));
    col = mix(col, cloudColor1, cloudMask1 * 0.48);

    // Strato 2 di cirri luminosi (parallasse)
    vec2 cloudUv2 = vec2(p.x * 2.8 - time * 0.09, p.y * 5.0 + 12.0);
    float c2 = fbm(cloudUv2 + c1 * 0.6);
    float cloudMask2 = smoothstep(0.52, 0.88, c2);
    vec3 cloudColor2 = mix(vec3(0.45, 0.85, 0.78), vec3(0.98, 0.75, 0.92), uv.y);
    col = mix(col, cloudColor2, cloudMask2 * 0.28);

    // Bagliore atmosferico in basso
    float airglow = smoothstep(0.35, 0.0, uv.y) * 0.22;
    col += vec3(0.35, 0.92, 0.68) * airglow;

    return col;
  }

void main() {
    vec2 crtUv = curveCRT(vUv);

    if (crtUv.x < 0.0 || crtUv.x > 1.0 || crtUv.y < 0.0 || crtUv.y > 1.0) {
      gl_FragColor = vec4(0.015, 0.012, 0.02, 1.0);
      return;
    }

    // Intensità effetto CRT: 1.0 su Landing/Login, 0.30 (molto più leggero) nella Lobby
    float crtStrength = (uScreen > 0.5 && uScreen < 1.5) ? 0.30 : 1.0;

    float aberration = (0.0045 * crtStrength) * length(crtUv - 0.5);
    vec3 color;

    if (uScreen > 0.5 && uScreen < 1.5) {
      float r = renderAtmosphere(crtUv + vec2(aberration, 0.0), uTime).r;
      float g = renderAtmosphere(crtUv, uTime).g;
      float b = renderAtmosphere(crtUv - vec2(aberration, 0.0), uTime).b;
      color = vec3(r, g, b);
    } else {
      float r = renderCosmos(crtUv + vec2(aberration, 0.0), uTime).r;
      float g = renderCosmos(crtUv, uTime).g;
      float b = renderCosmos(crtUv - vec2(aberration, 0.0), uTime).b;
      color = vec3(r, g, b);
    }

    float scanline = sin(crtUv.y * uResolution.y * 1.35) * (0.12 * crtStrength);
    color -= scanline;

    float grain = (hash(crtUv * uResolution.xy + fract(uTime * 60.0)) - 0.5) * (0.09 * crtStrength);
    color += grain;

    float flicker = 1.0 - (0.03 * crtStrength) + (0.03 * crtStrength) * sin(uTime * 45.0);
    color *= flicker;

    vec2 vigUv = crtUv * (1.0 - crtUv.yx);
    float vignette = pow(vigUv.x * vigUv.y * 18.0, 0.28);
    color *= mix(1.0, vignette, 0.4 + 0.6 * crtStrength);

    float glassReflection = smoothstep(0.6, 0.0, length(crtUv - vec2(0.25, 0.78))) * 0.07;
    color += vec3(0.8, 0.9, 1.0) * glassReflection;

    gl_FragColor = vec4(color, 1.0);
  }
`

const SLICE_COLOURS = [
	'#f264b8', // rosa neon
	'#3b2363', // viola scuro
	'#4ee6a8', // verde acido
	'#7a42b8', // viola chiaro
	'#ff85d0', // rosa pastello
	'#271742', // indaco
]

const WHEEL_LABELS = [
	'JOLLY',
	'BLACK HOLE',
	'FREE RUN',
	'RANDOM LETTER',
	'HINT X1',
	'FREEZE',
	'TOKENS X2',
	'TOKENS X10',
	'HINT X1',
	'JOLLY',
	'RANDOM LETTER',
	'FREEZE',
]

function FortuneWheel() {
	const wheelGroupRef = useRef()
	const { viewport } = useThree()

	// Texture degli spicchi con sfumatura radiale per dare profondità
	const wheelTexture = useMemo(() => {
		const size = 512
		const canvas = document.createElement('canvas')
		canvas.width = size
		canvas.height = size
		const ctx = canvas.getContext('2d')

		const center = size / 2
		const radius = size / 2 - 14
		const numSlices = 12
		const step = (Math.PI * 2) / numSlices

		for (let i = 0; i < numSlices; i++) {
			const startAngle = i * step
			const endAngle = startAngle + step

			ctx.beginPath()
			ctx.moveTo(center, center)
			ctx.arc(center, center, radius, startAngle, endAngle)
			ctx.closePath()
			ctx.fillStyle = SLICE_COLOURS[i % SLICE_COLOURS.length]
			ctx.fill()

			ctx.lineWidth = 3
			ctx.strokeStyle = '#ffd6f2'
			ctx.stroke()

			// Disegna il testo dello spicchio
			ctx.save()
			ctx.translate(center, center)
			ctx.rotate(startAngle + step / 2)
			ctx.textAlign = 'right'
			ctx.textBaseline = 'middle'
			ctx.fillStyle = '#ffffff'
			ctx.font = "bold 20px 'Share Tech Mono', monospace"
			ctx.shadowColor = 'rgba(0, 0, 0, 0.56)'
			ctx.shadowBlur = 6
			ctx.fillText(WHEEL_LABELS[i % WHEEL_LABELS.length], radius - 35, 0)
			ctx.restore()
		}

		// Ombreggiatura radiale interna per simulare il rilievo
		const grad = ctx.createRadialGradient(center, center, 25, center, center, radius)
		grad.addColorStop(0, 'rgba(0, 0, 0, 0.42)')
		grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.05)')
		grad.addColorStop(0.92, 'rgba(255, 255, 255, 0.18)')
		grad.addColorStop(1, 'rgba(0, 0, 0, 0.65)')
		ctx.fillStyle = grad
		ctx.beginPath()
		ctx.arc(center, center, radius, 0, Math.PI * 2)
		ctx.fill()

		const tex = new THREE.CanvasTexture(canvas)
		tex.anisotropy = 8
		return tex
	}, [])

	// Dimensioni (lascia visibile l'anello nero del buco nero intorno)
	const wheelRadius = (viewport.height / 2) * 0.22
	const wheelThickness = wheelRadius * 0.25
	const numPins = 12

	// Posizioni dei pioli 3D lungo il bordo
	const pins = useMemo(() => {
		return Array.from({ length: numPins }, (_, i) => {
			const angle = (i / numPins) * Math.PI * 2
			return [
				Math.cos(angle) * (wheelRadius * 0.92),
				Math.sin(angle) * (wheelRadius * 0.92),
				wheelThickness * 0.22,
			]
		})
	}, [wheelRadius, wheelThickness])

	// Rotazione lenta e continua in senso orario
	useFrame((_, delta) => {
		if (wheelGroupRef.current) {
			wheelGroupRef.current.rotation.z -= delta * 0.10
		}
	})

	return (
		<group position={[0, 0, 1]}>
			{/* Luci 3D per creare riflessi metallici e ombre sui volumi */}
			<ambientLight intensity={0.5} />
			<directionalLight position={[2, 3, 5]} intensity={2.0} color="#ffd6f2" />
			<pointLight position={[-2, -2, 3]} intensity={1.5} color="#59f0b8" />

			<group ref={wheelGroupRef}>
				{/* 1. Disco frontale con gli spicchi colorati e sfumatura 3D */}
				<mesh>
					<circleGeometry args={[wheelRadius, 64]} />
					<meshStandardMaterial
						map={wheelTexture}
						metalness={0.15}
						roughness={0.35}
					/>
				</mesh>

				{/* 2. Cornice tubolare 3D spessa sul bordo esterno */}
				<mesh position={[0, 0, wheelThickness * 0.1]}>
					<torusGeometry args={[wheelRadius, wheelThickness * 0.22, 24, 64]} />
					<meshStandardMaterial
						color="#ffd1f0"
						emissive="#f264b8"
						emissiveIntensity={0.3}
						metalness={0.85}
						roughness={0.15}
					/>
				</mesh>

				{/* 3. Pioli sferici 3D in rilievo lungo il bordo */}
				{pins.map((pos, idx) => (
					<mesh key={idx} position={pos}>
						<sphereGeometry args={[wheelRadius * 0.05, 16, 16]} />
						<meshStandardMaterial
							color="#ffffff"
							emissive="#ffd6f2"
							emissiveIntensity={0.55}
							metalness={1.0}
							roughness={0.1}
						/>
					</mesh>
				))}



				{/* 5. Anello luminoso 3D attorno al mozzo centrale */}
				<mesh position={[0, 0, wheelThickness * 0.12]}>
					<torusGeometry args={[wheelRadius * 0.10, wheelThickness * 0.1, 16, 32]} />
					<meshStandardMaterial
						color="#59f0b8"
						emissive="#59f0b8"
						emissiveIntensity={0.65}
						metalness={0.75}
						roughness={0.15}
					/>
				</mesh>
			</group>
		</group>
	)
}


function CRTScreen({ screen }) {
	const materialRef = useRef()
	const { viewport, size } = useThree()

	const uniforms = useMemo(
		() => ({
			uTime: { value: 0 },
			uResolution: { value: new THREE.Vector2(size.width, size.height) },
			uScreen: { value: 0},
		}),
		[]
	)

	useFrame((state) => {
		if (materialRef.current) {
			materialRef.current.uniforms.uTime.value = state.clock.elapsedTime
			materialRef.current.uniforms.uResolution.value.set(size.width, size.height)

			let screenCode = 0.0
      if (screen === 'lobby'|| screen === 'profile' || screen === 'game') screenCode = 1.0
      else if (screen === 'game') screenCode = 2.0

			materialRef.current.uniforms.uScreen.value = screenCode
		}
	})

	return (
		<mesh scale={[viewport.width, viewport.height, 1]}>
			<planeGeometry args={[1, 1]} />
			<shaderMaterial
				ref={materialRef}
				vertexShader={vertexShader}
				fragmentShader={fragmentShader}
				uniforms={uniforms}
			/>
		</mesh>
	)
}

function LoginWindow({ onClose, onLoginSuccess }) {
	const [userId, setUserId] = useState('')
	const [password, setPassword] = useState('')
	const [error, setError] = useState('')

	const handleSubmit = (e) => {
		e.preventDefault()
		//console.log('Tentativo di login:', { userId, password }) DA SISTEMARE
		console.log('CLICK ENTER:', userId, password)
		if (userId.trim() === 'giomastr42' && password === '12345') {
			setError('')
			onLoginSuccess(userId.trim())
		} else {
			setError('ACCESS DENIED: INVALID CREDENTIALS')
		}

	}

	return (
		<div className="login-overlay">
			<div className="login-wrapper">
				{/* Iconcine laterali a sinistra della finestra che per ora sono inutili */}
				<div className="side-icons">
					<div className="side-icon active">🌐</div>
					<div className="side-icon">▤</div>
					<div className="side-icon">👤</div>
				</div>

				<div className="system-status">SYSTEM ONLINE</div>

				<div className="retro-window">
					{/* Barra titolo con pulsante X per tornare alla ruota */}
					<div className="retro-titlebar">
						<button type="button" className="win-btn" onClick={onClose}>_</button>
						<button type="button" className="win-btn">□</button>
						<button type="button" className="win-btn close" onClick={onClose} title="Chiudi">×</button>
					</div>

					<form className="retro-body" onSubmit={handleSubmit}>
						<div className="retro-header">LOGIN / IDENTIFICATION</div>

						<div className="input-group">
							<label className="label-id">USER_ID:</label>
							<input
								type="text"
								className="retro-input id-field"
								placeholder="user@42firenze"
								value={userId}
								onChange={(e) => setUserId(e.target.value)}
								required
							/>
						</div>

						<div className="input-group">
							<label className="label-pass">PASSWORD:</label>
							<input
								type="password"
								className="retro-input pass-field"
								placeholder="•••••"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								required
							/>
						</div>

						{error && <div className="login-error">{error}</div>}

						<button type="submit" className="enter-btn">
							ENTER
						</button>
					</form>
				</div>

				<div className="system-status">SYSTEM ONLINE</div>
			</div>
		</div>
	)
}

export default function App() {
	const [screen, setScreen] = useState('landing')
	const [currentUser, setCurrentUser] = useState('')
	const [pawnColor, setPawnColor] = useState('#59f0b8')
	const [selectedTable, setSelectedTable] = useState('TBL 01')
	const [gamePlayers, setGamePlayers] = useState([
	{ id: 1, name: 'giomastr42', color: '#ff66c4', oxygen: 100, hints: 0, frozen: false, deceptionReady: false, shield: false },
	{ id: 2, name: 'marco', color: '#4cc9f0', oxygen: 100, hints: 0, frozen: false, deceptionReady: false, shield: false },
	{ id: 3, name: 'sofia', color: '#ffd166', oxygen: 100, hints: 0, frozen: false, deceptionReady: false, shield: false },
	])
	const [activePlayerIndex, setActivePlayerIndex] = useState(0)
	const [spinTrigger, setSpinTrigger] = useState(0)
	const [lastWheelSector, setLastWheelSector] = useState(null)

	const [flyingEvent, setFlyingEvent] = useState(null)

	const handleFlyingImpact = () => {
    const targetIdx = flyingEvent?.targetIdx ?? activePlayerIndex
    const targetPlayer = gamePlayers[targetIdx]
    const newOxygen = Math.floor((targetPlayer.oxygen ?? 0) / 2)

    const updated = gamePlayers.map((p, idx) =>
      idx === targetIdx ? { ...p, oxygen: newOxygen } : p
    )
    setGamePlayers(updated)
    setFlyingEvent(null)

    // Passa al giocatore successivo vivo (o usa la tua funzione di cambio turno)
    let nextIdx = (targetIdx + 1) % updated.length
    while (updated[nextIdx].oxygen <= 0 && nextIdx !== targetIdx) {
      nextIdx = (nextIdx + 1) % updated.length
    }
    setActivePlayerIndex(nextIdx)
  }

	return (
			<div style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', zIndex: 1 }}>
				{screen !== 'game' ? (
					<Canvas
					key="crt-canvas"
					orthographic
					dpr={[1, 1.5]}
					gl={{ powerPreference: 'high-performance', antialias: false }}
					camera={{ zoom: 1, position: [0, 0, 10], near: 0.1, far: 100 }}
					>
					<CRTScreen screen={screen} />
					{screen === 'landing' && <FortuneWheel />}
					</Canvas>
				) : (
					<Canvas
					key="game-3d-canvas"
					dpr={[1, 1.5]}
					gl={{ powerPreference: 'high-performance', antialias: true }}
					camera={{ position: [0, 3.4, 7.6], fov: 48, near: 0.1, far: 100 }}
					onCreated={({ camera }) => camera.lookAt(0, -0.35, 0.1)}
					>
					<color attach="background" args={['#0c051d']} />
					<fog attach="fog" args={['#0c051d', 6, 16]} />
					<Game3D
						players={gamePlayers}
						activePlayerIndex={activePlayerIndex}
						spinTrigger={spinTrigger}
						onSpinComplete={(sector) => setLastWheelSector(sector)}
						flyingEvent={flyingEvent}
  						onFlyingImpact={handleFlyingImpact}
					/>
					</Canvas>
				)}
				{/*</div>*/}

			{screen === 'landing' && (
				<div
					style={{
						position: 'absolute',
						bottom: '13%',
						left: '50%',
						transform: 'translateX(-50%)',
						zIndex: 10,
					}}
				>
					<button className="arcade-btn" onClick={() => setScreen('login')}>
						<span className="arcade-blink">▶</span> PRESS TO SPIN IN
					</button>
				</div>
			)}

			{screen === 'login' && (
				<LoginWindow
					onClose={() => setScreen('landing')}
					onLoginSuccess={(user) => {
						setCurrentUser(user)
						setScreen('lobby')
					}}
				/>
			)}

			{screen === 'lobby' && (
				<Lobby
					username={currentUser}
					onOpenProfile={() => setScreen('profile')}
					onJoinTable={(tableLabel) => {
						setSelectedTable(tableLabel)
						setScreen('game')
					}}
					onLogout={() => {
						setCurrentUser('')
						setScreen('landing')
					}}
				/>
			)}

			{screen === 'game' && (
					<GamePlay
					tableId={selectedTable}
					players={gamePlayers}
					setPlayers={setGamePlayers}
					activePlayerIndex={activePlayerIndex}
					setActivePlayerIndex={setActivePlayerIndex}
					onTriggerSpin={() => setSpinTrigger((prev) => prev + 1)}
					lastWheelSector={lastWheelSector}
					clearWheelSector={() => setLastWheelSector(null)}
					onLeaveTable={() => setScreen('lobby')}
					flyingEvent={flyingEvent}
					setFlyingEvent={setFlyingEvent}
					/>
				)}

			{screen === 'profile' && (
				<ProfileCustomize
					username={currentUser}
					pawnColor={pawnColor}
					onSave={({ username, pawnColor: newColor }) => {
					setCurrentUser(username)
					setPawnColor(newColor)
					setScreen('lobby')
					}}
					onBack={() => setScreen('lobby')}
				/>
			)}
		</div>
	)
}