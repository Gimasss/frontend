import { useState, useMemo, useEffect } from 'react'
import './GamePlay.css'


const PHRASES = [
  {
    category: 'FILMS',
    hint: '👻 🐚 — Ghost in the Shell',
    rows: [
      '   GHOST IN   ',
      '   THE SHELL  ',
    ],
  },
  {
    category: 'POP CULTURE',
    hint: '🪙🕹️👾 — What every arcade cabinet asks before starting.',
    rows: [
      ' INSERT COIN  ',
      ' TO CONTINUE  ',
    ],
  },
  {
    category: 'IDIOMS',
    hint: '🦘🌌❓ — Taking a bold risk without knowing the outcome.',
    rows: [
      '  A LEAP IN   ',
      '  THE DARK    ',
    ],
  },
  {
    category: 'MODI DI DIRE',
    hint: '🦘🌌❓ — Taking a bold risk without knowing the outcome.',
    rows: [
      '  A LEAP IN   ',
      '  THE DARK    ',
    ],
  },
]

const CONSONANTS = ['B', 'C', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N', 'P', 'Q', 'R', 'S', 'T', 'V', 'W', 'X', 'Y', 'Z']
const VOWELS = ['A', 'E', 'I', 'O', 'U']
const VOWEL_COST = 15
const HINT_COST = 20
const DECEPTION_COST = 10

const DEFAULT_PLAYERS = [
  { id: 1, name: 'giomastr42', color: '#ff66c4', oxygen: 100, hints: 0, frozen: false, deceptionReady: false, shield: false },
  { id: 2, name: 'marco', color: '#4cc9f0', oxygen: 100, hints: 0, frozen: false, deceptionReady: false, shield: false },
  { id: 3, name: 'sofia', color: '#ffd166', oxygen: 100, hints: 0, frozen: false, deceptionReady: false, shield: false },
]

export default function GamePlay({
  tableId = 'TBL 01', //TODO change to dynamic
  players: externalPlayers,
  setPlayers: setExternalPlayers,
  activePlayerIndex: externalTurn,
  setActivePlayerIndex: setExternalTurn,
  onTriggerSpin = () => {},
  lastWheelSector = null,
  clearWheelSector = () => {},
  onLeaveTable = () => {},
  flyingEvent,
	setFlyingEvent,
}) {
  const [localPlayers, setLocalPlayers] = useState(DEFAULT_PLAYERS)
  const [localTurn, setLocalTurn] = useState(0)

  const players = externalPlayers || localPlayers
  const setPlayers = setExternalPlayers || setLocalPlayers
  const activePlayerIndex = externalTurn ?? localTurn
  const setActivePlayerIndex = setExternalTurn || setLocalTurn

  const [phraseIdx, setPhraseIdx] = useState(0)
  const [revealedLetters, setRevealedLetters] = useState(() => new Set())
  const [phase, setPhase] = useState('SPIN') // 'SPIN' | 'SPINNING' | 'GUESS' | 'ROUND_WON' | 'GAME_OVER'
  const [bannerText, setBannerText] = useState('')
  const [showHintModal, setShowHintModal] = useState(false)
  const [deceptionAlert, setDeceptionAlert] = useState(null) // { sender, decoyLetter }

  const [showSolveModal, setShowSolveModal] = useState(false)
  const [solveInput, setSolveInput] = useState('')

  const currentPhrase = PHRASES[phraseIdx % PHRASES.length]
  const activePlayer = players[activePlayerIndex] || players[0]

  const allTargetLetters = useMemo(() => {
    const set = new Set()
    currentPhrase.rows.forEach((row) => {
      for (const ch of row) {
        if (/[A-Z]/.test(ch)) set.add(ch)
      }
    })
    return set
  }, [currentPhrase])

  const revealedTileCount = useMemo(() => {
    let count = 0
    currentPhrase.rows.forEach((row) => {
      for (const ch of row) {
        if (/[A-Z]/.test(ch) && revealedLetters.has(ch)) count++
      }
    })
    return count
  }, [currentPhrase, revealedLetters])

  const spinOxygenCost = 5 + Math.floor(revealedTileCount * 0.5)

  const advanceToNextAlivePlayer = (updatedList, customMsg) => {
    clearWheelSector()
    setDeceptionAlert(null)

    const aliveCount = updatedList.filter((p) => p.Oxygen > 0).length
    if (aliveCount === 0) {
      setPhase('GAME_OVER')
      setBannerText('ALL PLAYERS SWALLOWED BY THE BLACK HOLE!') //TODO check wtf this is
      return
    }
    if (aliveCount === 1) {
      const survivor = updatedList.find((p) => p.Oxygen > 0)
      setPhase('ROUND_WON')
      setBannerText(`🏆 ${survivor.name.toUpperCase()} IS THE LAST SURVIVOR!`)
      return
    }

    let nextIdx = (activePlayerIndex + 1) % updatedList.length
    for (let i = 0; i < updatedList.length; i++) {
      if (updatedList[nextIdx].Oxygen > 0) break
      nextIdx = (nextIdx + 1) % updatedList.length
    }

    setActivePlayerIndex(nextIdx)
    setPhase('SPIN')
    if (customMsg) setBannerText(customMsg)
  }

  // Risoluzione dei 7 tipi di spicchio della ruota a 24
  useEffect(() => {
    if (phase !== 'SPINNING' || !lastWheelSector) return

    const sector = lastWheelSector
    clearWheelSector()

    if (sector.type === 'FREEZE') {
      if (activePlayer.shield) {
        const updated = players.map((p, idx) =>
          idx === activePlayerIndex ? { ...p, shield: false } : p
        )
        setPlayers(updated)
        setPhase('GUESS')
        setBannerText(`🛡️ JOLLY SHIELD BLOCKED FREEZE! PICK A CONSONANT`)
      } else {
        advanceToNextAlivePlayer(players, `❄️ FREEZE! ${activePlayer.name.toUpperCase()} LOSES TURN!`)
      }
      return
    }

    if (sector.type === 'BLACKHOLE') {
      const updated = players.map((p, idx) =>
        idx === activePlayerIndex ? { ...p, Oxygen: Math.max(0, p.Oxygen - 25) } : p
      )
      setPlayers(updated)
      const isDead = updated[activePlayerIndex].Oxygen <= 0
      advanceToNextAlivePlayer(
        updated,
        isDead
          ? `🕳️ BLACKHOLE! ${activePlayer.name.toUpperCase()} WAS SWALLOWED BY THE BLACKHOLE!`
          : `🕳️ BLACKHOLE!`
      )
      return
    }

    if (sector.type === 'OXYGEN') {
      setPhase('GUESS')
      setBannerText(`✨ OXYGEN SECTOR! PICK A CONSONANT TO GAIN +10 OXYGEN PER MATCH`)
      return
    }

    if (sector.type === 'HINT') {
      const updated = players.map((p, idx) =>
        idx === activePlayerIndex ? { ...p, hints: p.hints + 1 } : p
      )
      setPlayers(updated)
      setShowHintModal(true)
      setPhase('GUESS')
      setBannerText(`🔮 HINT UNLOCKED! CHECK REBUS & PICK A CONSONANT`)
      return
    }

    if (sector.type === 'DECEPTION') {
      const updated = players.map((p, idx) =>
        idx === activePlayerIndex ? { ...p, deceptionReady: true } : p
      )
      setPlayers(updated)
      setPhase('GUESS')
      setBannerText(`😈 DECEPTION CHARGE GAINED! PICK A CONSONANT`)
      return
    }

    if (sector.type === 'FLOATING OBJECT') {
      setBannerText(`☄️ INCOMING SPACE DEBRIS TOWARDS ${activePlayer.name.toUpperCase()}!`)
      setFlyingEvent({ id: Date.now(), targetIdx: activePlayerIndex })
      return
    }

    if (sector.type === 'JOLLY') { //all to fix
      const roll = Math.floor(Math.random() * 4)
      if (roll === 0) {
        const updated = players.map((p, idx) =>
          idx === activePlayerIndex ? { ...p, Oxygen: Math.min(100, p.Oxygen + 20) } : p
        )
        setPlayers(updated)
        setPhase('GUESS')
        setBannerText(`🃏 JOLLY: +20 oxygen! PICK A CONSONANT`)
      } else if (roll === 1) {
        const updated = players.map((p, idx) =>
          idx === activePlayerIndex ? { ...p, hints: p.hints + 1 } : p
        )
        setPlayers(updated)
        setShowHintModal(true)
        setPhase('GUESS')
        setBannerText(`🃏 JOLLY: FREE REBUS HINT! PICK A CONSONANT`)
      } else if (roll === 2) {
        const updated = players.map((p, idx) =>
          idx === activePlayerIndex ? { ...p, shield: true } : p
        )
        setPlayers(updated)
        setPhase('GUESS')
        setBannerText(`🃏 JOLLY: ANTI-FREEZE SHIELD! PICK A CONSONANT`)
      } else {
        const updated = players.map((p, idx) =>
          idx === activePlayerIndex ? { ...p, Oxygen: Math.min(100, p.Oxygen + spinOxygenCost) } : p
        )
        setPlayers(updated)
        setPhase('GUESS')
        setBannerText(`🃏 JOLLY: SPIN COST REFUNDED (+${spinOxygenCost} Oxygen)! PICK A CONSONANT`)
      }
    }
  }, [lastWheelSector, phase])

  const handleSpinClick = () => {
    if (phase !== 'SPIN' || activePlayer.Oxygen <= 0) return

    const updated = players.map((p, idx) =>
      idx === activePlayerIndex ? { ...p, Oxygen: Math.max(0, p.Oxygen - spinOxygenCost) } : p
    )
    setPlayers(updated)

    if (updated[activePlayerIndex].Oxygen <= 0) {
      advanceToNextAlivePlayer(
        updated,
        `🕳️ ${activePlayer.name.toUpperCase()} RAN OUT OF Oxygen TO ESCAPE THE BLACKHOLE!`
      )
      return
    }

    clearWheelSector()
    setPhase('SPINNING')
    setBannerText(`${activePlayer.name.toUpperCase()} SPINS (-${spinOxygenCost} Oxygen GRAVITY COST)...`)
    onTriggerSpin()
  }

  const handleLetterClick = (letter) => {
    if (revealedLetters.has(letter) || phase === 'SPINNING' || phase === 'ROUND_WON' || phase === 'GAME_OVER') return

    const isVowel = VOWELS.includes(letter)

    if (isVowel) {
      if (activePlayer.Oxygen < VOWEL_COST) {
        setBannerText(`NEED AT LEAST ${VOWEL_COST} Oxygen FOR A VOWEL!`)
        return
      }
    } else if (phase !== 'GUESS') {
      setBannerText('SPIN THE WHEEL FIRST TO PICK A CONSONANT!')
      return
    }

    let occurrences = 0
    currentPhrase.rows.forEach((row) => {
      for (const ch of row) {
        if (ch === letter) occurrences++
      }
    })

    const nextRevealed = new Set(revealedLetters)
    nextRevealed.add(letter)
    setRevealedLetters(nextRevealed)

    const fellForDeception = deceptionAlert && deceptionAlert.decoyLetter === letter && occurrences === 0

    if (occurrences > 0) {
      const OxygenDelta = isVowel ? -VOWEL_COST : 10 * occurrences
      const updated = players.map((p, idx) =>
        idx === activePlayerIndex ? { ...p, Oxygen: Math.min(100, Math.max(0, p.Oxygen + OxygenDelta)) } : p
      )
      setPlayers(updated)
      setDeceptionAlert(null)

      const solvedNow = Array.from(allTargetLetters).every((ch) => nextRevealed.has(ch))
      if (solvedNow) {
        setPhase('ROUND_WON')
        setBannerText(`🏆 ${activePlayer.name.toUpperCase()} COMPLETED THE BOARD & SURVIVED!`)
      } else {
        setPhase('SPIN')
        setBannerText(
          isVowel
            ? `FOUND ${occurrences} "${letter}" (-${VOWEL_COST} Oxygen) — TURN CONTINUES!`
            : `FOUND ${occurrences} "${letter}" (+${OxygenDelta} Oxygen) — SPIN OR PICK A VOWEL!`
        )
      }
    } else {
      const extraPenalty = fellForDeception ? 15 : 0
      const baseLoss = isVowel ? VOWEL_COST : 0
      const totalLoss = baseLoss + extraPenalty

      const updated = players.map((p, idx) =>
        idx === activePlayerIndex ? { ...p, Oxygen: Math.max(0, p.Oxygen - totalLoss) } : p
      )
      setPlayers(updated)

      const msg = fellForDeception
        ? `😈 DECEPTION TRIGGERED! NO "${letter}" (-${totalLoss} Oxygen) — TURN PASSES!`
        : `NO "${letter}" ON BOARD${totalLoss > 0 ? ` (-${totalLoss} Oxygen)` : ''} — TURN PASSES!`

      advanceToNextAlivePlayer(updated, msg)
    }
  }

  const handleUseHint = () => {
    if (activePlayer.hints > 0) {
      setShowHintModal(true)
      return
    }
    if (activePlayer.Oxygen <= HINT_COST) {
      setBannerText(`NEED MORE THAN ${HINT_COST} Oxygen TO UNLOCK HINT!`)
      return
    }
    const updated = players.map((p, idx) =>
      idx === activePlayerIndex ? { ...p, Oxygen: p.Oxygen - HINT_COST, hints: p.hints + 1 } : p
    )
    setPlayers(updated)
    setShowHintModal(true)
    setBannerText(`🔮 ${activePlayer.name.toUpperCase()} UNLOCKED REBUS HINT (-${HINT_COST} Oxygen)`)
  }

  const handleTriggerDeception = () => {
    const saboteurIdx = (activePlayerIndex + 1) % players.length
    const saboteur = players[saboteurIdx]
    if (!saboteur || (saboteur.Oxygen <= DECEPTION_COST && !saboteur.deceptionReady)) {
      setBannerText('DECEPTION NOT AVAILABLE!')
      return
    }
    const wrongLetters = CONSONANTS.filter((c) => !allTargetLetters.has(c) && !revealedLetters.has(c))
    const decoy = wrongLetters[Math.floor(Math.random() * wrongLetters.length)] || 'Z'

    setPlayers((prev) =>
      prev.map((p, idx) =>
        idx === saboteurIdx
          ? {
              ...p,
              Oxygen: p.deceptionReady ? p.Oxygen : p.Oxygen - DECEPTION_COST,
              deceptionReady: false,
            }
          : p
      )
    )
    setDeceptionAlert({ sender: saboteur.name, decoyLetter: decoy })
    setBannerText(`💬 ${saboteur.name.toUpperCase()} WHISPERS: "PSST... TRY '${decoy}'!"`)
  }

  const handleNextRound = () => {
    setPhraseIdx((prev) => prev + 1)
    setRevealedLetters(new Set())
    setDeceptionAlert(null)
    setShowHintModal(false)
    clearWheelSector()
    setPlayers((prev) =>
      prev.map((p) => ({ ...p, Oxygen: 100, frozen: false, deceptionReady: false, shield: false }))
    )
    setPhase('SPIN')
    setBannerText(`NEW ROUND — ALL PLAYERS RESTORED TO 100 Oxygen!`)
  }
  const handleSolveSubmit = (e) => {
    e.preventDefault()
    const normalize = (str) =>
      str
        .toUpperCase()
        .replace(/[^A-Z0-9 ]+/g, '')
        .replace(/\s+/g, ' ')
        .trim()

    if (normalize(solveInput) === normalize(puzzlePhrase)) {
      setRevealedLetters(new Set(puzzlePhrase.toUpperCase().replace(/[^A-Z]/g, '').split('')))
      setStatusMessage(`🏆 ${activePlayer.name.toUpperCase()} SOLVED THE PUZZLE!`)
      setShowSolveModal(false)
      setSolveInput('')
    } else {
      setShowSolveModal(false)
      setSolveInput('')
      advanceToNextAlivePlayer(
        players,
        `❌ WRONG SOLUTION BY ${activePlayer.name.toUpperCase()}! TURN PASSED.`
      )
    }
  }

  const onTestFlyingObject = () => {
    if (flyingEvent) return
    setFlyingEvent({
      id: Date.now(),
      targetIdx: activePlayerIndex,
    })
    setBannerText(`☄️ TEST: FLYING OBJECT → ${activePlayer.name.toUpperCase()}`)
  }

  // --- TEST SVILUPPO: BLACKHOLE ---
  const onTestBlackhole = () => {
    setPlayers((prev) =>
      prev.map((p, idx) =>
        idx === activePlayerIndex ? { ...p, Oxygen: 0 } : p
      )
    )
    setBannerText(`🕳️ TEST: ${activePlayer.name.toUpperCase()} SWALLOWED BY BLACKHOLE!`)
    // Se vuoi anche testare il fine partita / turno successivo, scommenta la riga che usi già nel gioco:
    // setPhase('GAME_OVER')
  }

  return (
    <div className="wof-overlay">
      {/* TOPBAR */}
      <div className="wof-topbar">
        <div className="wof-left-controls">
          <div className="wof-badge">
            <span className="wof-title-tag">THE WHEEL</span>
            <span className="wof-webgl-pill">{tableId}</span>
          </div>
          <button type="button" className="wof-leave-btn" onClick={onLeaveTable}>
            ◀ LOBBY
          </button>
        </div>

        {/* 3 GIOCATORI IN ALTO A DESTRA CON BARRA Oxygen */}
        <div className="wof-players-hud">
          {players.slice(0, 3).map((p, idx) => {
            const isTurn = idx === activePlayerIndex
            const isDead = p.Oxygen <= 0
            return (
              <div
                key={p.id}
                className={`wof-player-card ${isTurn ? 'is-turn' : ''} ${isDead ? 'is-dead' : ''}`}
                style={{ borderColor: isTurn ? '#ffd166' : 'rgba(199, 125, 255, 0.4)' }}
              >
                <div className="wof-player-name-row">
                  <span className="wof-player-dot" style={{ backgroundColor: p.color }} />
                  <span>{p.name.toUpperCase()}</span>
                </div>
                <div className="wof-player-score">
                  {isDead ? '⚫ SWALLOWED' : `${p.oxygen} OXYGEN`}
                </div>
                <div className="wof-Oxygen-bar-bg">
                  <div
                    className="wof-Oxygen-bar-fill"
                    style={{ width: `${Math.max(0, Math.min(100, p.Oxygen))}%`, backgroundColor: p.color }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* TABELLONE DELLA FRASE IN ALTO AL CENTRO */}
      <div className="wof-board-wrapper">
        <div className="wof-board-frame">
          <div className="wof-board-grid">
            <div className="wof-board-row">
              {Array.from({ length: 14 }).map((_, i) => (
                <div key={`top-${i}`} className="wof-tile empty" />
              ))}
            </div>

            {currentPhrase.rows.map((rowStr, rIdx) => (
              <div key={rIdx} className="wof-board-row">
                {rowStr.split('').map((char, cIdx) => {
                  const isLetter = /[A-Z]/.test(char)
                  const isShown = isLetter && (revealedLetters.has(char) || phase === 'ROUND_WON')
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

            <div className="wof-board-row">
              {Array.from({ length: 14 }).map((_, i) => (
                <div key={`bot-${i}`} className="wof-tile empty" />
              ))}
            </div>
          </div>

          <div className="wof-category-bar">{currentPhrase.category}</div>
        </div>
      </div>

      {/* --- DOCK INFERIORE UNIFICATO: HINT | CONSOLE | DECEPTION --- */}
      <div className="wof-bottom-dock">
        <aside className="side-hud-box side-hud-box--left">
          <div className="side-hud-box__header">
            <span>HINT</span>
            <span className="side-hud-box__count">{activePlayer.hints ?? 0}</span>
          </div>

          <div className="side-hud-box__content">
            {showHintModal ? (
              <p className="side-hud-box__hint-text">{currentPhrase.hint}</p>
            ) : (
              <p className="side-hud-box__placeholder">No hint revealed yet.</p>
            )}
          </div>

          <button
            type="button"
            className="side-hud-box__btn side-hud-box__btn--hint"
            onClick={handleUseHint}
            disabled={activePlayer.hints <= 0 && activePlayer.Oxygen < HINT_COST}
          >
            {activePlayer.hints > 0 ? 'USE HINT (READY)' : `BUY HINT (-${HINT_COST}M)`}
          </button>
        </aside>

        {/* CONSOLE INFERIORE CENTRALE (resta identica dentro) */}
        <div className="wof-bottom-console">
          {/* ... tutto il contenuto della tua console e tastierino ... */}
        </div>

        <aside className="side-hud-box side-hud-box--right">
          <div className="side-hud-box__header">
            <span>DECEPTION</span>
            <span className="side-hud-box__count">{activePlayer.deceptions ?? 0}</span>
          </div>

          <div className="side-hud-box__content">
            <p className="side-hud-box__placeholder">Opponent bluff (-10 Oxygen)</p>
          </div>

          <button
            type="button"
            className="side-hud-box__btn side-hud-box__btn--deception"
            onClick={handleTriggerDeception}
            disabled={phase !== 'GUESS'}
          >
            😈 BUY DECEPTION (-10 O2)
          </button>
        </aside>
      </div>
      {/* --- INCOLLA QUI I DUE BOX LATERALI --- */}
      {/*<aside className="side-hud-box side-hud-box--left">
        <div className="side-hud-box__header">
          <span>HINT</span>
          <span className="side-hud-box__count">{activePlayer.hints ?? 0}</span>
        </div>

        <div className="side-hud-box__content">
          {showHintModal ? (
            <p className="side-hud-box__hint-text">{currentPhrase.hint}</p>
          ) : (
            <p className="side-hud-box__placeholder">No hint revealed yet.</p>
          )}
        </div>

        <button
          type="button"
          className="side-hud-box__btn side-hud-box__btn--hint"
          onClick={handleUseHint}
          disabled={activePlayer.hints <= 0 && activePlayer.Oxygen < HINT_COST}
        >
          {activePlayer.hints > 0 ? 'USE HINT (READY)' : `BUY HINT (-${HINT_COST}M)`}
        </button>
      </aside>

      <aside className="side-hud-box side-hud-box--right">
        <div className="side-hud-box__header">
          <span>DECEPTION</span>
          <span className="side-hud-box__count">{activePlayer.deceptions ?? 0}</span>
        </div>

        <div className="side-hud-box__content">
          <p className="side-hud-box__placeholder">Opponent bluff (-10 Oxygen)</p>
        </div>

        <button
          type="button"
          className="side-hud-box__btn side-hud-box__btn--deception"
          onClick={handleTriggerDeception}
          disabled={phase !== 'GUESS'}
        >
          😈 BUY DECEPTION (-10 O2)
        </button>
      </aside>*/}

      {/* POPUP REBUS PRIVATO */}
      {showHintModal && (
        <div className="wof-modal-card">
          <div className="wof-modal-header">
            <span>🔮 PRIVATE ORACLE REBUS ({activePlayer.name.toUpperCase()})</span>
            <button type="button" onClick={() => setShowHintModal(false)}>×</button>
          </div>
          <p className="wof-modal-body">{currentPhrase.hint}</p>
        </div>
      )}

      {/*CONSOLE INFERIORE
      <div className="wof-bottom-console">
        <div className="wof-status-bar">
          <span className="wof-status-text">
            {bannerText || `${activePlayer.name.toUpperCase()}'S TURN — SPIN COST: ${spinOxygenCost} Oxygen`}
          </span>
          <div className="wof-quick-powers">
            <button
              type="button"
              className="arcade-btn solve-btn"
              onClick={() => setShowSolveModal(true)}
              disabled={Boolean(flyingEvent)}
            >
              SOLVE
            </button>
            <button
              type="button"
              className="dev-test-btn dev-test-btn--flying"
              onClick={onTestFlyingObject}
            >
              ☄️ FLYING OBJECT
            </button>*/}

            {/*<button
              type="button"
              className="dev-test-btn dev-test-btn--blackhole"
              onClick={onTestBlackhole}
            >
              🕳️ BLACKHOLE
            </button>*/}

            {/*<button type="button" className="wof-power-btn" onClick={handleUseHint}>
              🔮 HINT ({activePlayer.hints > 0 ? 'READY' : `${HINT_COST}M`})
            </button>*/}
            {/*<button
              type="button"
              className="wof-power-btn deception"
              onClick={handleTriggerDeception}
              disabled={phase !== 'GUESS'}
              title="Opponent bluff (-10 Oxygen)"
            >
              😈 DECEPTION
            </button>*/}
            {/*<button
              type="button"
              className="arcade-btn solve-btn"
              onClick={() => setShowSolveModal(true)}
              disabled={Boolean(flyingEvent)}

            >
              SOLVE
            </button>*/}
          </div>
        </div>

        {phase === 'ROUND_WON' || phase === 'GAME_OVER' ? (
          <button type="button" className="wof-main-action-btn won" onClick={handleNextRound}>
            🔄 NEXT ROUND
          </button>
        ) : (
          <button
            type="button"
            className="wof-main-action-btn"
            onClick={handleSpinClick}
            disabled={phase === 'SPINNING' || phase === 'GUESS'}
          >
            {phase === 'SPINNING'
              ? '⏳ WHEEL SPINNING...'
              : phase === 'GUESS'
              ? '🎯 PICK A CONSONANT BELOW'
              : `🎡 SPIN WHEEL (-${spinOxygenCost} Oxygen)`}
          </button>
        )}

        {/* TASTIERA CONSONANTI + VOCALI */}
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
            <span className="wof-vowels-label">VOWELS ({VOWEL_COST}M):</span>
            {VOWELS.map((letter) => {
              const used = revealedLetters.has(letter)
              const canBuy = !used && activePlayer.Oxygen >= VOWEL_COST && phase !== 'SPINNING' && phase !== 'ROUND_WON' && phase !== 'GAME_OVER'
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

      {showSolveModal && (
        <div className="solve-modal-backdrop">
          <form className="solve-modal" onSubmit={handleSolveSubmit}>
            <h3>SOLVE THE PUZZLE</h3>
            <input
              type="text"
              value={solveInput}
              onChange={(e) => setSolveInput(e.target.value)}
              placeholder="Type the full phrase..."
              autoFocus
            />
            <div className="solve-modal-actions">
              <button type="submit" className="arcade-btn solve-confirm-btn">CONFIRM</button>
              <button
                type="button"
                className="arcade-btn solve-cancel-btn"
                onClick={() => {
                  setShowSolveModal(false)
                  setSolveInput('')
                }}
              >
                CANCEL
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}