import { useState } from 'react'
import { Link } from 'react-router'
import FlowerMark from '../components/FlowerMark.jsx'
import Icon from '../components/Icon.jsx'
import { GARDEN_ART } from '../forest/gardenArt.js'
import { REWARDS } from '../forest/rewards.js'
import { play } from '../sound/sound.js'
import GameResult from './GameResult.jsx'
import { gameById } from './gameList.js'
import { makePairsDeck } from './rules.js'
import styles from './Games.module.css'

const GAME = gameById('pairs')
const PICTURES = ['lantern', 'bench', 'pond', 'bridge', 'torii', 'teahouse', 'pagoda', 'statue']
const NAMES = Object.fromEntries(REWARDS.map((reward) => [reward.id, reward.name]))

// Petal Pairs: a classic matching game with garden pictures.
// Remembering where you saw each picture trains your visual memory.
function PetalPairs() {
  const [round, setRound] = useState(0) // changes to start a fresh game
  return <Board key={round} onPlayAgain={() => setRound((count) => count + 1)} />
}

function Board({ onPlayAgain }) {
  const [deck] = useState(() => makePairsDeck(PICTURES))
  const [open, setOpen] = useState([]) // positions of face-up cards not matched yet (0–2)
  const [found, setFound] = useState(() => new Set()) // picture ids already paired
  const [moves, setMoves] = useState(0)
  const won = found.size === PICTURES.length

  function flip(position) {
    if (open.length === 2 || open.includes(position) || found.has(deck[position].id)) return
    play('flip')
    const nowOpen = [...open, position]
    setOpen(nowOpen)
    if (nowOpen.length < 2) return

    // Two cards up: that's one move. Same picture? They stay. If not,
    // give the student a moment to remember them, then turn them back.
    setMoves((count) => count + 1)
    const [first, second] = nowOpen.map((index) => deck[index])
    if (first.id === second.id) {
      setTimeout(() => {
        play('match')
        setFound((current) => new Set(current).add(first.id))
        setOpen([])
      }, 350)
    } else {
      setTimeout(() => {
        play('miss')
        setOpen([])
      }, 900)
    }
  }

  return (
    <div className={styles.game}>
      <div className={styles.gameTop}>
        <Link to="/games" className={styles.back}>
          <Icon name="arrowLeft" size={20} />
          Games
        </Link>
        <p className={styles.status} aria-live="polite">
          {moves} {moves === 1 ? 'move' : 'moves'} · {found.size}/{PICTURES.length} pairs
        </p>
      </div>

      {won ? (
        <GameResult game={GAME} score={moves} message="All pairs found!" onPlayAgain={onPlayAgain} />
      ) : (
        <>
          <h1 className="visually-hidden">{GAME.name}</h1>
          <div className={styles.pairs}>
            {deck.map((card, position) => {
              const isFound = found.has(card.id)
              const isUp = isFound || open.includes(position)
              return (
                <button
                  key={card.key}
                  type="button"
                  className={[styles.pairCard, isUp && styles.faceUp, isFound && styles.found]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => flip(position)}
                  disabled={isFound}
                  aria-label={isUp ? NAMES[card.id] : `Card ${position + 1}, face down`}
                >
                  <span className={styles.pairInner}>
                    <span className={styles.pairBack}>
                      <FlowerMark size={44} />
                    </span>
                    <span className={styles.pairFace}>
                      <img src={GARDEN_ART[card.id]} alt="" draggable="false" />
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
          <p className={styles.hint}>Turn over two cards. Find all the matching pairs.</p>
        </>
      )}
    </div>
  )
}

export default PetalPairs
