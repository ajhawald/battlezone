import { useCallback, useEffect, useRef, useState } from 'react'
import { initGame } from './game/scene'
import { getLeaderboard, submitScore, type Player } from './game/api'
import Radar from './Radar'
import './App.css'

function App() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(25)
  const [gameOver, setGameOver] = useState(false)
  const [finalScore, setFinalScore] = useState(0)
  const [playerName, setPlayerName] = useState('')
  const [leaderboard, setLeaderboard] = useState<Player[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [radarEnemies, setRadarEnemies] = useState<{ x: number; z: number }[]>([])
  const [playerRotation, setPlayerRotation] = useState(0)

  const onGameOver = useCallback((s: number) => {
    setFinalScore(s)
    setGameOver(true)
    getLeaderboard().then(setLeaderboard).catch(() => {})
  }, [])

  useEffect(() => {
    if (!containerRef.current) return
    const cleanup = initGame(containerRef.current, {
      onScoreChange: setScore,
      onLivesChange: setLives,
      onGameOver,
      onRadarUpdate: (enemies, rotation) => {
        setRadarEnemies(enemies)
        setPlayerRotation(rotation)
      },
    })
    return cleanup
  }, [onGameOver])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!playerName.trim()) return
    await submitScore(playerName.trim(), finalScore)
    const updated = await getLeaderboard()
    setLeaderboard(updated)
    setSubmitted(true)
  }

  return (
    <>
      <div ref={containerRef} className="game-container" />

      {/* HUD */}
      <div className="hud">
        <div className="hud-score">SCORE: {score}</div>
        <div className="hud-lives">
          LIVES: {'|'.repeat(lives)}
        </div>
      </div>

      {/* Radar */}
      {!gameOver && <Radar enemies={radarEnemies} playerRotation={playerRotation} />}

      {/* Game Over overlay */}
      {gameOver && (
        <div className="overlay">
          <div className="overlay-content">
            <h1>GAME OVER</h1>
            <p>FINAL SCORE: {finalScore}</p>

            {!submitted ? (
              <form onSubmit={handleSubmit} className="name-form">
                <input
                  type="text"
                  placeholder="ENTER YOUR NAME"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={20}
                  autoFocus
                />
                <button type="submit">SUBMIT SCORE</button>
              </form>
            ) : (
              <p className="submitted-msg">SCORE SUBMITTED!</p>
            )}

            <h2>LEADERBOARD</h2>
            <div className="leaderboard">
              {leaderboard.length === 0 && <p>NO SCORES YET</p>}
              {leaderboard.map((p, i) => (
                <div key={p.id} className="leaderboard-row">
                  <span>{i + 1}.</span>
                  <span>{p.name}</span>
                  <span>{p.score}</span>
                </div>
              ))}
            </div>

            <button
              className="play-again"
              onClick={() => window.location.reload()}
            >
              PLAY AGAIN
            </button>
          </div>
        </div>
      )}
    </>
  )
}

export default App
