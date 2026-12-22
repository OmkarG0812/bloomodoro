import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import FallingPetals from '../components/FallingPetals.jsx'
import Icon from '../components/Icon.jsx'
import { play } from '../sound/sound.js'
import Butterflies from './Butterflies.jsx'
import { ARROW_STEPS, autoSpot, cellKey, islandBounds, toGrid, toScreen } from './island.js'
import IslandGround from './IslandGround.jsx'
import { Decorations, Ghost, InfoCard, LiftedItem, Planted, PlantingSpots, Shadows } from './IslandLayers.jsx'
import { motionFor } from './rewardMotion.js'
import styles from './GardenIsland.module.css'

const MIN_ZOOM = 0.35
const MAX_ZOOM = 1.8
const HOLD_TIME = 380 // milliseconds to press and hold before a thing lifts up
const EDGE = 56 // carrying something this close to an edge scrolls the view

// Arrow keys look around: the island moves the other way
const PAN_STEPS = {
  ArrowUp: { x: 0, y: 70 },
  ArrowDown: { x: 0, y: -70 },
  ArrowLeft: { x: 70, y: 0 },
  ArrowRight: { x: -70, y: 0 },
}

// Bounces for a tapped or dropped picture, played with the Web Animations
// API so the same one can play again and again without re-drawing anything.
// scale "1.08 0.9" squashes it (wider, shorter) from its base.
const WIGGLE = [
  { scale: '1 1' },
  { scale: '1.07 0.92' },
  { scale: '0.96 1.06' },
  { scale: '1.02 0.98' },
  { scale: '1 1' },
]
const HOP = [
  { translate: '0 0', scale: '1 1' },
  { translate: '0 0', scale: '1.08 0.9', offset: 0.15 },
  { translate: '0 -16px', scale: '0.95 1.06', offset: 0.4 },
  { translate: '0 0', scale: '1.06 0.93', offset: 0.65 },
  { translate: '0 0', scale: '1 1' },
]
const LAND = [
  { translate: '0 -22px', scale: '0.96 1.05' },
  { translate: '0 0', scale: '1.1 0.88', offset: 0.45 },
  { translate: '0 0', scale: '0.97 1.04', offset: 0.7 },
  { translate: '0 0', scale: '1 1' },
]
// A hard swing that dies away, added on top of a part's gentle sway
const RING = ['0deg', '14deg', '-11deg', '8deg', '-5deg', '2deg', '0deg'].map((rotate) => ({ rotate }))

function prefersStillness() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// The garden island: a painted island you can drag around and zoom, with
// every tree and garden reward standing on its own plot.
//
// cells        the island's plots
// items        planted things: { key, kind, x, y, tree | reward, label, movable }
// placing      a new thing from the tray being planted (or null)
// moving       a planted thing being moved with its Move button (or null)
// onPlace      (x, y): plant `placing` on that free plot
// onMove       (key, x, y): move a planted thing there, swapping if it's taken
// onStartMove  (key): the Move button on a thing's card was pressed
// onCancel     stop planting or moving
// freshKeys    plots that just appeared, so they can rise into view
// plantedKey   the thing that was just planted, so it can grow in
function GardenIsland({ cells, items, placing, moving, onPlace, onMove, onStartMove, onCancel, freshKeys, plantedKey }) {
  const viewportRef = useRef(null)
  const worldRef = useRef(null)
  const liftedRef = useRef(null)

  // Where we're looking. Kept in a ref, not state: moving the island
  // changes one CSS transform instead of re-drawing hundreds of pictures.
  const view = useRef({ x: 0, y: 0, zoom: 1 })
  const drag = useRef(null) // the finger or mouse button that's down
  const pointers = useRef(new Map())
  const pinch = useRef(null)
  const holdTimer = useRef(null)
  const suppressClick = useRef(false)

  const [selectedKey, setSelectedKey] = useState(null)
  // The plot under the mouse (or moved to with the keyboard) while choosing.
  // It remembers which thing it was for, so a new thing starts fresh.
  const [pointerPlot, setPointerPlot] = useState(null)
  // Something picked up with press-and-hold: { key, target } where target
  // is the plot it's over right now
  const [lifted, setLifted] = useState(null)
  // Petal puffs: { keys, n, land }. n changes to play them again; land
  // means those things were just put down, so they bounce too.
  const [bursts, setBursts] = useState({ keys: [], n: 0, land: false })

  // Worked out again only when the island or its contents change
  const takenKeys = useMemo(() => new Set(items.map((item) => cellKey(item.x, item.y))), [items])
  const landKeys = useMemo(() => new Set(cells.map((cell) => cellKey(cell.x, cell.y))), [cells])
  const standingOn = useMemo(() => new Map(items.map((item) => [cellKey(item.x, item.y), item])), [items])
  const bounds = useMemo(() => islandBounds(cells), [cells])

  // What's being put down somewhere, and how:
  //   'plant'  a new tree or reward from the tray, onto a free plot
  //   'move'   something already on the island (Move button, or carried),
  //            onto any other plot: if that plot is taken, the two swap
  const liftedItem = lifted && items.find((item) => item.key === lifted.key)
  const travelling = placing ?? moving ?? liftedItem ?? null
  const mode = placing ? 'plant' : travelling ? 'move' : null
  const home = mode === 'move' ? travelling : null // the plot it stands on now
  const homeKey = home && cellKey(home.x, home.y)

  // Until the student points somewhere, a new thing gets a good free plot
  // near the middle, and a moved thing starts where it stands
  const suggested = useMemo(() => {
    if (placing) return autoSpot(cells, takenKeys)
    return moving ? { x: moving.x, y: moving.y } : null
  }, [placing, moving, cells, takenKeys])
  const cursor = lifted
    ? lifted.target
    : travelling && pointerPlot?.for === travelling.key
      ? pointerPlot
      : suggested

  function canPut(plot) {
    const key = plot && cellKey(plot.x, plot.y)
    if (!key || !landKeys.has(key)) return false
    return mode === 'plant' ? !takenKeys.has(key) : key !== homeKey
  }

  const target = cursor && landKeys.has(cellKey(cursor.x, cursor.y)) ? cursor : null
  const underTarget = mode === 'move' && target ? standingOn.get(cellKey(target.x, target.y)) : null
  const swapWith = underTarget && underTarget.key !== travelling.key ? underTarget : null

  const spots = useMemo(() => {
    if (!mode) return []
    return cells.filter((cell) => !takenKeys.has(cellKey(cell.x, cell.y)) || cellKey(cell.x, cell.y) === homeKey)
  }, [mode, cells, takenKeys, homeKey])

  function setCursor(plot) {
    setPointerPlot(plot && travelling ? { ...plot, for: travelling.key } : null)
  }

  // Put the thing being planted or moved down on a plot
  function put(plot) {
    if (mode === 'plant') {
      onPlace(plot.x, plot.y)
      return
    }
    const other = standingOn.get(cellKey(plot.x, plot.y))
    onMove(travelling.key, plot.x, plot.y)
    play(other ? 'swap' : 'drop')
    setBursts({ keys: other ? [travelling.key, other.key] : [travelling.key], n: bursts.n + 1, land: true })
  }

  // Things that were just put down drop onto their plot with a bounce.
  // This runs after React has moved them, so it bounces them in their new place.
  useEffect(() => {
    if (!bursts.land || prefersStillness()) return
    for (const key of bursts.keys) {
      const picture = worldRef.current.querySelector(`[data-key="${CSS.escape(key)}"] [data-wiggle]`)
      picture?.animate(LAND, { duration: 700, easing: 'ease-out' })
    }
  }, [bursts])

  // Tapping a tree or reward: it reacts in its own way and makes its sound
  function poke(item, element) {
    const motion = item.kind === 'tree' ? {} : motionFor(item.reward.id)
    play(item.kind === 'tree' ? 'rustle' : (motion.sound ?? 'ting'))
    setBursts({ keys: [item.key], n: bursts.n + 1, land: false })
    if (prefersStillness()) return
    const picture = element.querySelector('[data-wiggle]')
    if (motion.poke === 'ring') {
      // 'add' puts the hard swing on top of the gentle one already running
      element.querySelector('[data-part]')?.animate(RING, { duration: 2400, easing: 'ease-out', composite: 'add' })
    }
    picture?.animate(motion.poke === 'hop' ? HOP : WIGGLE, { duration: 650, easing: 'ease-out' })
  }

  // ---------- Looking around ----------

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

  // The point on the island (in island pixels) under a point on the screen
  function toWorld(clientX, clientY) {
    const box = viewportRef.current.getBoundingClientRect()
    const v = view.current
    return {
      x: (clientX - box.left - box.width / 2 - v.x) / v.zoom,
      y: (clientY - box.top - box.height / 2 - v.y) / v.zoom,
    }
  }

  // Which plot is under a point on the screen
  function plotAt(clientX, clientY) {
    const point = toWorld(clientX, clientY)
    return toGrid(point.x, point.y)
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

  // ---------- Carrying things: press and hold, then drag ----------

  function stopHolding() {
    clearTimeout(holdTimer.current)
  }

  // Held long enough without moving: the thing lifts up and follows the finger
  function startLift(key) {
    const d = drag.current
    const item = items.find((one) => one.key === key)
    if (!d || d.moved || !item?.movable) return
    const finger = toWorld(d.x, d.y)
    const base = toScreen(item.x, item.y)
    d.lift = {
      key,
      grab: { x: finger.x - base.left, y: finger.y - base.top }, // where on it you grabbed
      target: { x: item.x, y: item.y },
      lean: 0,
      lastX: d.x,
    }
    d.moved = true // so letting go isn't also a tap
    viewportRef.current.setPointerCapture(d.pointerId)
    viewportRef.current.classList.add(styles.carrying)
    setSelectedKey(null)
    setLifted({ key, target: d.lift.target })
    play('lift')
    navigator.vibrate?.(12)
    d.lift.frame = requestAnimationFrame(everyFrame)
  }

  // Puts the carried picture under the finger. Moved through its ref, not
  // React, so it keeps up with the finger.
  function positionLift() {
    const d = drag.current
    const element = liftedRef.current
    if (!d?.lift) return null
    const finger = toWorld(d.x, d.y)
    const base = { x: finger.x - d.lift.grab.x, y: finger.y - d.lift.grab.y }
    if (element) {
      element.style.transform = `translate(${base.x}px, ${base.y}px)`
      element.style.setProperty('--lean', `${d.lift.lean.toFixed(1)}deg`)
    }
    return base
  }

  useLayoutEffect(() => {
    if (lifted) positionLift()
  })

  function moveLift() {
    const lift = drag.current.lift
    // Lean into the movement, like carrying a pot plant quickly
    const speed = drag.current.x - lift.lastX
    lift.lastX = drag.current.x
    lift.lean = Math.max(-14, Math.min(14, lift.lean * 0.7 + speed * 0.5))
    const base = positionLift()
    const plot = toGrid(base.x, base.y)
    if (plot.x !== lift.target.x || plot.y !== lift.target.y) {
      lift.target = plot
      setLifted({ key: lift.key, target: plot })
    }
  }

  // While carrying: straighten up when the finger stops, and scroll the
  // view when the finger is near an edge
  function everyFrame() {
    const d = drag.current
    if (!d?.lift) return
    const box = viewportRef.current.getBoundingClientRect()
    const push = (distance) => (distance < EDGE ? ((EDGE - distance) / EDGE) * 10 : 0)
    const dx = push(d.x - box.left) - push(box.right - d.x)
    const dy = push(d.y - box.top) - push(box.bottom - d.y)
    d.lift.lean *= 0.88
    if (dx || dy) {
      view.current.x += dx
      view.current.y += dy
      clamp()
      apply()
      moveLift()
    } else {
      positionLift()
    }
    d.lift.frame = requestAnimationFrame(everyFrame)
  }

  // drop: put it on the plot underneath; otherwise it goes back home
  function endLift(drop) {
    const lift = drag.current?.lift
    if (!lift) return
    cancelAnimationFrame(lift.frame)
    drag.current.lift = null
    viewportRef.current.classList.remove(styles.carrying)
    setLifted(null)
    if (drop && canPut(lift.target)) {
      put(lift.target)
    } else {
      play('drop')
      setBursts({ keys: [lift.key], n: bursts.n + 1, land: true })
    }
  }

  useEffect(
    () => () => {
      clearTimeout(holdTimer.current)
      if (drag.current?.lift) cancelAnimationFrame(drag.current.lift.frame)
    },
    [],
  )

  // ---------- Dragging with a mouse or finger, pinching with two fingers ----------

  function onPointerDown(event) {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.current.size === 1) {
      drag.current = {
        startX: event.clientX,
        startY: event.clientY,
        x: event.clientX,
        y: event.clientY,
        viewX: view.current.x,
        viewY: view.current.y,
        moved: false,
        pointerId: event.pointerId,
      }
      // Holding still on a tree or reward picks it up
      const itemElement = !mode && event.button === 0 && event.target.closest?.('[data-key]')
      if (itemElement) {
        const key = itemElement.dataset.key
        holdTimer.current = setTimeout(() => startLift(key), HOLD_TIME)
      }
    } else if (pointers.current.size === 2) {
      stopHolding()
      endLift(false)
      const [a, b] = [...pointers.current.values()]
      pinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.current.zoom }
      if (drag.current) drag.current.moved = true
    }
  }

  function onPointerMove(event) {
    // A mouse moving over the island (no button down) while choosing a plot.
    // Planted things let the pointer through, so it's always the plot on the
    // ground that's chosen, even one hidden behind a big tree.
    if (travelling && !lifted && pointers.current.size === 0) {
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
    d.x = event.clientX
    d.y = event.clientY
    if (d.lift) {
      moveLift()
      return
    }
    const dx = event.clientX - d.startX
    const dy = event.clientY - d.startY
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      stopHolding()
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
    stopHolding()
    if (pointers.current.size === 0 && drag.current) {
      endLift(event.type === 'pointerup')
      // A drag shouldn't also count as a click on whatever is underneath
      suppressClick.current = drag.current.moved
      drag.current = null
      viewportRef.current.classList.remove(styles.grabbing)
    }
  }

  function onPointerLeave() {
    if (lifted) return
    stopHolding()
    if (travelling && pointers.current.size === 0) setPointerPlot(null)
  }

  // All clicks on the island land here (trees and rewards are found by
  // their data-key), so the long list of pictures never needs re-drawing
  function onClick(event) {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    if (mode) {
      const plot = plotAt(event.clientX, event.clientY)
      if (canPut(plot)) put(plot)
      else setCursor(plot)
      return
    }
    const itemElement = event.target.closest?.('[data-key]')
    if (itemElement) {
      const item = items.find((one) => one.key === itemElement.dataset.key)
      if (!item) return
      poke(item, itemElement)
      setSelectedKey(item.key === selectedKey ? null : item.key)
      return
    }
    setSelectedKey(null)
  }

  // ---------- Keyboard ----------

  function onKeyDown(event) {
    if (event.key === 'Escape') {
      if (lifted) endLift(false)
      else if (mode) onCancel()
      else setSelectedKey(null)
      return
    }
    const step = ARROW_STEPS[event.key]
    if (mode) {
      if (lifted) return
      if (step) {
        event.preventDefault()
        const from = cursor ?? { x: 0, y: 0 }
        const next = { x: from.x + step.x, y: from.y + step.y }
        if (landKeys.has(cellKey(next.x, next.y))) setCursor(next)
      } else if ((event.key === 'Enter' || event.key === ' ') && cursor) {
        event.preventDefault()
        if (canPut(cursor)) put(cursor)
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
    }
  }

  // While choosing a plot, move keyboard focus to the island so arrow keys work
  const choosingKey = (placing ?? moving)?.key
  useEffect(() => {
    if (choosingKey) viewportRef.current.focus({ preventScroll: true })
  }, [choosingKey])

  // What a screen reader hears about the plot being pointed at
  function cursorNews() {
    if (!travelling || lifted || !target) return ''
    const key = cellKey(target.x, target.y)
    if (mode === 'plant') return takenKeys.has(key) ? 'This plot is taken.' : 'Free plot. Press Enter to plant here.'
    if (key === homeKey) return 'This is where it stands now.'
    if (swapWith) return `Press Enter to swap places with: ${swapWith.label}.`
    return 'Free plot. Press Enter to move it here.'
  }

  const selected = items.find((item) => item.key === selectedKey)
  const label = {
    plant: 'Choose where to plant. Use the arrow keys to move, Enter to plant here, Escape to cancel.',
    move: 'Choose where to move it. Use the arrow keys to move, Enter to put it here, Escape to cancel.',
  }[mode]

  return (
    <div className={styles.frame}>
      <div
        ref={viewportRef}
        className={`${styles.viewport} ${mode ? styles.choosing : ''}`}
        tabIndex={0}
        role="application"
        aria-roledescription="garden island"
        aria-label={
          label ??
          'Your garden island. Drag or use the arrow keys to look around, plus and minus to zoom. Open a tree or reward to move it.'
        }
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerLeave}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onContextMenu={(event) => {
          // a long press on a phone would otherwise open a menu
          if (lifted || event.target.closest?.('[data-key]')) event.preventDefault()
        }}
      >
        <div className={styles.sky} aria-hidden="true" />

        <div ref={worldRef} className={styles.world}>
          <IslandGround cells={cells} freshKeys={freshKeys} />
          <Decorations cells={cells} takenKeys={takenKeys} freshKeys={freshKeys} />
          <Shadows items={items} hiddenKey={home?.key} />
          {mode && <PlantingSpots spots={spots} target={target} homeKey={homeKey} />}
          <Planted
            items={items}
            plantedKey={plantedKey}
            selectedKey={selectedKey}
            mode={mode}
            awayKey={home?.key}
            swapKey={swapWith?.key}
            bursts={bursts}
          />
          {travelling && !lifted && canPut(target) && <Ghost item={travelling} x={target.x} y={target.y} />}
          {swapWith && <Ghost item={swapWith} x={home.x} y={home.y} />}
          {liftedItem && <LiftedItem item={liftedItem} ref={liftedRef} />}
          {selected && (
            <InfoCard
              item={selected}
              onClose={() => setSelectedKey(null)}
              onMove={() => {
                setSelectedKey(null)
                onStartMove(selected.key)
              }}
            />
          )}
          {!prefersStillness() && <Butterflies cells={cells} />}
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
        {cursorNews()}
      </p>
    </div>
  )
}

export default GardenIsland
