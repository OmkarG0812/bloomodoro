import { artHeight, GARDEN_ART } from './gardenArt.js'
import styles from './NewRewards.module.css'

// "New in your garden: Koi pond", with the picture.
// Used on the focus screen and inside the reward pop-up.
function NewRewards({ rewards }) {
  return (
    <div className={styles.card}>
      {rewards.map((reward) => (
        <div key={reward.id} className={styles.item}>
          <img
            src={GARDEN_ART[reward.id]}
            width="110"
            height={artHeight(110)}
            alt=""
            draggable="false"
          />
          <p>
            <strong>New in your garden:</strong> {reward.name}
          </p>
        </div>
      ))}
    </div>
  )
}

export default NewRewards
