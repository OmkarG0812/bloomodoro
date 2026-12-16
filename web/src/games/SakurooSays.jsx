import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button.jsx'
import FlowerMark from '../components/FlowerMark.jsx'
import Icon from '../components/Icon.jsx'
import wavingSakuroo from '../assets/sakuroo-waving.webp'
import { BLOSSOM_NOTES, play, playNote } from '../sound/sound.js'
import GameResult from './GameResult.jsx'
import { gameById } from './gameList.js'
import { BLOSSOM_COUNT, checkTaps, extendSequence } from './rules.js'
import styles from './Games.module.css'

const GAME = gameById('says')
const BLOSSOM_NAMES = ['Pink blossom', 'Rose blossom', 'Green blossom', 'Plum blossom']

// Sakuroo Says: a "Simon says" memory game. Remembering a growing order of
// colours and notes trains your working memory.
function SakurooSays() {
  const [round, setRound] = useState(0)
  return <Board key={round} onPlayAgain={() => setRound((count) => count + 1)} />
}

function Board({ onPlayAgain }) {
  // phase: 'ready' → 'showing' (Sakuroo plays) → 'yourTurn' → ... → 'over'
  const [phase, setPhase] = useState('ready')
  const [sequence, setSequence] = useState([])
  const [taps, setTaps] = useState([])
  const [lit, setLit] = useState(null) // which blossom is glowing right now

  // Every pending timer, so they can all be cancelled if the student leaves
  const timersRef = useRef([])
  useEffect(() => () => timersRef.current.forEach(clearTimeout), [])

  function later(ms, action) {
    timersRef.current.push(setTimeout(action, ms))
  }

  // Sakuroo lights up the whole order, a little faster as it gets longer
  function show(order) {
    setPhase('showing')
    setTaps([])
    const gap = Math.max(380, 700 - order.length * 20)
    order.forEach((blossom, index) => {
      later(600 + index * gap, () => {
        setLit(blossom)
        playNote(BLOSSOM_NOTES[blossom])
      })
      later(600 + index * gap + gap * 0.65, () => setLit(null))
    })
    later(600 + order.length * gap, () => setPhase('yourTurn'))
  }

  function start() {
    const first = extendSequence([])
    setSequence(first)
    show(first)
  }

  function tap(blossom) {
    if (phase !== 'yourTurn') return
    playNote(BLOSSOM_NOTES[blossom], 0.3)
    setLit(blossom)
    later(180, () => setLit(null))

    const nowTapped = [...taps, blossom]
    const result = checkTaps(sequence, nowTapped)
    if (result === 'wrong') {
      play('miss')
      setPhase('over')
    } else if (result === 'more') {
      setTaps(nowTapped)
    } else {
      // The whole order was right: one more blossom next round
      setTaps(nowTapped)
      setPhase('showing')
      const longer = extendSequence(sequence)
      later(800, () => {
        setSequence(longer)
        show(longer)
      })
    }
  }

  // Rounds fully repeated: the current order's length, minus the one missed
  const score = Math.max(0, sequence.length - 1)

  const speech = {
    ready: 'Watch me, then copy me!',
    showing: 'Watch carefully…',
    yourTurn: 'Your turn!',
  }[phase]

  return (
    <div className={styles.game}>
      <div className={styles.gameTop}>
        <Link to="/games" className={styles.back}>
          <Icon name="arrowLeft" size={20} />
          Games
        </Link>
        <p className={styles.status} aria-live="polite">
          {phase === 'ready' ? '' : `Round ${sequence.length}`}
        </p>
      </div>

      {phase === 'over' ? (
        <GameResult
          game={GAME}
          score={score}
          message={score === 0 ? 'Good try!' : 'Lovely memory!'}
          onPlayAgain={onPlayAgain}
        />
      ) : (
        <>
          <h1 className="visually-hidden">{GAME.name}</h1>
          <img className={styles.sayer} src={wavingSakuroo} width="320" height="238" alt="" />
          <p className={styles.status} aria-live="polite">
            {speech}
          </p>
          <div className={styles.blossoms}>
            {Array.from({ length: BLOSSOM_COUNT }, (_, blossom) => (
              <button
                key={blossom}
                type="button"
                className={[styles.blossom, styles[`color${blossom}`], lit === blossom && styles.lit]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => tap(blossom)}
                disabled={phase !== 'yourTurn'}
                aria-label={BLOSSOM_NAMES[blossom]}
              >
                <FlowerMark size={64} />
              </button>
            ))}
          </div>
          {phase === 'ready' && <Button onClick={start}>Start</Button>}
        </>
      )}
    </div>
  )
}

export default SakurooSays
