import { useEffect, useRef, useState } from 'react'
import celebratingSakuroo from '../assets/sakuroo-celebrating.webp'
import useAuth from '../auth/useAuth.js'
import Button from '../components/Button.jsx'
import TextField from '../components/TextField.jsx'
import { nicknameProblem, suggestNickname } from '../leaderboard/nickname.js'
import {
  changeNickname,
  fetchLeaderboard,
  fetchMyNickname,
  joinLeaderboard,
  leaveLeaderboard,
} from '../lib/db.js'
import styles from './Leaderboard.module.css'

function minutesText(minutes) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

// The three boards. score() turns a number into words for the list.
const BOARDS = [
  {
    id: 'week',
    tab: 'This week',
    about: 'Focus minutes since Monday. Everyone starts again from zero every Monday.',
    score: minutesText,
    empty: 'Nobody has focused yet this week.',
  },
  {
    id: 'trees',
    tab: 'Trees',
    about: 'Trees planted in the Study Forest, all time.',
    score: (n) => `${n} ${n === 1 ? 'tree' : 'trees'}`,
    empty: 'Nobody has planted a tree yet.',
  },
  {
    id: 'streak',
    tab: 'Streak',
    about: 'Days in a row with at least one finished focus session.',
    score: (n) => `${n} ${n === 1 ? 'day' : 'days'}`,
    empty: 'Nobody has a streak going right now.',
  },
]

// The leaderboard. Students only appear after choosing a nickname, and only
// their nickname and totals are shown, never their real name or subjects.
function Leaderboard() {
  const { user } = useAuth()
  const realName = user?.user_metadata?.name ?? ''

  // undefined while loading, null when you haven't joined yet
  const [nickname, setNickname] = useState(undefined)
  const [editing, setEditing] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [boardId, setBoardId] = useState('week')
  // Loaded boards, kept by "board-version". Joining, renaming or leaving
  // bumps the version, which loads the boards again.
  const [results, setResults] = useState({})
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const tabRefs = useRef({})

  const board = BOARDS.find((b) => b.id === boardId)
  const resultKey = `${boardId}-${version}`
  const rows = results[resultKey]

  useEffect(() => {
    let cancelled = false
    fetchMyNickname()
      .then((name) => !cancelled && setNickname(name))
      .catch(() => !cancelled && setError("Couldn't load the leaderboard. Check your connection."))
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (results[resultKey]) return
    let cancelled = false
    fetchLeaderboard(boardId)
      .then((found) => !cancelled && setResults((all) => ({ ...all, [resultKey]: found })))
      .catch(() => !cancelled && setError("Couldn't load the leaderboard. Check your connection."))
    return () => {
      cancelled = true
    }
  }, [boardId, resultKey, results])

  async function join(name) {
    await joinLeaderboard(name)
    setNickname(name)
    setVersion((v) => v + 1)
  }

  async function rename(name) {
    await changeNickname(user.id, name)
    setNickname(name)
    setEditing(false)
    setVersion((v) => v + 1)
  }

  async function leave() {
    setConfirmLeave(false)
    try {
      await leaveLeaderboard(user.id)
      setNickname(null)
      setVersion((v) => v + 1)
    } catch {
      setError("Couldn't take you off the leaderboard. Check your connection and try again.")
    }
  }

  // Left and right arrow keys move between the tabs, as screen readers expect
  function onTabKey(event) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    const index = BOARDS.findIndex((b) => b.id === boardId)
    const next = BOARDS[(index + step + BOARDS.length) % BOARDS.length]
    setBoardId(next.id)
    tabRefs.current[next.id]?.focus()
  }

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <div>
          <h1>Leaderboard</h1>
          <p>
            A little friendly competition. Only nicknames are shown: never real names, and never
            what anyone is studying.
          </p>
        </div>
        <img src={celebratingSakuroo} width="180" height="141" alt="" />
      </header>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {nickname === null && (
        <section className={styles.card} aria-labelledby="join-title">
          <h2 id="join-title">Join the leaderboard</h2>
          <p>Pick a nickname to appear on the boards. You can change it or leave any time.</p>
          <NicknameForm realName={realName} submitLabel="Join" onSave={join} />
        </section>
      )}

      {nickname && (
        <section className={styles.card} aria-label="Your nickname">
          {editing ? (
            <NicknameForm
              realName={realName}
              initial={nickname}
              submitLabel="Save nickname"
              onSave={rename}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <div className={styles.me}>
              <p>
                You're on the boards as <strong>{nickname}</strong>.
              </p>
              <div className={styles.buttons}>
                {confirmLeave ? (
                  <>
                    <Button variant="quiet" onClick={leave}>
                      Yes, take me off
                    </Button>
                    <Button variant="quiet" onClick={() => setConfirmLeave(false)}>
                      Stay
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="quiet" onClick={() => setEditing(true)}>
                      Change nickname
                    </Button>
                    <Button variant="quiet" onClick={() => setConfirmLeave(true)}>
                      Leave the leaderboard
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      <section className={styles.boards}>
        <div className={styles.tabs} role="tablist" aria-label="Leaderboards" onKeyDown={onTabKey}>
          {BOARDS.map((b) => (
            <button
              key={b.id}
              ref={(element) => {
                tabRefs.current[b.id] = element
              }}
              type="button"
              role="tab"
              id={`tab-${b.id}`}
              aria-selected={b.id === boardId}
              aria-controls="board"
              tabIndex={b.id === boardId ? 0 : -1}
              className={styles.tab}
              onClick={() => setBoardId(b.id)}
            >
              {b.tab}
            </button>
          ))}
        </div>

        <div id="board" role="tabpanel" aria-labelledby={`tab-${boardId}`} className={styles.panel}>
          <p className={styles.about}>{board.about}</p>
          {!rows ? (
            <p>Loading…</p>
          ) : rows.length === 0 ? (
            <p className={styles.empty}>
              {nickname ? board.empty : `${board.empty} Pick a nickname and be the first!`}
            </p>
          ) : (
            <Ranking rows={rows} board={board} />
          )}
        </div>
      </section>
    </div>
  )
}

// The list of places. Your own row is highlighted; if you're further down
// than the top 50 (or haven't scored yet), it comes last after a gap.
function Ranking({ rows, board }) {
  return (
    <ol className={styles.list}>
      {rows.map((row) => {
        const afterGap = row.place === null || row.place > 50
        const className = [
          styles.row,
          row.is_me && styles.mine,
          row.place !== null && row.place <= 3 && styles[`medal${row.place}`],
        ]
          .filter(Boolean)
          .join(' ')
        return (
          <li key={`${row.place}-${row.nickname}`} className={afterGap ? styles.afterGap : undefined}>
            <div className={className}>
              <span className={styles.place} aria-label={row.place ? `Place ${row.place}` : 'Not placed yet'}>
                {row.place ?? '–'}
              </span>
              <span className={styles.nickname}>
                {row.nickname}
                {row.is_me && <span className={styles.you}>You</span>}
              </span>
              <span className={styles.score}>{board.score(row.score)}</span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

// Choosing (or changing) a nickname
function NicknameForm({ realName, initial = '', submitLabel, onSave, onCancel }) {
  const [value, setValue] = useState(initial)
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const name = value.trim()
    const found = nicknameProblem(name, realName)
    if (found) {
      setProblem(found)
      return
    }
    setBusy(true)
    setProblem('')
    try {
      await onSave(name)
    } catch (error) {
      // 23505 is the database saying "this would be a duplicate"
      setProblem(
        error?.code === '23505'
          ? 'Someone already has that nickname. Try another one.'
          : "Couldn't save your nickname. Check your connection and try again.",
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <TextField
        label="Nickname"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        maxLength={40}
        autoComplete="off"
        hint="3 to 20 characters. Don't use your real name."
      />
      {problem && (
        <p className={styles.problem} role="alert">
          {problem}
        </p>
      )}
      <div className={styles.buttons}>
        <Button type="submit" disabled={busy}>
          {submitLabel}
        </Button>
        <Button variant="quiet" onClick={() => setValue(suggestNickname())}>
          Suggest one
        </Button>
        {onCancel && (
          <Button variant="quiet" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}

export default Leaderboard
