import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import useAuth from '../auth/useAuth.js'
import Blossom from '../components/Blossom.jsx'
import Button from '../components/Button.jsx'
import FallingPetals from '../components/FallingPetals.jsx'
import Icon from '../components/Icon.jsx'
import SoundToggle from '../components/SoundToggle.jsx'
import TextField from '../components/TextField.jsx'
import GrowingTree from '../focus/GrowingTree.jsx'
import {
  createTimer,
  elapsedMs,
  isFinished,
  pause,
  progress,
  remainingMs,
  resume,
} from '../focus/timerMath.js'
import { clearTimer, loadTimer, saveTimer } from '../focus/timerStorage.js'
import { tipOfTheDay } from '../focus/tips.js'
import { loadGarden } from '../forest/garden.js'
import NewRewards from '../forest/NewRewards.jsx'
import { rewardsUnlockedBy } from '../forest/rewards.js'
import Tree from '../forest/Tree.jsx'
import sleepingSakuroo from '../assets/sakuroo-sleeping.webp'
import { formatClock } from '../lib/dates.js'
import { saveSession, setPlanted } from '../lib/db.js'
import { play } from '../sound/sound.js'
import styles from './Focus.module.css'

const LENGTHS = [15, 25, 50]
const BREAK_MINUTES = 5

// The full-screen focus timer.
//
// What's on screen depends on two pieces of state:
//   timer   - a session or break that is running (or paused) right now
//   outcome - what just happened: a finished session, a stopped one, or the end of a break
// With neither, the student is choosing what to start.
function Focus() {
  const { user } = useAuth()
  const [timer, setTimer] = useState(() => loadTimer(user.id))
  const [now, setNow] = useState(() => Date.now())
  const [outcome, setOutcome] = useState(null)
  const [confirmingStop, setConfirmingStop] = useState(false)
  const [minutes, setMinutes] = useState(25)
  // Coming from the Tasks page with ?subject=... fills in what you're studying
  const [searchParams] = useSearchParams()
  const [subject, setSubject] = useState(() => (searchParams.get('subject') ?? '').slice(0, 40))

  // Remembers which session has already been handled, so it's saved exactly once
  // (React's development mode runs effects twice on purpose to catch bugs like this)
  const handledRef = useRef(null)

  const isRunning = Boolean(timer && !timer.pausedAt)

  // Tick four times a second while running, so the clock and the petals move.
  // Each tick also checks whether time is up, including a session that
  // finished while the page was closed (it's noticed on the first tick).
  useEffect(() => {
    if (!isRunning) return
    const interval = setInterval(() => {
      const tickTime = Date.now()
      if (isFinished(timer, tickTime)) finish(timer, tickTime)
      else setNow(tickTime)
    }, 250)
    return () => clearInterval(interval)
  }, [isRunning, timer])

  // Browsers slow down repeating timers in background tabs (sometimes to
  // once a minute), so the ticks above could notice the end late. One
  // timeout set for the exact end time is kept on time, so the chime rings
  // when the session really ends, even while you're in another tab.
  useEffect(() => {
    if (!isRunning) return
    const timeout = setTimeout(() => {
      const endTime = Date.now()
      if (isFinished(timer, endTime)) finish(timer, endTime)
    }, remainingMs(timer, Date.now()) + 50)
    return () => clearTimeout(timeout)
  }, [isRunning, timer])

  // Show the time left in the browser tab, so it's visible from other tabs
  useEffect(() => {
    if (!timer) return
    const label = timer.kind === 'break' ? 'Break' : 'Focus'
    document.title = `${formatClock(remainingMs(timer, now) / 1000)} · ${label} · Bloomodoro`
    return () => {
      document.title = 'Bloomodoro'
    }
  }, [timer, now])

  function finish(finished, finishedAt) {
    if (handledRef.current === finished.startedAt) return
    handledRef.current = finished.startedAt

    clearTimer()
    setTimer(null)
    setConfirmingStop(false)

    if (finished.kind === 'break') {
      play('breakOver')
      setOutcome({ type: 'breakOver' })
      return
    }

    play('finish')

    const session = {
      startedAt: finished.startedAt,
      endedAt: finishedAt,
      plannedMinutes: finished.plannedMinutes,
      focusedSeconds: finished.durationMs / 1000,
      subject: finished.subject,
      completed: true,
    }
    setOutcome({ type: 'completed', session, status: 'saving' })
    storeSession(session)
  }

  async function storeSession(session) {
    try {
      const saved = await saveSession(session)
      setOutcome({
        type: 'completed',
        session,
        status: 'saved',
        sessionId: saved.id,
        treeSeed: saved.tree_seed,
        planted: null, // not decided yet
      })
    } catch {
      setOutcome({ type: 'completed', session, status: 'error' })
    }
  }

  async function choosePlant(planted) {
    const { sessionId } = outcome
    setOutcome((current) => ({ ...current, planted, status: planted ? 'planting' : 'saved' }))
    if (planted) {
      try {
        await setPlanted(sessionId, true)
        play('plant')
        setOutcome((current) => ({ ...current, status: 'saved' }))
      } catch {
        setOutcome((current) => ({ ...current, planted: null, status: 'plantError' }))
        return
      }
    }
    showNewRewards(sessionId)
  }

  // Did this session earn a garden reward? Even an unplanted session can,
  // because focus hours and study streaks count too.
  async function showNewRewards(sessionId) {
    try {
      const { sessions, counts } = await loadGarden()
      const unlocked = rewardsUnlockedBy(sessionId, sessions, counts)
      if (unlocked.length > 0) {
        play('reward')
        setOutcome((current) => ({ ...current, unlocked }))
      }
    } catch {
      // Not important enough to bother the student: the Forest page shows it too
    }
  }

  function start(kind, length) {
    const next = { ...createTimer(kind, length, kind === 'focus' ? subject : ''), userId: user.id }
    saveTimer(next)
    setTimer(next)
    setNow(Date.now())
    setOutcome(null)
    play('start')
  }

  function togglePause() {
    play(timer.pausedAt ? 'resume' : 'pause')
    const next = timer.pausedAt ? resume(timer) : pause(timer)
    saveTimer(next)
    setTimer(next)
    setNow(Date.now())
  }

  function stopEarly() {
    const stopped = timer
    const focusedMs = elapsedMs(stopped)
    clearTimer()
    setTimer(null)
    setConfirmingStop(false)

    if (stopped.kind === 'break') {
      setOutcome(null)
      return
    }

    // Minutes still count towards today's total, but no tree is planted
    if (focusedMs >= 60_000) {
      saveSession({
        startedAt: stopped.startedAt,
        endedAt: Date.now(),
        plannedMinutes: stopped.plannedMinutes,
        focusedSeconds: focusedMs / 1000,
        subject: stopped.subject,
        completed: false,
      }).catch(() => {
        // Not worth interrupting the student for: it was a partial session
      })
    }
    setOutcome({ type: 'stopped', minutes: Math.floor(focusedMs / 60_000) })
  }

  return (
    <div className={styles.page}>
      <FallingPetals count={8} />

      <header className={styles.top}>
        <Link to="/dashboard" className={styles.back}>
          <Icon name="arrowLeft" size={20} />
          Home
        </Link>
        <SoundToggle className={styles.sound} showLabel={false} />
      </header>

      <main className={styles.stage}>
        {timer ? (
          <RunningTimer
            timer={timer}
            now={now}
            onTogglePause={togglePause}
            onStop={() => setConfirmingStop(true)}
            confirmingStop={confirmingStop}
            onKeepGoing={() => setConfirmingStop(false)}
            onStopAnyway={stopEarly}
          />
        ) : outcome ? (
          <Outcome
            outcome={outcome}
            onPlant={choosePlant}
            onRetrySave={() => storeSession(outcome.session)}
            onBreak={() => start('break', BREAK_MINUTES)}
            onStartAgain={() => start('focus', minutes)}
            onDone={() => setOutcome(null)}
          />
        ) : (
          <Setup
            minutes={minutes}
            onMinutesChange={setMinutes}
            subject={subject}
            onSubjectChange={setSubject}
            onStart={() => start('focus', minutes)}
          />
        )}
      </main>
    </div>
  )
}

// ---------- Choosing a session ----------

function Setup({ minutes, onMinutesChange, subject, onSubjectChange, onStart }) {
  return (
    <section className={styles.panel} aria-labelledby="setup-title">
      <Blossom progress={0} size={170} />
      <h1 id="setup-title" className={styles.title}>
        Ready to focus?
      </h1>

      <fieldset className={styles.lengths}>
        <legend className="visually-hidden">Session length</legend>
        {LENGTHS.map((length) => (
          <label
            key={length}
            className={length === minutes ? `${styles.length} ${styles.selected}` : styles.length}
          >
            <input
              type="radio"
              name="length"
              value={length}
              checked={length === minutes}
              onChange={() => onMinutesChange(length)}
            />
            {length} min
          </label>
        ))}
      </fieldset>

      <div className={styles.subject}>
        <TextField
          label="What are you studying? (optional)"
          name="subject"
          maxLength={40}
          value={subject}
          onChange={(event) => onSubjectChange(event.target.value)}
          placeholder="e.g. Physics"
        />
      </div>

      <Button onClick={onStart}>
        <Icon name="play" size={18} />
        Start focusing
      </Button>

      <p className={styles.tip}>
        <strong>Study tip:</strong> {tipOfTheDay()}
      </p>
    </section>
  )
}

// ---------- A session or break in progress ----------

function RunningTimer({
  timer,
  now,
  onTogglePause,
  onStop,
  confirmingStop,
  onKeepGoing,
  onStopAnyway,
}) {
  const isBreak = timer.kind === 'break'
  const isPaused = Boolean(timer.pausedAt)
  const done = progress(timer, now)

  return (
    <section className={styles.panel} aria-label={isBreak ? 'Break timer' : 'Focus timer'}>
      {isBreak ? (
        <>
          <img
            className={styles.sleeping}
            src={sleepingSakuroo}
            width="320"
            height="268"
            alt=""
          />
          <h1 className={styles.title}>Break time</h1>
          <p>Stretch, drink some water, look out of a window.</p>
          <p className={styles.note}>
            Or warm up your memory: <Link to="/games">play a quick game</Link>. Your break keeps
            counting.
          </p>
        </>
      ) : (
        <div className={isPaused ? styles.paused : undefined}>
          <Blossom
            progress={done}
            size={240}
            label={`${Math.floor(done * 100)}% of this session done`}
          />
        </div>
      )}

      <p className={styles.clock}>{formatClock(remainingMs(timer, now) / 1000)}</p>
      {isPaused && <p className={styles.pausedLabel}>Paused</p>}

      {!isBreak && (
        <>
          {timer.subject && <p className={styles.chip}>{timer.subject}</p>}
          <GrowingTree progress={done} size={170} />
        </>
      )}

      <div className={styles.controls}>
        {isBreak ? (
          <Button variant="quiet" onClick={onStopAnyway}>
            Skip break
          </Button>
        ) : (
          <>
            <button
              type="button"
              className={`${styles.round} ${styles.primaryRound}`}
              onClick={onTogglePause}
              aria-label={isPaused ? 'Resume' : 'Pause'}
            >
              <Icon name={isPaused ? 'play' : 'pause'} size={26} />
            </button>
            <button
              type="button"
              className={styles.round}
              onClick={onStop}
              aria-label="Stop session"
              aria-expanded={confirmingStop}
            >
              <Icon name="stop" size={24} />
            </button>
          </>
        )}

        {confirmingStop && (
          <div
            className={styles.confirm}
            role="alertdialog"
            aria-labelledby="stop-title"
            aria-describedby="stop-text"
            onKeyDown={(event) => event.key === 'Escape' && onKeepGoing()}
          >
            <p id="stop-title" className={styles.confirmTitle}>
              Stop early?
            </p>
            <p id="stop-text">This tree won't be planted.</p>
            <div className={styles.confirmButtons}>
              {/* The safe choice is the big plum button, and it gets focus first */}
              <Button onClick={onKeepGoing} autoFocus>
                Keep going
              </Button>
              <Button variant="quiet" onClick={onStopAnyway}>
                Stop anyway
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

// ---------- After a session or break ----------

function Outcome({ outcome, onPlant, onRetrySave, onBreak, onStartAgain, onDone }) {
  if (outcome.type === 'breakOver') {
    return (
      <section className={styles.panel}>
        <Blossom progress={0} size={150} />
        <h1 className={styles.title}>Break's over</h1>
        <p>Ready for another blossom?</p>
        <div className={styles.actions}>
          <Button onClick={onStartAgain}>Start focusing</Button>
          <Button variant="quiet" to="/dashboard">
            Back to home
          </Button>
        </div>
      </section>
    )
  }

  if (outcome.type === 'stopped') {
    return (
      <section className={styles.panel}>
        <Blossom progress={0} size={150} />
        <h1 className={styles.title}>Session stopped</h1>
        <p>
          {outcome.minutes >= 1
            ? `You still focused for ${outcome.minutes} ${outcome.minutes === 1 ? 'minute' : 'minutes'}. That counts.`
            : 'No worries. Start again whenever you’re ready.'}
        </p>
        <Button onClick={onDone}>Start again</Button>
      </section>
    )
  }

  // A completed session
  const { session, status, planted, treeSeed } = outcome
  const minutes = session.plannedMinutes

  return (
    <section className={styles.panel} aria-live="polite">
      {treeSeed ? (
        <Tree seed={treeSeed} minutes={minutes} size={240} />
      ) : (
        <Blossom progress={1} size={170} />
      )}

      <h1 className={styles.title}>
        {planted === true ? 'Planted!' : planted === false ? 'Well done' : 'Full bloom!'}
      </h1>
      <p>
        You focused for {minutes} minutes{session.subject ? ` on ${session.subject}` : ''}.
        {planted === true && ' Your tree is growing in your forest.'}
      </p>

      {status === 'saving' && <p className={styles.note}>Saving your session…</p>}

      {status === 'error' && (
        <div className={styles.actions}>
          <p className={styles.note} role="alert">
            We couldn't save this session. Check your internet connection.
          </p>
          <Button onClick={onRetrySave}>Try again</Button>
        </div>
      )}

      {status === 'plantError' && (
        <p className={styles.note} role="alert">
          That tree didn't plant. Check your connection and try again.
        </p>
      )}

      {(status === 'saved' || status === 'plantError') && planted === null && (
        <>
          <p className={styles.question}>Plant this tree in your forest?</p>
          <div className={styles.actions}>
            <Button onClick={() => onPlant(true)}>Plant it</Button>
            <Button variant="quiet" onClick={() => onPlant(false)}>
              Not this time
            </Button>
          </div>
        </>
      )}

      {status === 'planting' && <p className={styles.note}>Planting…</p>}

      {outcome.unlocked && (
        <div role="status">
          <NewRewards rewards={outcome.unlocked} />
        </div>
      )}

      {status === 'saved' && planted !== null && (
        <div className={styles.actions}>
          <Button onClick={onBreak}>Take a {BREAK_MINUTES}-minute break</Button>
          <Button variant="quiet" onClick={onStartAgain}>
            Start another session
          </Button>
          {planted && (
            <Link to={`/forest?plant=${outcome.sessionId}`} className={styles.forestLink}>
              Choose where it grows
            </Link>
          )}
        </div>
      )}
    </section>
  )
}

export default Focus
