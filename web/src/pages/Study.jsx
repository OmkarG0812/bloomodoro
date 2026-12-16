import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import { checkNewRewards } from '../forest/garden.js'
import useRewardToast from '../forest/useRewardToast.jsx'
import celebratingSakuroo from '../assets/sakuroo-celebrating.webp'
import { fetchDeck, saveReview } from '../lib/db.js'
import { dueCards, nextSchedule, studyOrder } from '../recall/leitner.js'
import { play } from '../sound/sound.js'
import styles from './Recall.module.css'

// Studying the due cards of one deck, one card at a time:
// read the question, answer it in your head, flip, and be honest.
function Study() {
  const { deckId } = useParams()
  const [deckName, setDeckName] = useState('')
  const [queue, setQueue] = useState(null) // cards left this session, next one first
  const [showAnswer, setShowAnswer] = useState(false)
  const [tally, setTally] = useState({ remembered: 0, notYet: 0 })
  const [finished, setFinished] = useState(false)
  const [error, setError] = useState('')
  const [rewardToast, showRewards] = useRewardToast()

  // Answers are saved in the background while you carry on. These are the
  // saves still in progress, so the end screen can wait for all of them.
  const savingRef = useRef([])

  useEffect(() => {
    let cancelled = false
    fetchDeck(deckId)
      .then((deck) => {
        if (cancelled) return
        setDeckName(deck.name)
        setQueue(studyOrder(dueCards(deck.cards)))
      })
      .catch(() => !cancelled && setError("Couldn't open this deck."))
    return () => {
      cancelled = true
    }
  }, [deckId])

  function reveal() {
    play('flip')
    setShowAnswer(true)
  }

  function answer(remembered) {
    const card = queue[0]
    const schedule = nextSchedule(card.box, remembered)
    play(remembered ? 'remembered' : 'notYet')
    setTally((current) => ({
      remembered: current.remembered + (remembered ? 1 : 0),
      notYet: current.notYet + (remembered ? 0 : 1),
    }))
    setShowAnswer(false)

    // Remembered cards are done for today. "Not yet" cards go to the back
    // of the line, so you meet them again before the session ends.
    const rest = queue.slice(1)
    const next = remembered
      ? rest
      : [...rest, { ...card, box: schedule.box, due_date: schedule.dueDate }]
    setQueue(next)

    const saving = saveReview(card, remembered, schedule).catch(() => {
      setError("Some answers didn't save. Check your internet connection.")
    })
    savingRef.current.push(saving)

    if (next.length === 0) finish()
  }

  async function finish() {
    setFinished(true)
    play('win')
    await Promise.allSettled(savingRef.current)
    const answered = savingRef.current.length
    if (answered > 0) showRewards(await checkNewRewards('recall', answered))
  }

  if (error && queue === null) {
    return (
      <div className={styles.study}>
        <p className={styles.error} role="alert">
          {error}
        </p>
        <Button to="/recall">Back to your decks</Button>
      </div>
    )
  }

  if (queue === null) return <p>Shuffling your cards…</p>

  const answered = tally.remembered + tally.notYet

  if (finished || queue.length === 0) {
    return (
      <div className={styles.study}>
        <img className={styles.sakuroo} src={celebratingSakuroo} width="360" height="283" alt="" />
        <h1>{answered === 0 ? 'Nothing to study right now' : 'Session done!'}</h1>
        <p>
          {answered === 0
            ? 'Every card in this deck is waiting for a later day. Come back tomorrow.'
            : `You answered ${answered} ${answered === 1 ? 'card' : 'cards'} and remembered ${tally.remembered}. Cards you found hard will come back sooner.`}
        </p>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <div className={styles.answerButtons}>
          <Button to={`/recall/decks/${deckId}`}>Back to {deckName}</Button>
          <Button variant="quiet" to="/recall">
            All decks
          </Button>
        </div>
        {rewardToast}
      </div>
    )
  }

  const card = queue[0]

  return (
    <div className={styles.study}>
      <div className={styles.studyTop}>
        <Link to={`/recall/decks/${deckId}`} className={styles.back}>
          <Icon name="arrowLeft" size={20} />
          {deckName}
        </Link>
        <p aria-live="polite">{queue.length} left</p>
      </div>

      <div className={styles.flip}>
        <div className={`${styles.flipInner} ${showAnswer ? styles.flipped : ''}`}>
          <div className={styles.face} aria-hidden={showAnswer}>
            <p className={styles.faceLabel}>Question</p>
            <p className={styles.faceText}>{card.front}</p>
          </div>
          <div className={`${styles.face} ${styles.faceBack}`} aria-hidden={!showAnswer}>
            <p className={styles.faceLabel}>Answer</p>
            <p className={styles.faceText}>{card.back}</p>
          </div>
        </div>
      </div>

      {showAnswer ? (
        <div className={styles.answerButtons}>
          <Button variant="quiet" onClick={() => answer(false)}>
            Not yet
          </Button>
          <Button onClick={() => answer(true)} autoFocus>
            <Icon name="check" size={18} />
            Got it
          </Button>
        </div>
      ) : (
        <>
          <p className={styles.muted}>Say or write your answer first, then check it.</p>
          <Button onClick={reveal} autoFocus>
            Show answer
          </Button>
        </>
      )}

      {answered > 0 && (
        <Button variant="quiet" onClick={finish}>
          Finish for now
        </Button>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default Study
