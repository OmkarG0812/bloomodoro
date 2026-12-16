import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import useAuth from '../auth/useAuth.js'
import Blossom from '../components/Blossom.jsx'
import Button from '../components/Button.jsx'
import TaskList from '../components/TaskList.jsx'
import { isFinished, progress } from '../focus/timerMath.js'
import { loadTimer } from '../focus/timerStorage.js'
import { artHeight, GARDEN_ART } from '../forest/gardenArt.js'
import { gardenStats, nextReward, rewardCount, rewardsUnlockedByChange } from '../forest/rewards.js'
import Tree from '../forest/Tree.jsx'
import useRewardToast from '../forest/useRewardToast.jsx'
import { addMonths, startOfMonth } from '../lib/dates.js'
import { fetchActivityCounts, fetchAllSessions, fetchPlantedTrees } from '../lib/db.js'
import { currentStreak, todayStats } from '../lib/stats.js'
import styles from './Dashboard.module.css'

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

// The home page after logging in, laid out like the approved mockup
function Dashboard() {
  const { user } = useAuth()
  const name = user?.user_metadata?.name
  const [sessions, setSessions] = useState(null) // every session, for stats, streak and rewards
  const [trees, setTrees] = useState(null) // this month's planted trees
  const [counts, setCounts] = useState(null) // finished tasks, reviews, games (all time)
  const [loadError, setLoadError] = useState('')
  const [rewardToast, showRewards] = useRewardToast()
  const timer = loadTimer(user.id) // a session that's still running, if any

  useEffect(() => {
    let cancelled = false
    const month = startOfMonth()
    Promise.all([
      fetchAllSessions(),
      fetchPlantedTrees(month, addMonths(month, 1)),
      fetchActivityCounts(),
    ])
      .then(([sessionRows, treeRows, countRows]) => {
        if (cancelled) return
        setSessions(sessionRows)
        setTrees(treeRows)
        setCounts(countRows)
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError("Couldn't load your stats. Check your internet connection and refresh.")
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const today = sessions ? todayStats(sessions) : null
  const streak = sessions ? currentStreak(sessions) : null
  const garden = sessions && counts ? gardenStats(sessions, counts) : null

  // A task was ticked or unticked: update the count, and celebrate if
  // that tick earned a garden reward
  function handleTaskToggled(done) {
    if (!counts) return
    const next = { ...counts, tasks: counts.tasks + (done ? 1 : -1) }
    setCounts(next)
    if (done && sessions) {
      showRewards(rewardsUnlockedByChange(gardenStats(sessions, next), 'tasks', 1))
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.greeting}>
        {greeting()}
        {name ? `, ${name}` : ''}
      </h1>

      {loadError && (
        <p className={styles.error} role="alert">
          {loadError}
        </p>
      )}

      <div className={styles.grid}>
        <FocusCard timer={timer} />

        <div className={styles.side}>
          <ul className={styles.stats} aria-label="Today">
            <Stat value={today ? today.minutes : '…'} unit="min" label="Focused today" />
            <Stat
              value={today ? today.sessions : '…'}
              unit={today?.sessions === 1 ? 'session' : 'sessions'}
              label="Finished today"
            />
            <Stat
              value={streak ?? '…'}
              unit={streak === 1 ? 'day' : 'days'}
              label="Streak"
            />
          </ul>
          <TaskList onToggled={handleTaskToggled} />
        </div>
      </div>

      <ForestStrip trees={trees} garden={garden} />
      {rewardToast}
    </div>
  )
}

function FocusCard({ timer }) {
  const finished = timer && isFinished(timer)

  let heading = 'Start a focus session'
  let text = 'Pick a length, press start, and watch your blossom open petal by petal.'
  let action = 'Start focus'
  if (finished) {
    heading = 'Your blossom is in full bloom!'
    text = 'Your last session finished. Come and decide whether to plant its tree.'
    action = 'Plant your tree'
  } else if (timer) {
    heading = timer.kind === 'break' ? 'You’re on a break' : 'Your session is still running'
    text = 'It kept going while you were away.'
    action = timer.kind === 'break' ? 'Back to my break' : 'Back to my session'
  }

  return (
    <section className={styles.focusCard}>
      <h2>{heading}</h2>
      <p>{text}</p>
      <Blossom progress={timer && timer.kind === 'focus' ? progress(timer) : 0.4} size={190} />
      <Button to="/focus">{action}</Button>
    </section>
  )
}

function Stat({ value, unit, label }) {
  return (
    <li className={styles.stat}>
      <span className={styles.statValue}>
        {value} <span className={styles.statUnit}>{unit}</span>
      </span>
      <span className={styles.statLabel}>{label}</span>
    </li>
  )
}

function ForestStrip({ trees, garden }) {
  const count = trees?.length ?? 0
  const next = garden ? nextReward(garden) : null

  return (
    <section className={styles.forest}>
      <div className={styles.forestText}>
        <h2>This month's forest</h2>
        <p>
          {trees === null
            ? 'Counting your trees…'
            : count === 0
              ? 'Finish a focus session to plant your first tree.'
              : 'Your study garden is growing beautifully.'}
        </p>
        <Link to="/forest">Visit your forest</Link>
      </div>

      <ul className={styles.trees}>
        {(trees ?? []).slice(-7).map((tree) => (
          <li key={tree.id}>
            <Tree seed={tree.tree_seed} minutes={tree.planned_minutes} size={84} />
          </li>
        ))}
      </ul>

      <p className={styles.treeCount}>
        <strong>{trees === null ? '…' : count}</strong> {count === 1 ? 'tree' : 'trees'} this month
      </p>

      {next && (
        <p className={styles.nextReward}>
          <img
            src={GARDEN_ART[next.id]}
            width="56"
            height={artHeight(56)}
            alt=""
            draggable="false"
          />
          <span>
            Next garden reward: <strong>{next.name}</strong> ({rewardCount(next, garden)})
          </span>
        </p>
      )}
    </section>
  )
}

export default Dashboard
