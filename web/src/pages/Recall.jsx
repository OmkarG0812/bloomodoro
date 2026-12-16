import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import Button from '../components/Button.jsx'
import TextField from '../components/TextField.jsx'
import { artHeight, GARDEN_ART } from '../forest/gardenArt.js'
import { localDateString } from '../lib/dates.js'
import { addDeck, fetchDecks } from '../lib/db.js'
import { dueCards } from '../recall/leitner.js'
import { play } from '../sound/sound.js'
import styles from './Recall.module.css'

// The Recall hub: your flashcard decks, and the blurt tool
function Recall() {
  const navigate = useNavigate()
  const [decks, setDecks] = useState(null) // null while loading
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const today = localDateString()

  useEffect(() => {
    let cancelled = false
    fetchDecks()
      .then((rows) => !cancelled && setDecks(rows))
      .catch(() => !cancelled && setError("Couldn't load your decks. Check your connection."))
    return () => {
      cancelled = true
    }
  }, [])

  async function handleAddDeck(event) {
    event.preventDefault()
    const clean = name.trim()
    if (!clean) return
    setError('')
    try {
      const deck = await addDeck(clean)
      play('pop')
      navigate(`/recall/decks/${deck.id}`) // straight in, to add the first cards
    } catch {
      setError("Couldn't make that deck. Try again.")
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <h1>Active recall</h1>
        <p>
          Reading your notes again feels like learning, but pulling an answer out of your own
          memory is what makes it stick. Test yourself with flashcards, or blurt out everything
          you know about a topic.
        </p>
      </header>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <section className={styles.section} aria-labelledby="decks-title">
        <h2 id="decks-title">Flashcards</h2>

        {decks === null && !error && <p className={styles.muted}>Loading your decks…</p>}

        {decks?.length === 0 && (
          <p className={styles.muted}>
            No decks yet. Make one for a subject you're studying, like "DBMS" or "Java".
          </p>
        )}

        {decks?.length > 0 && (
          <ul className={styles.decks}>
            {decks.map((deck) => {
              const due = dueCards(deck.cards, today).length
              return (
                <li key={deck.id}>
                  <article className={styles.deck}>
                    <h3>{deck.name}</h3>
                    <p>
                      {deck.cards.length} {deck.cards.length === 1 ? 'card' : 'cards'} ·{' '}
                      {due === 0 ? 'nothing due today' : `${due} due today`}
                    </p>
                    <div className={styles.deckActions}>
                      {due > 0 && (
                        <Button to={`/recall/decks/${deck.id}/study`}>Study {due}</Button>
                      )}
                      <Button variant="quiet" to={`/recall/decks/${deck.id}`}>
                        {deck.cards.length === 0 ? 'Add cards' : 'Edit cards'}
                      </Button>
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>
        )}

        <form className={styles.inlineForm} onSubmit={handleAddDeck}>
          <TextField
            label="New deck"
            name="deck"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. DBMS"
            maxLength={60}
          />
          <Button type="submit">Create deck</Button>
        </form>
      </section>

      <section className={styles.feature} aria-labelledby="blurt-title">
        <img src={GARDEN_ART.owl} width="160" height={artHeight(160)} alt="" />
        <div>
          <h2 id="blurt-title">Blurt it out</h2>
          <p>
            Pick a topic, set a short timer and write down everything you remember, without
            looking. Then check your notes to find what you missed. Those gaps are exactly what to
            study next.
          </p>
          <Button to="/recall/blurt">Start a blurt</Button>
        </div>
      </section>
    </div>
  )
}

export default Recall
