import { artHeight, GARDEN_ART } from './gardenArt.js'
import styles from './GardenRewards.module.css'
import { isUnlocked, REWARDS, rewardCount, rewardGoal, rewardProgress } from './rewards.js'

// Every garden reward: the ones already earned, and how close the student
// is to the rest. `stats` comes from gardenStats() in rewards.js.
// unlockAll: an admin account, which has every reward.
function GardenRewards({ stats, unlockAll = false }) {
  const has = (reward) => unlockAll || isUnlocked(reward, stats)
  const earned = REWARDS.filter(has).length

  return (
    <section className={styles.rewards} aria-labelledby="rewards-title">
      <div className={styles.heading}>
        <h2 id="rewards-title">Garden rewards</h2>
        <p>
          {earned} of {REWARDS.length} in your garden. Reach a goal and a new piece appears among
          your trees.
        </p>
      </div>

      <ul className={styles.grid}>
        {REWARDS.map((reward) => {
          const unlocked = has(reward)
          const percent = Math.round(rewardProgress(reward, stats) * 100)

          return (
            <li key={reward.id} className={`${styles.card} ${unlocked ? '' : styles.locked}`}>
              <img
                className={styles.art}
                src={GARDEN_ART[reward.id]}
                width="150"
                height={artHeight(150)}
                alt=""
                draggable="false"
              />
              <h3 className={styles.name}>{reward.name}</h3>

              {unlocked ? (
                <p className={styles.earned}>In your garden</p>
              ) : (
                <>
                  <p className={styles.goal}>{rewardGoal(reward)}</p>
                  <div
                    className={styles.bar}
                    role="progressbar"
                    aria-label={`${reward.name} progress`}
                    aria-valuemin="0"
                    aria-valuemax="100"
                    aria-valuenow={percent}
                  >
                    <span style={{ width: `${percent}%` }} />
                  </div>
                  <p className={styles.count}>{rewardCount(reward, stats)}</p>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default GardenRewards
