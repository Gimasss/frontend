import { useState, useMemo } from 'react'
import './GamePlay.css'

const DEFAULT_PLAYERS = [
  { id: 1, name: 'giomastr42', color: '#ff66c4', score: 0 },
  { id: 2, name: 'marco', color: '#4cc9f0', score: 1500 },
  { id: 3, name: 'sofia', color: '#ffd166', score: 0 },
]

const PHRASES = [
  {
    category: 'MODI DI DIRE',
    rows: [
      '  UN  SALTO   ',
      ' NEL  VUOTO   ',
    ],
  },
  {
    category: 'SPAZIO E COSMO',
    rows: [
      '  ORIZZONTE   ',
      ' DEGLI EVENTI ',
    ],
  },
  {
    category: 'RETRO GAMING',
    rows: [
      ' INSERT COIN  ',
      ' TO CONTINUE  ',
    ],
  },
]

const CONSONANTS = ['B', 'C', 'D', 'F', 'G', 'H', 'L', 'M', 'N', 'P', 'Q', 'R', 'S', 'T', 'V', 'Z']
const VOWELS = ['A', 'E', 'I', 'O', 'U']
const VOWEL_COST = 250

export default function GamePlay({
  //tableId = 'TBL 01',
  //players,
  //setPlayers,
  //activePlayerIndex,
  //setActivePlayerIndex,
  //onTriggerSpin,
  //lastWheelSector,
  //clearWheelSector,
  //onLeaveTable,
  tableId = 'TBL 01',
  players = DEFAULT_PLAYERS,
  setPlayers = () => {},
  activePlayerIndex = 1,
  setActivePlayerIndex = () => {},
  onTriggerSpin = () => {},
  lastWheelSector = null,
  clearWheelSector = () => {},
  onLeaveTable = () => {},
}) {
  const [phraseIdx, setPhraseIdx] = useState(0)
  const [revealedLetters, setRevealedLetters] = useState(() => new Set())
  const [phase, setPhase] = useState('SPIN') // 'SPIN' | 'SPINNING' | 'GUESS' | 'ROUND_WON'
  const [bannerText, setBannerText] = useState('')

  const currentPhrase = PHRASES[phraseIdx % PHRASES.length]
  const activePlayer = players[activePlayerIndex]

  // Tutte le lettere uniche presenti nella frase corrente
  const allTargetLetters = useMemo(() => {
    const set = new Set()
    currentPhrase.rows.forEach((row) => {
      for (const ch of row) {
        if (/[A-Z]/.test(ch)) set.add(ch)
      }
    })
    return set
  }, [currentPhrase])

  const isRoundSolved = useMemo(() => {
    for (const ch of allTargetLetters) {
      if (!revealedLetters.has(ch)) return false
    }
    return true
  }, [allTargetLetters, revealedLetters])

  const nextTurn = (msg) => {
    clearWheelSector()
    setPhase('SPIN')
    setActivePlayerIndex((prev) => (prev + 1) % 3)
    if (msg) setBannerText(msg)
  }

  // Reagisce quando la ruota 3D finisce di girare
  if (phase === 'SPINNING' && lastWheelSector) {
    if (lastWheelSector.value === 'PASS') {
      setTimeout(() => nextTurn(`${activePlayer.name.toUpperCase()} PESCA PASSA! TURNO SUCCESSIVO.`), 50)
    } else if (lastWheelSector.value === 'BANKRUPT') {
      setPlayers((prev) =>
        prev.map((p, idx) => (idx === activePlayerIndex ? { ...p, score: 0 } : p))
      )
      setTimeout(() => nextTurn(`BUCO NERO! ${activePlayer.name.toUpperCase()} AZZERA IL MONTEPREMI!`), 50)
    } else {
      setPhase('GUESS')
      setBannerText(`${activePlayer.name.toUpperCase()} HA PESCATO ${lastWheelSector.label} — SCEGLI UNA CONSONANTE`)
    }
  }

  const handleSpinClick = () => {
    if (phase !== 'SPIN') return
    clearWheelSector()
    setPhase('SPINNING')
    setBannerText(`${activePlayer.name.toUpperCase()} GIRA LA RUOTA...`)
    onTriggerSpin()
  }

  const handleLetterClick = (letter) => {
    if (revealedLetters.has(letter) || phase === 'SPINNING' || phase === 'ROUND_WON') return

    const isVowel = VOWELS.includes(letter)

    if (isVowel) {
      if (activePlayer.score < VOWEL_COST) {
        setBannerText(`SERVONO ALMENO ${VOWEL_COST} € PER COMPRARE UNA VOCALE!`)
        return
      }
    } else {
      if (phase !== 'GUESS' || !lastWheelSector || typeof lastWheelSector.value !== 'number') {
        setBannerText('GIRA PRIMA LA RUOTA PER CHIAMARE UNA CONSONANTE!')
        return
      }
    }

    // Conta quante volte la lettera appare nel tabellone
    let occurrences = 0
    currentPhrase.rows.forEach((row) => {
      for (const ch of row) {
        if (ch === letter) occurrences++
      }
    })

    const nextRevealed = new Set(revealedLetters)
    nextRevealed.add(letter)
    setRevealedLetters(nextRevealed)

    if (occurrences > 0) {
      const delta = isVowel ? -VOWEL_COST : lastWheelSector.value * occurrences
      const updatedPlayers = players.map((p, idx) =>
        idx === activePlayerIndex ? { ...p, score: Math.max(0, p.score + delta) } : p
      )
      setPlayers(updatedPlayers)

      // Controlla se la frase è stata completata
      let solvedNow = true
      for (const ch of allTargetLetters) {
        if (!nextRevealed.has(ch)) solvedNow = false
      }

      if (solvedNow) {
        setPhase('ROUND_WON')
        clearWheelSector()
        setBannerText(`🏆 ${activePlayer.name.toUpperCase()} RISOLVE IL TABELLONE E VINCE IL ROUND!`)
      } else {
        clearWheelSector()
        setPhase('SPIN')
        setBannerText(
          isVowel
            ? `CI SONO ${occurrences} "${letter}"! (-${VOWEL_COST} €) — TOCCA ANCORA A ${activePlayer.name.toUpperCase()}`
            : `CI SONO ${occurrences} "${letter}"! (+${delta} €) — GIRA DI NUOVO O COMPRA UNA VOCALE`
        )
      }
    } else {
      if (isVowel) {
        setPlayers((prev) =>
          prev.map((p, idx) =>
            idx === activePlayerIndex ? { ...p, score: Math.max(0, p.score - VOWEL_COST) } : p
          )
        )
      }
      nextTurn(`NESSUNA "${letter}" NEL TABELLONE — PASSA IL TURNO!`)
    }
  }

  const handleNextPhrase = () => {
    setPhraseIdx((prev) => prev + 1)
    setRevealedLetters(new Set())
    clearWheelSector()
    setPhase('SPIN')
    setBannerText(`NUOVO ROUND — TOCCA A ${activePlayer.name.toUpperCase()}`)
  }

  return (
    <div className="wof-overlay">
      {/* BARRA SUPERIORE: Info a sinistra + 3 Giocatori a destra */}
      <div className="wof-topbar">
        <div className="wof-left-controls">
          <div className="wof-badge">
            <span className="wof-title-tag">RUOTA COSMICA 3D</span>
            <span className="wof-webgl-pill">{tableId}</span>
          </div>
          <button type="button" className="wof-leave-btn" onClick={onLeaveTable}>
            ◀ LOBBY
          </button>
        </div>

        <div className="wof-players-hud">
          {players.slice(0, 3).map((p, idx) => {
            const isTurn = idx === activePlayerIndex
            return (
              <div
                key={p.id}
                className={`wof-player-card ${isTurn ? 'is-turn' : ''}`}
                style={{ borderColor: isTurn ? '#ffd166' : 'rgba(199, 125, 255, 0.4)' }}
              >
                <div className="wof-player-name-row">
                  <span className="wof-player-dot" style={{ backgroundColor: p.color }} />
                  <span>{p.name.toUpperCase()}</span>
                </div>
                <div className="wof-player-score">{p.score} €</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* TABELLONE CENTRALE IN ALTO (dietro i 3 pedoni 3D) */}
      <div className="wof-board-wrapper">
        <div className="wof-board-frame">
          <div className="wof-board-grid">
            {/* Riga superiore decorativa */}
            <div className="wof-board-row">
              {Array.from({ length: 14 }).map((_, i) => (
                <div key={`top-${i}`} className="wof-tile empty" />
              ))}
            </div>

            {/* Righe della frase */}
            {currentPhrase.rows.map((rowStr, rIdx) => (
              <div key={rIdx} className="wof-board-row">
                {rowStr.split('').map((char, cIdx) => {
                  const isLetter = /[A-Z]/.test(char)
                  const isShown = isLetter && (revealedLetters.has(char) || isRoundSolved)
                  return (
                    <div
                      key={cIdx}
                      className={`wof-tile ${isLetter ? (isShown ? 'revealed' : 'hidden-letter') : 'empty'}`}
                    >
                      {isShown ? char : ''}
                    </div>
                  )
                })}
              </div>
            ))}

            {/* Riga inferiore decorativa */}
            <div className="wof-board-row">
              {Array.from({ length: 14 }).map((_, i) => (
                <div key={`bot-${i}`} className="wof-tile empty" />
              ))}
            </div>
          </div>

          <div className="wof-category-bar">{currentPhrase.category}</div>
        </div>
      </div>

      {/* CONSOLE INFERIORE: Messaggio round, Pulsante principale, Tastiera */}
      <div className="wof-bottom-console">
        <div className="wof-status-bar">
          <span className="wof-status-text">
            {bannerText || `TOCCA A ${activePlayer.name.toUpperCase()} — GIRA LA RUOTA`}
          </span>
          <span className="wof-category-pill">{currentPhrase.category}</span>
        </div>

        {phase === 'ROUND_WON' ? (
          <button type="button" className="wof-main-action-btn won" onClick={handleNextPhrase}>
            🏆 Prossima Frase
          </button>
        ) : (
          <button
            type="button"
            className="wof-main-action-btn"
            onClick={handleSpinClick}
            disabled={phase === 'SPINNING' || phase === 'GUESS'}
          >
            {phase === 'SPINNING'
              ? '⏳ La ruota gira...'
              : phase === 'GUESS'
              ? `🎯 Scegli una consonante (${lastWheelSector?.label})`
              : '🎡 Gira la Ruota'}
          </button>
        )}

        <div className="wof-keyboard-row">
          <div className="wof-keys-group">
            {CONSONANTS.map((letter) => {
              const used = revealedLetters.has(letter)
              return (
                <button
                  key={letter}
                  type="button"
                  className={`wof-key ${used ? 'used' : ''}`}
                  disabled={used || phase !== 'GUESS'}
                  onClick={() => handleLetterClick(letter)}
                >
                  {letter}
                </button>
              )
            })}
          </div>

          <div className="wof-vowels-group">
            <span className="wof-vowels-label">Vocali ({VOWEL_COST}€):</span>
            {VOWELS.map((letter) => {
              const used = revealedLetters.has(letter)
              const canBuy = !used && activePlayer.score >= VOWEL_COST && phase !== 'SPINNING' && phase !== 'ROUND_WON'
              return (
                <button
                  key={letter}
                  type="button"
                  className={`wof-key vowel ${used ? 'used' : ''}`}
                  disabled={!canBuy}
                  onClick={() => handleLetterClick(letter)}
                >
                  {letter}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}