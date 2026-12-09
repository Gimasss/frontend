import { useState } from 'react'
import './Profile.css'

const PAWN_COLORS = ['#59f0b8', '#ff66c4', '#c77dff', '#ffd166', '#4cc9f0']

export default function ProfileCustomize({ username, pawnColor, onSave, onBack }) {
  const [newName, setNewName] = useState(username || 'giomastr42')
  const [selectedColor, setSelectedColor] = useState(pawnColor || '#59f0b8')

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave({
      username: newName.trim() || username,
      pawnColor: selectedColor,
    })
  }

  return (
    <div className="profile-overlay">
      <div className="retro-window profile-window">
        <div className="retro-titlebar">
          <span style={{ marginRight: 'auto', fontSize: '0.8rem', color: '#ffd6f2' }}>
            ACCOUNT_CONFIG.EXE
          </span>
          <button type="button" className="win-btn close" onClick={onBack} title="Torna alla Lobby">
            ×
          </button>
        </div>

        <form className="retro-body" onSubmit={handleSubmit}>
          <div className="retro-header">CUSTOMIZE PROFILE</div>

          <div className="input-group">
            <label className="label-id">DISPLAY NAME:</label>
            <input
              type="text"
              className="retro-input id-field"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              maxLength={18}
              required
            />
          </div>

          <div className="input-group">
            <label className="label-pass">PAWN COLOR:</label>
            <div className="color-picker-row">
              {PAWN_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`color-swatch ${selectedColor === c ? 'selected' : ''}`}
                  style={{ backgroundColor: c, boxShadow: `0 0 10px ${c}` }}
                  onClick={() => setSelectedColor(c)}
                />
              ))}
            </div>
          </div>

          <div className="profile-actions">
            <button type="button" className="win-btn back-btn" onClick={onBack}>
              CANCEL
            </button>
            <button type="submit" className="enter-btn" style={{ margin: 0, padding: '8px 24px' }}>
              SAVE
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}