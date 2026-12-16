import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button.jsx'
import FlowerMark from '../components/FlowerMark.jsx'
import Icon from '../components/Icon.jsx'
import TextField from '../components/TextField.jsx'
import { play } from '../sound/sound.js'
import GameResult from './GameResult.jsx'
import { gameById } from './gameList.js'
import { LIVES, makeNumber, sameNumber, showTimeMs, START_DIGITS } from './rules.js'
import styles from './Games.module.css'

const GAME = gameById('numbers')

// Number Bloom: a "digit span" test. Holding a number in your head for a
// few seconds trains the same short-term memory you use to follow a lesson.
function NumberBloom() {
  const [round, setRound] = useState(0)
  return <Board key={round} onPlayAgain={() => setRound((count) => count + 1)} />
}

function Board({ onPlayAgain }) {
  // phase: 'ready' → 'showing' → 'answering' → 'feedback' → 'showing' ... → 'over'
  const [phase, setPhase] = useState('ready')
  const [length, setLength] = useState(START_DIGITS)
  const [number, setNumber] = useState('')
  const [answer, setAnswer] = useState('')
  const [lives, setLives] = useState(LIVES)
  const [best, setBest] = useState(0) // longest number remembered
  const [wasRight, setWasRight] = useState(false)

  const timerRef = useRef(null)
  useEffect(() => () => clearTimeout(timerRef.current), [])

  function showNumber(digits) {
    const next = makeNumber(digits)
    setNumber(next)
    setAnswer('')
    setPhase('showing')
    play('flip')
    timerRef.current = setTimeout(() => setPhase('answering'), showTimeMs(digits))
  }

  function check(event) {
    event.preventDefault()
    if (!answer.trim()) return
    const right = sameNumber(answer, number)
    setWasRight(right)
    if (right) {
      play('match')
      setBest(Math.max(best, length))
      setLength(length + 1)
    } else {
      play('miss')
      setLives(lives - 1)
    }
    setPhase('feedback')
  }

  function next() {
    if (lives === 0) setPhase('over')
    else showNumber(length)
  }

  return (
    <div className={styles.game}>
      <div className={styles.gameTop}>
        <Link to="/games" className={styles.back}>
          <Icon name="arrowLeft" size={20} />
          Games
        </Link>
        <p className={styles.lives} aria-label={`${lives} of ${LIVES} lives left`}>
          {Array.from({ length: LIVES }, (_, index) => (
            <span
              key={index}
              className={index < lives ? styles.heart : `${styles.heart} ${styles.heartLost}`}
            >
              <FlowerMark size={24} />
            </span>
          ))}
        </p>
      </div>

      <h1 className="visually-hidden">{GAME.name}</h1>

      {phase === 'ready' && (
        <>
          <p className={styles.hint}>
            A number will appear for a few seconds. Remember it, then type it back. It starts with{' '}
            {START_DIGITS} digits and grows by one every time you're right.
          </p>
          <Button onClick={() => showNumber(length)}>Start</Button>
        </>
      )}

      {phase === 'showing' && (
        <>
          <p className={styles.status}>Remember this number</p>
          <p className={styles.number} aria-live="assertive">
            {number}
          </p>
        </>
      )}

      {phase === 'answering' && (
        <form className={styles.answerForm} onSubmit={check}>
          <TextField
            label={`What was the ${length}-digit number?`}
            name="answer"
            inputMode="numeric"
            autoComplete="off"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            maxLength={30}
            autoFocus
          />
          <Button type="submit">Check</Button>
        </form>
      )}

      {phase === 'feedback' && (
        <section className={styles.result} aria-live="polite">
          <h2>{wasRight ? 'Right!' : 'Not quite'}</h2>
          {!wasRight && (
            <p>
              It was <strong className={styles.number}>{number}</strong>
            </p>
          )}
          <p>
            {wasRight
              ? `Next one has ${length} digits.`
              : lives > 0
                ? `One more try at ${length} digits.`
                : 'That was your last life.'}
          </p>
          <Button onClick={next} autoFocus>
            {lives === 0 ? 'See my score' : 'Next number'}
          </Button>
        </section>
      )}

      {phase === 'over' && (
        <GameResult
          game={GAME}
          score={best}
          message={best >= 7 ? 'Super memory!' : 'Nice work!'}
          onPlayAgain={onPlayAgain}
        />
      )}
    </div>
  )
}

export default NumberBloom
