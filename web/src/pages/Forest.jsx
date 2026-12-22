import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { isAdmin } from '../auth/isAdmin.js'
import useAuth from '../auth/useAuth.js'
import Button from '../components/Button.jsx'
import { loadGarden } from '../forest/garden.js'
import { artHeight, GARDEN_ART } from '../forest/gardenArt.js'
import GardenIsland from '../forest/GardenIsland.jsx'
import GardenRewards from '../forest/GardenRewards.jsx'
import { autoSpot, cellKey, islandCells, radiusFor } from '../forest/island.js'
import { isUnlocked, rewardGoal, REWARDS } from '../forest/rewards.js'
import { SAMPLE_TREES } from '../forest/sampleTrees.js'
import { treeDrawing } from '../forest/treeDrawing.js'
import { clearGarden, fetchAllTrees, fetchPlots, moveInGarden, plantInGarden } from '../lib/db.js'
import { play } from '../sound/sound.js'
import styles from './Forest.module.css'

function shortDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

// Turns a tree or a reward into what the island and the tray need to show
function describeTree(tree) {
  if (tree.sample) return describeSample(tree)
  const what = `${tree.planned_minutes} minutes of ${tree.subject || 'focus'}`
  return {
    key: `tree:${tree.id}`,
    kind: 'tree',
    item: tree.id,
    tree,
    title: `Planted ${shortDate(tree.started_at)}`,
    details: what,
    label: `Tree from ${shortDate(tree.started_at)}, ${what}`,
    short: `${tree.planned_minutes} min · ${shortDate(tree.started_at)}`,
  }
}

// Admin accounts' sample trees (see sampleTrees.js)
function describeSample(tree) {
  return {
    key: `tree:${tree.id}`,
    kind: 'tree',
    item: tree.id,
    tree,
    title: `Sample tree ${tree.number}`,
    details: `Drawing ${tree.number}, the size of a ${tree.planned_minutes}-minute session`,
    label: `Sample tree ${tree.number}, ${tree.planned_minutes}-minute size`,
    short: `Sample ${tree.number} · ${tree.planned_minutes} min`,
  }
}

// "this tree" or "the stone lantern", for the banners
function nameOf(thing) {
  return thing.kind === 'tree' ? 'this tree' : `the ${thing.title.toLowerCase()}`
}

// Planted things show at once, before the database has saved them. Until it
// has, they have a made-up id starting with "new-" and can't be moved yet.
function isSaved(plot) {
  return !String(plot.id).startsWith('new-')
}

function describeReward(reward) {
  return {
    key: `reward:${reward.id}`,
    kind: 'reward',
    item: reward.id,
    reward,
    title: reward.name,
    details: `Earned: ${rewardGoal(reward).toLowerCase()}`,
    label: `${reward.name}, a garden reward`,
    short: reward.name,
  }
}

// Your Study Forest: an island you can explore, where you choose a spot
// for every tree you plant and every garden reward you earn.
function Forest() {
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  // Admin accounts see every reward unlocked and a sample of every tree
  const admin = isAdmin(user)
  const [confirmClear, setConfirmClear] = useState(false)
  const [garden, setGarden] = useState(null) // { stats, trees, plots }
  const [error, setError] = useState('')
  // Coming from the focus timer with ?plant=<session id> gets that tree
  // ready to plant straight away
  const [placingKey, setPlacingKey] = useState(() => {
    const sessionId = searchParams.get('plant')
    return sessionId ? `tree:${sessionId}` : null
  })
  // A planted thing being moved with the Move button on its card
  const [movingKey, setMovingKey] = useState(null)
  const [freshKeys, setFreshKeys] = useState(() => new Set())
  const [plantedKey, setPlantedKey] = useState(null)
  const [news, setNews] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([loadGarden(), fetchAllTrees(), fetchPlots()])
      .then(([{ stats }, trees, plots]) => {
        if (!cancelled) setGarden({ stats, trees, plots })
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load your forest. Check your internet connection.")
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Everything below is worked out from the three lists above
  const island = useMemo(() => {
    if (!garden) return null
    const samples = admin ? SAMPLE_TREES : []
    const treesById = new Map([...garden.trees, ...samples].map((tree) => [tree.id, tree]))
    const unlocked = admin ? REWARDS : REWARDS.filter((reward) => isUnlocked(reward, garden.stats))
    const placedThings = new Set(garden.plots.map((plot) => `${plot.kind}:${plot.item}`))

    const items = garden.plots
      .map((plot) => {
        if (plot.kind === 'tree') {
          const tree = treesById.get(plot.item)
          return tree && { ...describeTree(tree), x: plot.x, y: plot.y, movable: isSaved(plot) }
        }
        const reward = REWARDS.find((r) => r.id === plot.item)
        return reward && { ...describeReward(reward), x: plot.x, y: plot.y, movable: isSaved(plot) }
      })
      .filter(Boolean)

    // Waiting to be planted: newest trees first, then garden rewards, then
    // (for admins) the sample trees
    const waiting = [
      ...garden.trees
        .filter((tree) => !placedThings.has(`tree:${tree.id}`))
        .reverse()
        .map(describeTree),
      ...unlocked.filter((r) => !placedThings.has(`reward:${r.id}`)).map(describeReward),
      ...samples.filter((tree) => !placedThings.has(`tree:${tree.id}`)).map(describeTree),
    ]

    const takenKeys = new Set(garden.plots.map((plot) => cellKey(plot.x, plot.y)))
    const cells = islandCells(radiusFor(takenKeys))
    return { items, waiting, cells, takenKeys, unlocked }
  }, [garden, admin])

  const moving = island?.items.find((thing) => thing.key === movingKey) ?? null
  const placing = moving ? null : (island?.waiting.find((thing) => thing.key === placingKey) ?? null)

  // Adds new plots to the garden, celebrates, and saves them.
  // rows: [{ thing, x, y }]
  async function plant(rows) {
    const before = island.cells
    const added = rows.map(({ thing, x, y }) => ({
      id: `new-${thing.key}`,
      kind: thing.kind,
      item: thing.item,
      x,
      y,
    }))
    const plots = [...garden.plots, ...added]
    setGarden({ ...garden, plots })
    setPlantedKey(rows.length === 1 ? rows[0].thing.key : null)
    play(rows.length === 1 ? 'plant' : 'win')

    // Did the island need to grow to keep some space free?
    const taken = new Set(plots.map((plot) => cellKey(plot.x, plot.y)))
    const oldKeys = new Set(before.map((cell) => cellKey(cell.x, cell.y)))
    const grown = islandCells(radiusFor(taken)).filter((c) => !oldKeys.has(cellKey(c.x, c.y)))
    if (grown.length > 0) {
      setFreshKeys(new Set(grown.map((c) => cellKey(c.x, c.y))))
      setNews(`Your island grew! ${grown.length} new plots to plant on.`)
      setTimeout(() => play('reward'), 700)
      setTimeout(() => setFreshKeys(new Set()), 2000)
    } else {
      setNews('')
    }

    try {
      const saved = await plantInGarden(rows.map(({ thing, x, y }) => ({ kind: thing.kind, item: thing.item, x, y })))
      setGarden((current) => ({
        ...current,
        plots: [...current.plots.filter((plot) => !String(plot.id).startsWith('new-')), ...saved],
      }))
    } catch {
      setGarden((current) => ({
        ...current,
        plots: current.plots.filter((plot) => !String(plot.id).startsWith('new-')),
      }))
      setError("That didn't save. Check your connection and try planting again.")
    }
  }

  // Moves a planted thing to another plot. If something already stands
  // there, the two swap places. It shows straight away, then saves.
  async function moveItem(key, x, y) {
    setMovingKey(null)
    const mine = garden.plots.find((plot) => `${plot.kind}:${plot.item}` === key)
    const other = garden.plots.find((plot) => plot.x === x && plot.y === y)
    if (!mine || mine === other || !isSaved(mine) || (other && !isSaved(other))) return

    const rows = [{ ...mine, x, y }]
    if (other) rows.push({ ...other, x: mine.x, y: mine.y })
    const before = [mine, other].filter(Boolean)
    const swapIn = (plots, changed) => plots.map((plot) => changed.find((row) => row.id === plot.id) ?? plot)
    setGarden({ ...garden, plots: swapIn(garden.plots, rows) })
    setNews('')

    try {
      await moveInGarden(rows)
    } catch {
      // Put them back where they were
      setGarden((current) => ({ ...current, plots: swapIn(current.plots, before) }))
      setError("That move didn't save. Check your connection and try again.")
    }
  }

  // Admins only: empty the island so everything can be planted again
  async function clearIsland() {
    setConfirmClear(false)
    stopChoosing()
    try {
      await clearGarden(user.id)
      setGarden((current) => ({ ...current, plots: [] }))
      setNews('The island is clear. Everything is back in the tray.')
    } catch {
      setError("Couldn't clear the island. Check your connection and try again.")
    }
  }

  function startMoving(key) {
    setPlacingKey(null)
    setMovingKey(key)
  }

  function stopChoosing() {
    setPlacingKey(null)
    setMovingKey(null)
  }

  function placeAt(x, y) {
    const thing = placing
    // Ready for the next one straight away, if more are waiting
    const next = island.waiting.find((w) => w.key !== thing.key)
    setPlacingKey(next ? next.key : null)
    plant([{ thing, x, y }])
  }

  // "Choose for me": a good spot for the one being planted
  function placeForMe() {
    const spot = autoSpot(island.cells, island.takenKeys)
    if (spot) placeAt(spot.x, spot.y)
  }

  // "Plant them all for me": every waiting thing, one after another,
  // letting the island grow whenever it fills up
  function plantAll() {
    const taken = new Set(island.takenKeys)
    const rows = island.waiting.map((thing) => {
      const spot = autoSpot(islandCells(radiusFor(taken)), taken)
      taken.add(cellKey(spot.x, spot.y))
      return { thing, x: spot.x, y: spot.y }
    })
    setPlacingKey(null)
    plant(rows)
  }

  if (error && !garden) {
    return (
      <div className={styles.page}>
        <h1>Your forest</h1>
        <p className={styles.error} role="alert">
          {error}
        </p>
      </div>
    )
  }

  if (!island) {
    return (
      <div className={styles.page}>
        <h1>Your forest</h1>
        <p>Walking out to your island…</p>
      </div>
    )
  }

  const { stats } = garden
  const totalMinutes = garden.trees.reduce((sum, tree) => sum + Math.round(tree.focused_seconds / 60), 0)
  const hours = Math.floor(totalMinutes / 60)

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>Your forest</h1>
        <p className={styles.summary}>
          <strong>
            {garden.trees.length} {garden.trees.length === 1 ? 'tree' : 'trees'}
          </strong>{' '}
          · {hours > 0 && `${hours} h `}
          {totalMinutes % 60} min of focus · {island.unlocked.length} of {REWARDS.length} garden
          rewards
        </p>
      </header>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {admin && (
        <section className={styles.admin} aria-label="Admin tools">
          <p>
            <strong>Admin account.</strong> Every garden reward is unlocked, and there's a sample
            of every tree drawing in all three sizes. Samples don't count towards your stats.
          </p>
          <div className={styles.buttons}>
            {confirmClear ? (
              <>
                <Button variant="quiet" onClick={clearIsland}>
                  Yes, clear the island
                </Button>
                <Button variant="quiet" onClick={() => setConfirmClear(false)}>
                  Keep it
                </Button>
              </>
            ) : (
              <Button
                variant="quiet"
                onClick={() => setConfirmClear(true)}
                disabled={garden.plots.length === 0}
              >
                Clear the island
              </Button>
            )}
          </div>
        </section>
      )}

      {moving ? (
        <section className={styles.planting} aria-live="polite">
          <Thumbnail thing={moving} />
          <div className={styles.plantingText}>
            <p className={styles.plantingTitle}>Where should {nameOf(moving)} go?</p>
            <p>Tap a glowing spot, or another tree or reward to swap places with it.</p>
          </div>
          <div className={styles.buttons}>
            <Button variant="quiet" onClick={() => setMovingKey(null)}>
              Cancel
            </Button>
          </div>
        </section>
      ) : placing ? (
        <section className={styles.planting} aria-live="polite">
          <Thumbnail thing={placing} />
          <div className={styles.plantingText}>
            <p className={styles.plantingTitle}>Where should {nameOf(placing)} grow?</p>
            <p>Tap a glowing spot on the island{island.waiting.length > 1 && `, ${island.waiting.length - 1} more waiting after this`}.</p>
          </div>
          <div className={styles.buttons}>
            <Button variant="quiet" onClick={placeForMe}>
              Choose for me
            </Button>
            <Button variant="quiet" onClick={() => setPlacingKey(null)}>
              Done for now
            </Button>
          </div>
        </section>
      ) : (
        island.waiting.length > 0 && (
          <section className={styles.tray} aria-labelledby="waiting-title">
            <div className={styles.trayTop}>
              <h2 id="waiting-title">Ready to plant</h2>
              {island.waiting.length > 1 && (
                <Button variant="quiet" onClick={plantAll}>
                  Plant them all for me
                </Button>
              )}
            </div>
            <ul className={styles.trayList}>
              {island.waiting.map((thing) => (
                <li key={thing.key}>
                  <button
                    type="button"
                    className={styles.trayItem}
                    onClick={() => setPlacingKey(thing.key)}
                  >
                    <Thumbnail thing={thing} />
                    <span>{thing.short}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      )}

      {news && (
        <p className={styles.news} role="status">
          {news}
        </p>
      )}

      <GardenIsland
        cells={island.cells}
        items={island.items}
        placing={placing}
        moving={moving}
        onPlace={placeAt}
        onMove={moveItem}
        onStartMove={startMoving}
        onCancel={stopChoosing}
        freshKeys={freshKeys}
        plantedKey={plantedKey}
      />

      <p className={styles.hint}>
        <span className={styles.forMouse}>
          Drag to look around · Ctrl + scroll or the buttons to zoom · Click a tree to see it, or
          press and hold to move it
        </span>
        <span className={styles.forTouch}>
          Drag to look around · Pinch to zoom · Tap a tree to see it, or press and hold to move
          it
        </span>
      </p>

      {garden.trees.length === 0 && island.waiting.length === 0 && (
        <div className={styles.empty}>
          <p>Your island is waiting for its first tree. Finish a focus session to plant one.</p>
          <Button to="/focus">Start focusing</Button>
        </div>
      )}

      <GardenRewards stats={stats} unlockAll={admin} />
    </div>
  )
}

// A small picture of a tree or reward, for the tray
function Thumbnail({ thing }) {
  if (thing.kind === 'tree') {
    const drawing = treeDrawing(thing.tree.tree_seed, thing.tree.planned_minutes)
    return (
      <img
        className={styles.thumb}
        src={drawing.src}
        width="64"
        height="49"
        alt=""
        style={{ transform: `scaleX(${drawing.flipped ? -1 : 1})` }}
      />
    )
  }
  return (
    <img
      className={styles.thumb}
      src={GARDEN_ART[thing.reward.id]}
      width="64"
      height={artHeight(64)}
      alt=""
    />
  )
}

export default Forest
