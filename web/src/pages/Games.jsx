import { useEffect, useState } from 'react'
import Button from '../components/Button.jsx'
import { artHeight, GARDEN_ART } from '../forest/gardenArt.js'
import { GAMES, scoreText } from '../games/gameList.js'
import styles from '../games/Games.module.css'
import wavingSakuroo from '../assets/sakuroo-waving.webp'
import { fetchBestScore } from '../lib/db.js'

const PICTURES = {
  pairs: { src: GARDEN_ART.bunnies, width: 160, height: artHeight(160) },
  says: { src: wavingSakuroo, width: 320, height: 238 },
  numbers: { src: GARDEN_ART.flowerbed, width: 160, height: artHeight(160) },
}

// The games hub: pick a game, see your best score
function Games() {
  const [bests, setBests] = useState({}) // game id → best score (null = not played)

  useEffect(() => {
    let cancelled = false
    Promise.all(GAMES.map((game) => fetchBestScore(game.id, game.lowerIsBetter)))
      .then((scores) => {
        if (cancelled) return
        setBests(Object.fromEntries(GAMES.map((game, index) => [game.id, scores[index]])))
      })
      .catch(() => {
        // Best scores are a nice extra; the games work without them
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <h1>Memory games</h1>
        <p>
          Short games for your breaks. Each one trains a different kind of memory, and every game
          you finish helps your garden grow.
        </p>
      </header>

      <ul className={styles.list}>
        {GAMES.map((game) => {
          const picture = PICTURES[game.id]
          const best = bests[game.id]
          return (
            <li key={game.id}>
              <article className={styles.gameCard}>
                <img src={picture.src} width={picture.width} height={picture.height} alt="" />
                <h2>{game.name}</h2>
                <p>{game.about}</p>
                <p className={styles.best}>
                  {best === undefined ? ' ' : best === null ? 'Not played yet' : `Best: ${scoreText(game, best)}`}
                </p>
                <Button to={game.path}>Play</Button>
              </article>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default Games
