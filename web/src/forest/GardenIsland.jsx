import { memo, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import FallingPetals from '../components/FallingPetals.jsx'
import Icon from '../components/Icon.jsx'
import PetalBurst from '../components/PetalBurst.jsx'
import { artHeight, GARDEN_ART } from './gardenArt.js'
import {
  ARROW_STEPS,
  autoSpot,
  cellKey,
  depth,
  islandBounds,
  TILE_H,
  TILE_W,
  toGrid,
  toScreen,
} from './island.js'
import { decorationFor } from './islandDecor.js'
import IslandGround from './IslandGround.jsx'
import { treeDrawing } from './treeDrawing.js'
import styles from './GardenIsland.module.css'

const TREE_WIDTH = 165
const REWARD_WIDTH = 140
const MIN_ZOOM = 0.35
const MAX_ZOOM = 1.8

// Arrow keys look around: the island moves the other way
const PAN_STEPS = {
  ArrowUp: { x: 0, y: 70 },
  ArrowDown: { x: 0, y: -70 },
  ArrowLeft: { x: 70, y: 0 },
  ArrowRight: { x: -70, y: 0 },
}

// The garden island: a painted island you can drag around and zoom, with
// every tree and garden reward standing on its own plot.
//
// cells       the island's plots
// items       planted things: { key, kind, x, y, tree | reward, label }
// placing     the thing being planted right now (or null)
// onPlace     called with (x, y) when the student picks a free plot
// freshKeys   plots that just appeared, so they can rise into view
// plantedKey  the item that was just planted, so it can grow in
function GardenIsland({ cells, items, placing, onPlace, onCancelPlacing, freshKeys, plantedKey }) {
  const viewportRef = useRef(null)
  const worldRef = useRef(null)

  // Where we're looking. Kept in a ref, not state: moving the island
  // changes one CSS transform instead of re-drawing hundreds of pictures.
  const view = useRef({ x: 0, y: 0, zoom: 1 })
  const drag = useRef(null)
  const pointers = useRef(new Map())
  const pinch = useRef(null)
  const suppressClick = useRef(false)

  const [selectedKey, setSelectedKey] = useState(null)
  // The plot under the mouse (or moved to with the keyboard) while planting.
  // It remembers which thing it was for, so a new thing starts fresh.
  const [pointerPlot, setPointerPlot] = useState(null)

  // Worked out again only when the island or its contents change
  const takenKeys = useMemo(() => new Set(items.map((item) => cellKey(item.x, item.y))), [items])
  const landKeys = useMemo(() => new Set(cells.map((cell) => cellKey(cell.x, cell.y))), [cells])
  const bounds = useMemo(() => islandBounds(cells), [cells])
  const isFree = (x, y) => landKeys.has(cellKey(x, y)) && !takenKeys.has(cellKey(x, y))

  // Until the student points somewhere, suggest a good free plot near the middle
  const suggested = useMemo(() => (placing ? autoSpot(cells, takenKeys) : null), [placing, cells, takenKeys])
  const cursor = !placing
    ? null
    : pointerPlot && pointerPlot.for === placing.key
      ? pointerPlot
      : suggested

  function setCursor(plot) {
    setPointerPlot(plot && placing ? { ...plot, for: placing.key } : null)
  }

  const settleTimer = useRef(null)

  function apply() {
    const { x, y, zoom } = view.current
    const world = worldRef.current
    if (!world) return
    // While moving, the browser treats the island as one picture and just
    // slides it (fast). Once it has stood still for a moment, it's redrawn
    // sharply at the new zoom.
    world.style.willChange = 'transform'
    clearTimeout(settleTimer.current)
    settleTimer.current = setTimeout(() => {
      world.style.willChange = 'auto'
    }, 400)
    world.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`
    world.style.setProperty('--zoom', zoom)
  }

  // Keep at least part of the island on screen, however far it's dragged
  function clamp() {
    const v = view.current
    v.x = Math.min(-bounds.minLeft * v.zoom, Math.max(-bounds.maxLeft * v.zoom, v.x))
    v.y = Math.min(-(bounds.minTop - 180) * v.zoom, Math.max(-bounds.maxTop * v.zoom, v.y))
  }

  // Fit the whole island in the window. smooth: glide there instead of jumping.
  function fit(smooth = false) {
    const box = viewportRef.current.getBoundingClientRect()
    // Trees stick up about 130px above the back plots, and the rim
    // hangs about 40px below the front ones
    const top = bounds.minTop - 130
    const bottom = bounds.maxTop + 40
    const width = bounds.maxLeft - bounds.minLeft + 120
    const height = bottom - top + 60
    const zoom = Math.max(MIN_ZOOM, Math.min(1.15, box.width / width, box.height / height))
    view.current = {
      zoom,
      x: -((bounds.minLeft + bounds.maxLeft) / 2) * zoom,
      y: -((top + bottom) / 2) * zoom,
    }
    const world = worldRef.current
    if (smooth) {
      world.classList.add(styles.gliding)
      setTimeout(() => world.classList.remove(styles.gliding), 1000)
    }
    apply()
  }

  // Fit once when the island first appears
  const fitted = useRef(false)
  useLayoutEffect(() => {
    if (fitted.current || cells.length === 0) return
    fitted.current = true
    fit()
  })

  // When the island grows, glide out to show all of it. useEffectEvent lets
  // the effect use the latest fit() without re-running every time fit changes.
  const glideToFit = useEffectEvent(() => fit(true))
  useEffect(() => {
    if (freshKeys.size > 0) glideToFit()
  }, [freshKeys])

  // Zoom in or out keeping the point under (clientX, clientY) still
  function zoomAt(clientX, clientY, nextZoom) {
    const box = viewportRef.current.getBoundingClientRect()
    const v = view.current
    const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom))
    const pointX = clientX - box.left - box.width / 2
    const pointY = clientY - box.top - box.height / 2
    const worldX = (pointX - v.x) / v.zoom
    const worldY = (pointY - v.y) / v.zoom
    v.zoom = zoom
    v.x = pointX - worldX * zoom
    v.y = pointY - worldY * zoom
    clamp()
    apply()
  }

  function zoomBy(factor) {
    const box = viewportRef.current.getBoundingClientRect()
    zoomAt(box.left + box.width / 2, box.top + box.height / 2, view.current.zoom * factor)
  }

  // Which plot is under a point on the screen
  function plotAt(clientX, clientY) {
    const box = viewportRef.current.getBoundingClientRect()
    const v = view.current
    const worldX = (clientX - box.left - box.width / 2 - v.x) / v.zoom
    const worldY = (clientY - box.top - box.height / 2 - v.y) / v.zoom
    return toGrid(worldX, worldY)
  }

  // Ctrl + mouse wheel (or a trackpad pinch) zooms. A plain wheel still
  // scrolls the page, so the island never traps you.
  useEffect(() => {
    const viewport = viewportRef.current
    function onWheel(event) {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      zoomAt(event.clientX, event.clientY, view.current.zoom * Math.exp(-event.deltaY * 0.0025))
    }
    viewport.addEventListener('wheel', onWheel, { passive: false })
    return () => viewport.removeEventListener('wheel', onWheel)
  })

  // ---------- Dragging with a mouse or finger, pinching with two fingers ----------

  function onPointerDown(event) {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.current.size === 1) {
      drag.current = {
        startX: event.clientX,
        startY: event.clientY,
        viewX: view.current.x,
        viewY: view.current.y,
        moved: false,
        pointerId: event.pointerId,
      }
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      pinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.current.zoom }
      if (drag.current) drag.current.moved = true
    }
  }

  function onPointerMove(event) {
    if (placing && pointers.current.size === 0) {
      const plot = plotAt(event.clientX, event.clientY)
      if (!cursor || plot.x !== cursor.x || plot.y !== cursor.y) setCursor(plot)
    }
    if (!pointers.current.has(event.pointerId)) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })

    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()]
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, pinch.current.zoom * (distance / pinch.current.distance))
      return
    }

    const d = drag.current
    if (!d) return
    const dx = event.clientX - d.startX
    const dy = event.clientY - d.startY
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true
      setSelectedKey(null)
      viewportRef.current.setPointerCapture(d.pointerId)
      viewportRef.current.classList.add(styles.grabbing)
    }
    if (d.moved) {
      view.current.x = d.viewX + dx
      view.current.y = d.viewY + dy
      clamp()
      apply()
    }
  }

  function onPointerUp(event) {
    pointers.current.delete(event.pointerId)
    if (pointers.current.size < 2) pinch.current = null
    if (pointers.current.size === 0 && drag.current) {
      // A drag shouldn't also count as a click on whatever is underneath
      suppressClick.current = drag.current.moved
      drag.current = null
      viewportRef.current.classList.remove(styles.grabbing)
    }
  }

  // Clicks on the island (not on a tree): plant here, or close the info card
  function onClick(event) {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    if (placing) {
      const plot = plotAt(event.clientX, event.clientY)
      if (isFree(plot.x, plot.y)) onPlace(plot.x, plot.y)
      else setCursor(plot)
      return
    }
    setSelectedKey(null)
  }

  // ---------- Keyboard ----------

  function onKeyDown(event) {
    const step = ARROW_STEPS[event.key]
    if (placing) {
      if (step) {
        event.preventDefault()
        const from = cursor ?? { x: 0, y: 0 }
        const next = { x: from.x + step.x, y: from.y + step.y }
        if (landKeys.has(cellKey(next.x, next.y))) setCursor(next)
      } else if ((event.key === 'Enter' || event.key === ' ') && cursor) {
        event.preventDefault()
        if (isFree(cursor.x, cursor.y)) onPlace(cursor.x, cursor.y)
      } else if (event.key === 'Escape') {
        onCancelPlacing()
      }
      return
    }
    const pan = PAN_STEPS[event.key]
    if (pan) {
      event.preventDefault()
      view.current.x += pan.x
      view.current.y += pan.y
      clamp()
      apply()
    } else if (event.key === '+' || event.key === '=') {
      zoomBy(1.2)
    } else if (event.key === '-') {
      zoomBy(1 / 1.2)
    } else if (event.key === 'Escape') {
      setSelectedKey(null)
    }
  }

  // While planting, move keyboard focus to the island so arrow keys work
  useEffect(() => {
    if (placing) viewportRef.current.focus({ preventScroll: true })
  }, [placing])

  const cursorFree = cursor && isFree(cursor.x, cursor.y)
  const selected = items.find((item) => item.key === selectedKey)

  return (
    <div className={styles.frame}>
      <div
        ref={viewportRef}
        className={`${styles.viewport} ${placing ? styles.placing : ''}`}
        tabIndex={0}
        role="application"
        aria-roledescription="garden island"
        aria-label={
          placing
            ? 'Choose where to plant. Use the arrow keys to move, Enter to plant here, Escape to cancel.'
            : 'Your garden island. Drag or use the arrow keys to look around, plus and minus to zoom.'
        }
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => placing && pointers.current.size === 0 && setPointerPlot(null)}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        <div className={styles.sky} aria-hidden="true" />

        <div ref={worldRef} className={styles.world}>
          <IslandGround cells={cells} freshKeys={freshKeys} />
          {placing && (
            <PlantingSpots cells={cells} takenKeys={takenKeys} cursor={cursor} />
          )}
          <Decorations cells={cells} takenKeys={takenKeys} freshKeys={freshKeys} />
          <Planted
            items={items}
            plantedKey={plantedKey}
            selectedKey={selectedKey}
            onSelect={setSelectedKey}
            placing={Boolean(placing)}
          />
          {placing && cursorFree && <Ghost item={placing} x={cursor.x} y={cursor.y} />}
          {selected && <InfoCard item={selected} onClose={() => setSelectedKey(null)} />}
        </div>

        <FallingPetals count={10} />
      </div>

      <div className={styles.controls}>
        <button type="button" onClick={() => zoomBy(1.25)} aria-label="Zoom in">
          <Icon name="plus" size={20} />
        </button>
        <button type="button" onClick={() => zoomBy(1 / 1.25)} aria-label="Zoom out">
          <Icon name="minus" size={20} />
        </button>
        <button type="button" onClick={() => fit(true)} aria-label="Show the whole island">
          <Icon name="fit" size={20} />
        </button>
      </div>

      <p className="visually-hidden" aria-live="polite">
        {placing && cursor
          ? cursorFree
            ? 'Free plot. Press Enter to plant here.'
            : 'This plot is taken.'
          : ''}
      </p>
    </div>
  )
}

// ---------- The layers of the island ----------

// Glowing diamonds on every free plot while choosing where to plant
function PlantingSpots({ cells, takenKeys, cursor }) {
  return (
    <svg className={styles.spots} aria-hidden="true" overflow="visible" width="1" height="1">
      {cells
        .filter(({ x, y }) => !takenKeys.has(cellKey(x, y)))
        .map(({ x, y }) => {
          const { left, top } = toScreen(x, y)
          const isCursor = cursor && cursor.x === x && cursor.y === y
          const w = TILE_W / 2 - 8
          const h = TILE_H / 2 - 4
          return (
            <path
              key={cellKey(x, y)}
              className={isCursor ? styles.spotActive : styles.spot}
              d={`M${left} ${top - h}L${left + w} ${top}L${left} ${top + h}L${left - w} ${top}Z`}
            />
          )
        })}
    </svg>
  )
}

const Decorations = memo(function Decorations({ cells, takenKeys, freshKeys }) {
  return cells.map(({ x, y }) => {
    const key = cellKey(x, y)
    if (takenKeys.has(key)) return null // the tree's own grassy mound covers this plot
    const decoration = decorationFor(x, y)
    if (!decoration) return null
    const { left, top } = toScreen(x, y)
    const width = decoration.width * decoration.scale
    return (
      <img
        key={key}
        className={`${styles.decoration} ${freshKeys.has(key) ? styles.popIn : ''}`}
        src={decoration.src}
        alt=""
        draggable="false"
        style={{
          left: left + decoration.shiftLeft,
          top: top + decoration.shiftTop,
          width,
          zIndex: decoration.flat ? 1 : 1000 + depth(x, y) - 5,
          transform: `translate(-50%, ${decoration.flat ? '-50%' : '-88%'}) scaleX(${decoration.flip ? -1 : 1})`,
        }}
      />
    )
  })
})

const Planted = memo(function Planted({ items, plantedKey, selectedKey, onSelect, placing }) {
  return items.map((item) => {
    const { left, top } = toScreen(item.x, item.y)
    const isNew = item.key === plantedKey
    return (
      <button
        key={item.key}
        type="button"
        className={[
          styles.item,
          isNew && styles.justPlanted,
          item.key === selectedKey && styles.selected,
          placing && styles.faded,
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ left, top, zIndex: 1000 + depth(item.x, item.y) }}
        onClick={(event) => {
          event.stopPropagation()
          onSelect(item.key === selectedKey ? null : item.key)
        }}
        tabIndex={placing ? -1 : 0}
        aria-label={item.label}
      >
        <ItemPicture item={item} />
        {isNew && <PetalBurst />}
      </button>
    )
  })
})

// A tree (swaying gently) or a garden reward, standing on its plot
function ItemPicture({ item }) {
  if (item.kind === 'tree') {
    const drawing = treeDrawing(item.tree.tree_seed, item.tree.planned_minutes)
    const width = TREE_WIDTH * drawing.scale
    return (
      <span
        className={styles.sway}
        style={{ '--sway-time': `${drawing.swayTime}s`, '--sway-delay': `${-drawing.swayDelay}s` }}
      >
        <img
          src={drawing.src}
          width={Math.round(width)}
          height={Math.round(width * 0.762)}
          alt=""
          draggable="false"
          style={{ transform: `scaleX(${drawing.flipped ? -1 : 1})` }}
        />
      </span>
    )
  }
  return (
    <span className={styles.rewardPicture}>
      {item.reward.id === 'lantern' && <span className={styles.glow} aria-hidden="true" />}
      <img
        src={GARDEN_ART[item.reward.id]}
        width={REWARD_WIDTH}
        height={artHeight(REWARD_WIDTH)}
        alt=""
        draggable="false"
      />
    </span>
  )
}

// A see-through preview of the thing being planted, on the plot under the cursor
function Ghost({ item, x, y }) {
  const { left, top } = toScreen(x, y)
  return (
    <span className={`${styles.item} ${styles.ghost}`} style={{ left, top, zIndex: 1000 + depth(x, y) + 1 }}>
      <ItemPicture item={item} />
    </span>
  )
}

// The little card that opens when you tap a tree or a garden reward
function InfoCard({ item, onClose }) {
  const { left, top } = toScreen(item.x, item.y)
  return (
    <div
      className={styles.info}
      style={{ left, top: top - (item.kind === 'tree' ? 120 : 112), zIndex: 100000 }}
      role="dialog"
      aria-label={item.title}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <p className={styles.infoTitle}>{item.title}</p>
      <p>{item.details}</p>
      <button type="button" className={styles.infoClose} onClick={onClose} aria-label="Close">
        <Icon name="close" size={14} />
      </button>
    </div>
  )
}

export default GardenIsland
