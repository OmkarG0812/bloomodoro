import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import TextArea from '../components/TextArea.jsx'
import { localDateString } from '../lib/dates.js'
import { addCard, deleteCard, deleteDeck, fetchDeck } from '../lib/db.js'
import { dueCards, TOP_BOX } from '../recall/leitner.js'
import { play } from '../sound/sound.js'
import styles from './Recall.module.css'

// One deck: add cards, see them, and start studying the ones that are due
function Deck() {
  const { deckId } = useParams()
  const navigate = useNavigate()
  const [deck, setDeck] = useState(null) // null while loading
  const [notFound, setNotFound] = useState(false)
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [error, setError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const frontRef = useRef(null)
  const today = localDateString()

  useEffect(() => {
    let cancelled = false
    fetchDeck(deckId)
      .then((row) => !cancelled && setDeck(row))
      .catch(() => !cancelled && setNotFound(true))
    return () => {
      cancelled = true
    }
  }, [deckId])

  async function handleAddCard(event) {
    event.preventDefault()
    const question = front.trim()
    const answer = back.trim()
    if (!question || !answer) {
      setError('Write both a question and an answer.')
      return
    }
    setError('')
    try {
      const card = await addCard(deckId, question, answer, today)
      setDeck((current) => ({ ...current, cards: [...current.cards, card] }))
      setFront('')
      setBack('')
      play('pop')
      frontRef.current?.focus() // ready for the next card straight away
    } catch {
      setError("Couldn't add that card. Try again.")
    }
  }

  async function handleDeleteCard(card) {
    setDeck((current) => ({ ...current, cards: current.cards.filter((c) => c.id !== card.id) }))
    try {
      await deleteCard(card.id)
    } catch {
      setDeck((current) => ({ ...current, cards: [...current.cards, card] }))
      setError("Couldn't delete that card. Try again.")
    }
  }

  async function handleDeleteDeck() {
    try {
      await deleteDeck(deckId)
      navigate('/recall', { replace: true })
    } catch {
      setConfirmingDelete(false)
      setError("Couldn't delete this deck. Try again.")
    }
  }

  if (notFound) {
    return (
      <div className={`${styles.page} ${styles.narrow}`}>
        <h1>We couldn't find this deck</h1>
        <p className={styles.muted}>It may have been deleted.</p>
        <Button to="/recall">Back to your decks</Button>
      </div>
    )
  }

  if (!deck) return <p>Opening your deck…</p>

  const due = dueCards(deck.cards, today).length

  return (
    <div className={`${styles.page} ${styles.narrow}`}>
      <Link to="/recall" className={styles.back}>
        <Icon name="arrowLeft" size={20} />
        All decks
      </Link>

      <header className={styles.intro}>
        <h1>{deck.name}</h1>
        <p>
          {deck.cards.length} {deck.cards.length === 1 ? 'card' : 'cards'} ·{' '}
          {due === 0 ? 'nothing due today' : `${due} due today`}
        </p>
      </header>

      {due > 0 && (
        <Button to={`/recall/decks/${deck.id}/study`} style={{ alignSelf: 'flex-start' }}>
          Study {due} {due === 1 ? 'card' : 'cards'}
        </Button>
      )}

      <form className={styles.addCard} onSubmit={handleAddCard}>
        <TextArea
          ref={frontRef}
          label="Question"
          rows={2}
          maxLength={300}
          value={front}
          onChange={(event) => setFront(event.target.value)}
          placeholder="e.g. What is second normal form?"
        />
        <TextArea
          label="Answer"
          rows={3}
          maxLength={600}
          value={back}
          onChange={(event) => setBack(event.target.value)}
          placeholder="e.g. In 1NF, and no column depends on only part of the key"
        />
        <Button type="submit">
          <Icon name="plus" size={18} />
          Add card
        </Button>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </form>

      {deck.cards.length > 0 && (
        <section className={styles.section} aria-labelledby="cards-title">
          <h2 id="cards-title">Cards</h2>
          <ul className={styles.cardList}>
            {deck.cards.map((card) => (
              <li key={card.id} className={styles.cardRow}>
                <div className={styles.cardText}>
                  <p className={styles.cardFront}>{card.front}</p>
                  <p>{card.back}</p>
                  <p className={styles.cardMeta}>
                    <BoxDots box={card.box} />
                    {card.due_date <= today ? 'Due today' : `Next review ${shortDate(card.due_date)}`}
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => handleDeleteCard(card)}
                  aria-label={`Delete the card "${card.front}"`}
                >
                  <Icon name="trash" size={18} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={styles.danger}>
        {confirmingDelete ? (
          <>
            <p>
              Delete "{deck.name}" and its {deck.cards.length}{' '}
              {deck.cards.length === 1 ? 'card' : 'cards'}? This can't be undone.
            </p>
            <div className={styles.buttons}>
              <Button onClick={() => setConfirmingDelete(false)} autoFocus>
                Keep it
              </Button>
              <Button variant="quiet" onClick={handleDeleteDeck}>
                Delete deck
              </Button>
            </div>
          </>
        ) : (
          <Button variant="quiet" onClick={() => setConfirmingDelete(true)}>
            <Icon name="trash" size={18} />
            Delete this deck
          </Button>
        )}
      </div>
    </div>
  )
}

// Five dots: how many boxes this card has climbed
function BoxDots({ box }) {
  return (
    <span className={styles.boxDots} role="img" aria-label={`Box ${box} of ${TOP_BOX}`}>
      {Array.from({ length: TOP_BOX }, (_, index) => (
        <span key={index} className={index < box ? styles.filled : undefined} />
      ))}
    </span>
  )
}

// "2026-12-18" → "18 Dec"
function shortDate(text) {
  const [year, month, day] = text.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

export default Deck
