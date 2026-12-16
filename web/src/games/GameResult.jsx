import { useEffect, useRef, useState } from 'react'
import Button from '../components/Button.jsx'
import { checkNewRewards } from '../forest/garden.js'
import useRewardToast from '../forest/useRewardToast.jsx'
import celebratingSakuroo from '../assets/sakuroo-celebrating.webp'
import { fetchBestScore, saveGameScore } from '../lib/db.js'
import { play } from '../sound/sound.js'
import { isBetter, scoreText } from './gameList.js'
import styles from './Games.module.css'

// The end of any game: saves the score, compares it with your best,
// checks for garden rewards and offers another go.
function GameResult({ game, score, message, onPlayAgain }) {
  const [best, setBest] = useState(null)
  const [isNewBest, setIsNewBest] = useState(false)
  const [error, setError] = useState('')
  const [rewardToast, showRewards] = useRewardToast()

  // Save exactly once (React's development mode runs effects twice)
  const savedRef = useRef(false)

  useEffect(() => {
    if (savedRef.current) return
    savedRef.current = true
    play('win')

    async function record() {
      try {
        const previous = await fetchBestScore(game.id, game.lowerIsBetter)
        await saveGameScore(game.id, score)
        const improved = previous === null || isBetter(game, score, previous)
        // No "best" line after your very first game: there's nothing to compare yet
        setIsNewBest(previous !== null && improved)
        setBest(previous === null ? null : improved ? score : previous)
        showRewards(await checkNewRewards('games', 1))
      } catch {
        setError("Couldn't save your score. Check your internet connection.")
      }
    }
    record()
  }, [game, score, showRewards])

  return (
    <section className={styles.result} aria-live="polite">
      <img className={styles.resultSakuroo} src={celebratingSakuroo} width="360" height="283" alt="" />
      <h2>{isNewBest ? 'New best!' : message}</h2>
      <p className={styles.bigScore}>{scoreText(game, score)}</p>
      {best !== null && !isNewBest && <p>Your best: {scoreText(game, best)}</p>}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.buttons}>
        <Button onClick={onPlayAgain} autoFocus>
          Play again
        </Button>
        <Button variant="quiet" to="/games">
          All games
        </Button>
      </div>
      {rewardToast}
    </section>
  )
}

export default GameResult
