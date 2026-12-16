import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import TextArea from '../components/TextArea.jsx'
import TextField from '../components/TextField.jsx'
import { checkNewRewards } from '../forest/garden.js'
import { BLURT_WORTH } from '../forest/rewards.js'
import useRewardToast from '../forest/useRewardToast.jsx'
import celebratingSakuroo from '../assets/sakuroo-celebrating.webp'
import { formatClock } from '../lib/dates.js'
import { fetchBlurts, saveBlurt } from '../lib/db.js'
import { play } from '../sound/sound.js'
import styles from './Recall.module.css'

const LENGTHS = [3, 5, 10]

function wordCount(text) {
  return text.trim().split(/\s+/).filter(Boolean).length
}

// Blurting, in four steps:
//   setup   → pick a topic and a length
//   writing → write everything you remember before the timer runs out
//   check   → compare with your notes and write down what you missed
//   saved   → done, with your past blurts underneath
function Blurt() {
  const [step, setStep] = useState('setup')
  const [topic, setTopic] = useState('')
  const [minutes, setMinutes] = useState(5)
  const [endsAt, setEndsAt] = useState(null)
  const [now, setNow] = useState(() => Date.now())
  const [recalled, setRecalled] = useState('')
  const [missed, setMissed] = useState('')
  const [past, setPast] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [rewardToast, showRewards] = useRewardToast()

  useEffect(() => {
    let cancelled = false
    fetchBlurts()
      .then((rows) => !cancelled && setPast(rows))
      .catch(() => !cancelled && setPast([]))
    return () => {
      cancelled = true
    }
  }, [])

  // The countdown while writing. When time is up you move to checking.
  useEffect(() => {
    if (step !== 'writing') return
    const interval = setInterval(() => {
      const time = Date.now()
      if (time >= endsAt) {
        play('finish')
        setStep('check')
      } else {
        setNow(time)
      }
    }, 250)
    return () => clearInterval(interval)
  }, [step, endsAt])

  function start(event) {
    event.preventDefault()
    if (!topic.trim()) {
      setError('Write a topic first, e.g. "Normal forms".')
      return
    }
    setError('')
    setRecalled('')
    setMissed('')
    setEndsAt(Date.now() + minutes * 60_000)
    setNow(Date.now())
    setStep('writing')
    play('start')
  }

  async function save() {
    setSaving(true)
    setError('')
    try {
      const blurt = await saveBlurt({
        topic: topic.trim(),
        recalled: recalled.trim(),
        missed: missed.trim(),
        minutes,
      })
      setPast((current) => [blurt, ...(current ?? [])])
      setStep('saved')
      play('remembered')
      showRewards(await checkNewRewards('recall', BLURT_WORTH))
    } catch {
      setError("Couldn't save your blurt. Check your connection and try again.")
    } finally {
      setSaving(false)
    }
  }

  if (step === 'writing') {
    return (
      <div className={`${styles.page} ${styles.narrow}`}>
        <div className={styles.writingTop}>
          <h1>{topic}</h1>
          <p className={styles.clock} aria-label="Time left">
            {formatClock(Math.max(0, endsAt - now) / 1000)}
          </p>
        </div>
        <div className={styles.bigArea}>
          <TextArea
            label="Everything you remember, in any order. No peeking!"
            value={recalled}
            onChange={(event) => setRecalled(event.target.value)}
            maxLength={5000}
            autoFocus
          />
        </div>
        <Button onClick={() => setStep('check')} style={{ alignSelf: 'flex-start' }}>
          I'm done
        </Button>
      </div>
    )
  }

  if (step === 'check') {
    return (
      <div className={`${styles.page} ${styles.narrow}`}>
        <header className={styles.intro}>
          <h1>Now check your notes</h1>
          <p>
            Open your notes or textbook on {topic} and compare. Write down anything you missed or
            got wrong: that's what to study next.
          </p>
        </header>
        <section className={styles.section} aria-labelledby="recalled-title">
          <h2 id="recalled-title">
            What you remembered ({wordCount(recalled)} {wordCount(recalled) === 1 ? 'word' : 'words'})
          </h2>
          <p className={styles.recalled}>{recalled.trim() || 'Nothing this time, and that’s okay.'}</p>
        </section>
        <TextArea
          label="What did you miss?"
          value={missed}
          onChange={(event) => setMissed(event.target.value)}
          maxLength={2000}
          rows={5}
          placeholder="e.g. Forgot BCNF, mixed up 2NF and 3NF"
        />
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <div className={styles.buttons}>
          <Button onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save blurt'}
          </Button>
          <Button variant="quiet" onClick={() => setStep('setup')}>
            Don't save
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className={`${styles.page} ${styles.narrow}`}>
      <Link to="/recall" className={styles.back}>
        <Icon name="arrowLeft" size={20} />
        Recall
      </Link>

      {step === 'saved' ? (
        <section className={styles.study}>
          <img className={styles.sakuroo} src={celebratingSakuroo} width="360" height="283" alt="" />
          <h1>Blurt saved!</h1>
          <p>
            Study the points you missed, then blurt {topic.trim()} again tomorrow. You'll be
            surprised how much more comes back.
          </p>
          <Button onClick={() => setStep('setup')}>Blurt another topic</Button>
        </section>
      ) : (
        <>
          <header className={styles.intro}>
            <h1>Blurt it out</h1>
            <p>Choose a topic and a time. Then write everything you remember, without looking.</p>
          </header>

          <form className={styles.blurtForm} onSubmit={start}>
            <TextField
              label="Topic"
              name="topic"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="e.g. Normal forms"
              maxLength={80}
            />
            <fieldset className={styles.lengths}>
              <legend>Time</legend>
              {LENGTHS.map((length) => (
                <label
                  key={length}
                  className={
                    length === minutes ? `${styles.length} ${styles.selected}` : styles.length
                  }
                >
                  <input
                    type="radio"
                    name="minutes"
                    value={length}
                    checked={length === minutes}
                    onChange={() => setMinutes(length)}
                  />
                  {length} min
                </label>
              ))}
            </fieldset>
            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
            <Button type="submit">Start blurting</Button>
          </form>
        </>
      )}

      {past?.length > 0 && (
        <section className={styles.section} aria-labelledby="past-title">
          <h2 id="past-title">Your past blurts</h2>
          <ul className={styles.pastList}>
            {past.map((blurt) => (
              <li key={blurt.id}>
                <details className={styles.past}>
                  <summary>
                    {blurt.topic}{' '}
                    <span className={styles.pastMeta}>
                      · {new Date(blurt.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}{' '}
                      · {wordCount(blurt.recalled)} words
                    </span>
                  </summary>
                  <h3>You remembered</h3>
                  <p>{blurt.recalled || '—'}</p>
                  <h3>You missed</h3>
                  <p>{blurt.missed || 'Nothing written'}</p>
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}

      {rewardToast}
    </div>
  )
}

export default Blurt
