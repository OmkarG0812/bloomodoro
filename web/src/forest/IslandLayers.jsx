import { memo } from 'react'
import Icon from '../components/Icon.jsx'
import PetalBurst from '../components/PetalBurst.jsx'
import { cellKey, depth, TILE_H, TILE_W, toScreen } from './island.js'
import { decorationFor } from './islandDecor.js'
import ItemPicture from './ItemPicture.jsx'
import { pictureOf } from './pictures.js'
import styles from './GardenIsland.module.css'

// The layers drawn on top of the island's ground, from the bottom up.
// Each plot's (left, top) from toScreen() is the middle of that plot.

// A gust of wind blows across the island from left to right, reaching each
// thing a little later the further right it stands
function gustDelay(left) {
  return `${(left / 420).toFixed(2)}s`
}

// Grass, flowers and stones on the plots nobody has planted yet
export const Decorations = memo(function Decorations({ cells, takenKeys, freshKeys }) {
  return cells.map(({ x, y }) => {
    const key = cellKey(x, y)
    if (takenKeys.has(key)) return null // the tree's own grassy mound covers this plot
    const decoration = decorationFor(x, y)
    if (!decoration) return null
    const { left, top } = toScreen(x, y)
    const className = [
      styles.decoration,
      decoration.sways && styles.breeze,
      freshKeys.has(key) && styles.popIn,
    ]
    return (
      <img
        key={key}
        className={className.filter(Boolean).join(' ')}
        src={decoration.src}
        alt=""
        draggable="false"
        style={{
          left: left + decoration.shiftLeft,
          top: top + decoration.shiftTop,
          width: decoration.width * decoration.scale,
          zIndex: decoration.flat ? 1 : 1000 + depth(x, y) - 5,
          // turned from its base point, so it can bend in the wind from there
          transform: `scaleX(${decoration.flip ? -1 : 1}) translate(-50%, ${decoration.flat ? '-50%' : '-88%'})`,
          '--gust-delay': gustDelay(left),
        }}
      />
    )
  })
})

// Soft shadows on the grass. The sun is behind your left shoulder, so each
// shadow is the picture squashed flat and leaning away to the right.
export const Shadows = memo(function Shadows({ items, hiddenKey }) {
  return items.map((item) => {
    const { left, top } = toScreen(item.x, item.y)
    const picture = pictureOf(item)
    return (
      <span
        key={item.key}
        className={`${styles.shadow} ${item.key === hiddenKey ? styles.away : ''}`}
        style={{ left, top, '--width': `${picture.width}px` }}
        aria-hidden="true"
      >
        <img
          className={styles.castShadow}
          src={picture.src}
          width={picture.width}
          height={picture.height}
          alt=""
          draggable="false"
          style={{ '--flip': picture.flipped ? -1 : 1 }}
        />
      </span>
    )
  })
})

// Glowing diamonds on the plots you can choose. target: the plot being
// pointed at. home: where the thing being moved stands now.
export function PlantingSpots({ spots, target, homeKey }) {
  const targetKey = target && cellKey(target.x, target.y)
  const shown = target && !spots.some((cell) => cellKey(cell.x, cell.y) === targetKey) ? [...spots, target] : spots
  return (
    <svg className={styles.spots} aria-hidden="true" overflow="visible" width="1" height="1">
      {shown.map(({ x, y }) => {
        const key = cellKey(x, y)
        const { left, top } = toScreen(x, y)
        const w = TILE_W / 2 - 8
        const h = TILE_H / 2 - 4
        const className = key === targetKey ? styles.spotActive : key === homeKey ? styles.spotHome : styles.spot
        return (
          <path key={key} className={className} d={`M${left} ${top - h}L${left + w} ${top}L${left} ${top + h}L${left - w} ${top}Z`} />
        )
      })}
    </svg>
  )
}

// The trees and rewards. Clicks are handled by the island itself (it reads
// data-key), so this list only re-draws when what it shows changes.
//
// mode     'plant' or 'move' while choosing a plot, otherwise null
// awayKey  the thing being moved: it fades while it's away from its plot
// swapKey  the thing it would swap places with
// bursts   { keys, n }: things that throw a puff of petals (n restarts it)
export const Planted = memo(function Planted({ items, plantedKey, selectedKey, mode, awayKey, swapKey, bursts }) {
  return items.map((item) => {
    const { left, top } = toScreen(item.x, item.y)
    const className = [
      styles.item,
      item.key === plantedKey && styles.justPlanted,
      item.key === selectedKey && styles.selected,
      mode && styles.clickThrough,
      mode === 'plant' && styles.faded,
      item.key === awayKey && styles.away,
      item.key === swapKey && styles.swapping,
    ]
    const burst = item.key === plantedKey || bursts.keys.includes(item.key)
    return (
      <button
        key={item.key}
        type="button"
        className={className.filter(Boolean).join(' ')}
        data-key={item.key}
        style={{ left, top, zIndex: 1000 + depth(item.x, item.y), '--gust-delay': gustDelay(left) }}
        tabIndex={mode ? -1 : 0}
        aria-label={item.label}
      >
        <ItemPicture item={item} />
        {burst && (
          <span className={styles.burstSpot}>
            <PetalBurst key={bursts.n} />
          </span>
        )}
      </button>
    )
  })
})

// A see-through preview of a thing standing on another plot
export function Ghost({ item, x, y }) {
  const { left, top } = toScreen(x, y)
  return (
    <span
      className={`${styles.item} ${styles.ghost}`}
      style={{ left, top, zIndex: 1000 + depth(x, y) + 1, '--gust-delay': gustDelay(left) }}
    >
      <ItemPicture item={item} />
    </span>
  )
}

// The thing you're carrying when you press, hold and drag it. GardenIsland
// moves it straight through the ref (no re-drawing) as your finger moves.
export function LiftedItem({ item, ref }) {
  return (
    <span ref={ref} className={styles.lifted} aria-hidden="true">
      <span className={styles.liftShadow} />
      <span className={styles.liftPicture}>
        <span className={styles.lean}>
          <ItemPicture item={item} />
        </span>
      </span>
    </span>
  )
}

// The little card that opens when you tap a tree or a garden reward
export function InfoCard({ item, onClose, onMove }) {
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
      <button type="button" className={styles.infoMove} onClick={onMove} disabled={!item.movable}>
        <Icon name="move" size={16} />
        Move
      </button>
      <button type="button" className={styles.infoClose} onClick={onClose} aria-label="Close">
        <Icon name="close" size={14} />
      </button>
    </div>
  )
}
