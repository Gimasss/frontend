import { useState } from 'react'
import './Lobby.css'

// Dati e configurazione della lobby restano confinati qui
const MOCK_ONLINE_USERS = [
  { id: 1, name: 'giomastr42', status: 'IN LOBBY' },
  { id: 2, name: 'bpalchet42', status: 'TABLE 01' },
  { id: 3, name: 'mailici42', status: 'TABLE 04' },
  { id: 4, name: 'girindi42', status: 'IN LOBBY' },
]


const MOCK_LEADERBOARD = [
  { rank: '#1', name: 'nebula_99', wins: 42 },
  { rank: '#2', name: 'astro_kat', wins: 31 },
  { rank: '#3', name: 'giomastr42', wins: 18 },
]

const TABLES_CONFIG = [
  {
    id: 'T1',
    label: 'TBL 01',
    players: '2/3',
    x: 10,
    y: 16,
    //path: 'M 33 36 L 22 36 L 22 16 L 17 16',
    path: 'M 35 38 L 20 38 L 20 16 L 10 16',
  },
  {
    id: 'T2',
    label: 'TBL 02',
    players: '1/3',
    x: 12,
    y: 50,
    path: 'M 33 50 L 12 50',
  },
  {
    id: 'T3',
    label: 'TBL 03',
    players: '3/3',
    x: 10,
    y: 84,
    //path: 'M 33 64 L 25 64 L 25 84 L 10 84',
    path: 'M 35 62 L 20 62 L 20 84 L 10 84',

  },
  {
    id: 'T4',
    label: 'TBL 04',
    players: '0/3',
    x: 90,
    y: 16,
    path: 'M 67 38 L 80 38 L 80 16 L 88 16',
  },
  {
    id: 'T5',
    label: 'TBL 05',
    players: '2/3',
    x: 88,
    y: 50,
    path: 'M 67 50 L 88 50',
  },
  {
    id: 'T6',
    label: 'TBL 06',
    players: '1/3',
    x: 90,
    y: 84,
    path: 'M 67 62 L 80 62 L 80 84 L 88 84',
  },
]

export default function Lobby({ username, onLogout, onOpenProfile, onJoinTable}) {
  const [showOnlineList, setShowOnlineList] = useState(false)
  const [showStatsMenu, setShowStatsMenu] = useState(false)
  const [pawns, setPawns] = useState([
    { id: 1, path: TABLES_CONFIG[0].path, color: '#59f0b8' },
    { id: 2, path: TABLES_CONFIG[3].path, color: '#ff66c4' },
  ])
  const [statusMessage, setStatusMessage] = useState('')

  const sendPawnToTable = (table) => {
    const newPawn = {
      id: Date.now() + Math.random(),
      path: table.path,
      color: '#59f0b8',
    }
    setPawns((prev) => [...prev.slice(-6), newPawn])
    setStatusMessage(`ENTERING ${table.label}...`)

    setTimeout(() => {
    if (onJoinTable) onJoinTable(table.label)}, 900)
  }

  const handleQuickJoin = () => {
    const available = TABLES_CONFIG.find((t) => !t.players.startsWith('4')) || TABLES_CONFIG[0]
    sendPawnToTable(available)
  }

  return (
    <div className="lobby-overlay">
      {/* Barra superiore: Utenti online a sinistra, Stats Burger Menu a destra */}
      <div className="hud-topbar">
        <button
          type="button"
          className="hud-badge"
          onClick={() => {
            setShowOnlineList((v) => !v)
            setShowStatsMenu(false)
          }}
        >
          <span className="online-dot" />
          <span>USERS ONLINE: {MOCK_ONLINE_USERS.length}</span>
        </button>

        <button
          type="button"
          className="hud-badge stats-btn"
          onClick={() => {
            setShowStatsMenu((v) => !v)
            setShowOnlineList(false)
          }}
        >
          <span>STATS</span>
          <span style={{ fontSize: '1.2rem', lineHeight: 1 }}>☰</span>
        </button>
      </div>

      {/* Menu a discesa utenti online */}
      {showOnlineList && (
        <div className="online-dropdown">
          <div className="online-dropdown-title">ACTIVE PLAYERS</div>
          {MOCK_ONLINE_USERS.map((u) => (
            <div key={u.id} className="online-user-row">
              <span>{u.name}</span>
              <span style={{ color: '#59f0b8', fontSize: '0.78rem' }}>{u.status}</span>
            </div>
          ))}
        </div>
      )}

      {/* Burger Menu laterale: Dati Account, Vittorie, Classifica e Logout */}
      {showStatsMenu && (
        <div className="stats-drawer">
          <div>
            <div className="drawer-section-title">ACCOUNT DATA</div>
            <div className="stat-row">
              <span style={{ color: '#9ca3af' }}>USER:</span>
              <button
                type="button"
                className="username-link-btn"
                onClick={() => {
                  setShowStatsMenu(false)
                  onOpenProfile()
                }}
                title="Fix your profile"
                >
                  {username || 'giomastr42'}
                </button>
            </div>
            <div className="stat-row">
              <span style={{ color: '#9ca3af' }}>PARTITE VINTE:</span>
              <span>18</span>
            </div>
            <div className="stat-row">
              <span style={{ color: '#9ca3af' }}>WIN RATE:</span>
              <span>64%</span>
            </div>
          </div>

          <div>
            <div className="drawer-section-title">CLASSIFICA (TOP 3)</div>
            {MOCK_LEADERBOARD.map((row) => (
              <div key={row.rank} className="stat-row">
                <span>
                  <strong style={{ color: '#ff66c4' }}>{row.rank}</strong> {row.name}
                </span>
                <span style={{ color: '#59f0b8' }}>{row.wins} W</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="win-btn close"
            style={{ width: '100%', height: '32px', marginTop: '4px', fontFamily: 'inherit' }}
            onClick={onLogout}
          >
            DISCONNECT / LOGOUT
          </button>
        </div>
      )}

      {/* Mappa centrale sospesa: Corridoi SVG + Pedoni + Banner + 6 Tavoli */}
      <div className="arena-map">
        <svg className="corridors-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
          {TABLES_CONFIG.map((t) => (
            <g key={t.id}>
              <path
                d={t.path}
                fill="none"
                stroke="rgba(199, 125, 255, 0.55)"
                strokeWidth="4.6"
                strokeLinejoin="round"
              />
              <path
                d={t.path}
                fill="none"
                stroke="rgba(14, 6, 28, 0.92)"
                strokeWidth="8"
                strokeLinejoin="round"
              />
            </g>
          ))}

          {pawns.map((pawn) => (
            <circle key={pawn.id} r="0.85" fill={pawn.color} className="pawn-dot">
              <animateMotion
                dur="8.8s"
                repeatCount="indefinite"
                path={pawn.path}
              />
            </circle>
          ))}
        </svg>

        {TABLES_CONFIG.map((table) => (
          <div
            key={table.id}
            className="game-table-node"
            style={{ left: `${table.x}%`, top: `${table.y}%` }}
            onClick={() => sendPawnToTable(table)}
            title={`Entra in ${table.label}`}
          >
            <span className="table-name">{table.label}</span>
            <span className="table-count">{table.players}</span>
          </div>
        ))}

        <div className="welcome-box">
          <h2>
            WELCOME
          </h2>
          <h3>
            bitches
          </h3>
          <h4>
            hehe
          </h4>
          {statusMessage && <div className="welcome-sub">{statusMessage}</div>}
        </div>

        <div className="join-table-wrap">
          <button type="button" className="arcade-btn" onClick={handleQuickJoin}>
            <span className="arcade-blink">▶</span> JOIN TABLE
          </button>
        </div>
      </div>
    </div>
  )
}