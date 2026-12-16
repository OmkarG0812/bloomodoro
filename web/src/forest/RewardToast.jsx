import Icon from '../components/Icon.jsx'
import NewRewards from './NewRewards.jsx'
import styles from './RewardToast.module.css'

// A pop-up at the bottom of the screen for a newly earned garden reward.
// Shown by useRewardToast, which also hides it after a few seconds.
function RewardToast({ rewards, onClose }) {
  return (
    <div className={styles.toast} role="status">
      <NewRewards rewards={rewards} />
      <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
        <Icon name="close" size={16} />
      </button>
    </div>
  )
}

export default RewardToast
