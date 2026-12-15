import { useEffect, useState } from 'react'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import GardenRewards from '../forest/GardenRewards.jsx'
import { artHeight, GARDEN_ART } from '../forest/gardenArt.js'
import { mixIntoMeadow } from '../forest/meadow.js'
import { gardenStats, isUnlocked, REWARDS } from '../forest/rewards.js'
import Tree from '../forest/Tree.jsx'
import seedInGround from '../assets/growth/stage-1.webp'
import { addMonths, monthName, startOfMonth } from '../lib/dates.js'
import { fetchAllSessions, fetchPlantedTrees } from '../lib/db.js'
import styles from './Forest.module.css'

// Your Study Forest: every tree planted in one month (which doubles as that
// month's study report), with the garden rewards you've earned among them.
function Forest() {
  const [month, setMonth] = useState(() => startOfMonth())
  // `loaded` remembers which month the trees belong to, so an old month's
  // trees never show under a new month's heading while it loads
  const [loaded, setLoaded] = useState({ month: null, trees: [] })
  const [garden, setGarden] = useState(null) // all-time totals for the rewards
  const [error, setError] = useState('')

  const isThisMonth = month.getTime() === startOfMonth().getTime()

  function changeMonth(step) {
    setError('')
    setMonth((current) => addMonths(current, step))
  }

  // The trees of the month on screen
  useEffect(() => {
    let cancelled = false // ignore the answer if the student has already moved to another month
    fetchPlantedTrees(month, addMonths(month, 1))
      .then((rows) => {
        if (!cancelled) setLoaded({ month: month.getTime(), trees: rows })
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load your forest. Check your internet connection.")
      })
    return () => {
      cancelled = true
    }
  }, [month])

  // The all-time totals, only once: they don't change when the month does
  useEffect(() => {
    let cancelled = false
    fetchAllSessions()
      .then((sessions) => {
        if (!cancelled) setGarden(gardenStats(sessions))
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load your forest. Check your internet connection.")
      })
    return () => {
      cancelled = true
    }
  }, [])

  const isLoading = loaded.month !== month.getTime() || garden === null
  const trees = isLoading ? [] : loaded.trees
  const structures = isLoading ? [] : REWARDS.filter((reward) => isUnlocked(reward, garden))

  const totalMinutes = trees.reduce((sum, tree) => sum + Math.round(tree.focused_seconds / 60), 0)
  const hours = Math.floor(totalMinutes / 60)
  const minutesLeft = totalMinutes % 60

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>Your forest</h1>
        <div className={styles.months}>
          <button
            type="button"
            className={styles.arrow}
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
          >
            <Icon name="arrowLeft" size={20} />
          </button>
          <p className={styles.month} aria-live="polite">
            {monthName(month)}
          </p>
          <button
            type="button"
            className={`${styles.arrow} ${styles.next}`}
            onClick={() => changeMonth(1)}
            disabled={isThisMonth}
            aria-label="Next month"
          >
            <Icon name="arrowLeft" size={20} />
          </button>
        </div>
      </header>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {isLoading && !error && <p>Walking through your forest…</p>}

      {!isLoading && trees.length === 0 && (
        <div className={styles.empty}>
          <img src={seedInGround} width="150" height="143" alt="" />
          <p>
            {isThisMonth
              ? 'No trees yet this month. Finish a focus session to plant one.'
              : 'No trees were planted this month.'}
          </p>
          {isThisMonth && <Button to="/focus">Start focusing</Button>}
        </div>
      )}

      {!isLoading && trees.length > 0 && (
        <p className={styles.summary}>
          <strong>
            {trees.length} {trees.length === 1 ? 'tree' : 'trees'}
          </strong>{' '}
          · {hours > 0 && `${hours} h `}
          {minutesLeft} min of focus
        </p>
      )}

      {!isLoading && (trees.length > 0 || structures.length > 0) && (
        <ul className={styles.meadow} aria-label={`Your forest in ${monthName(month)}`}>
          {mixIntoMeadow(trees, structures).map((spot) =>
            spot.type === 'tree' ? (
              <TreePlot key={spot.item.id} tree={spot.item} />
            ) : (
              <li key={spot.item.id} className={`${styles.plot} ${styles.structure}`}>
                <img
                  src={GARDEN_ART[spot.item.id]}
                  width="115"
                  height={artHeight(115)}
                  alt=""
                  draggable="false"
                />
                <span className={styles.caption}>{spot.item.name}</span>
              </li>
            ),
          )}
        </ul>
      )}

      {!isLoading && <GardenRewards stats={garden} />}
    </div>
  )
}

function TreePlot({ tree }) {
  const day = new Date(tree.started_at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
  const caption = `${day} · ${tree.planned_minutes} min${tree.subject ? ` · ${tree.subject}` : ''}`

  return (
    <li className={styles.plot} title={caption}>
      <Tree seed={tree.tree_seed} minutes={tree.planned_minutes} size={170} />
      <span className={styles.caption}>{caption}</span>
    </li>
  )
}

export default Forest
