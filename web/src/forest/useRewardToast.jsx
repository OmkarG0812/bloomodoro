import { useEffect, useState } from 'react'
import { play } from '../sound/sound.js'
import RewardToast from './RewardToast.jsx'

// const [toast, showRewards] = useRewardToast()
// Put {toast} anywhere in the page, then call showRewards(list) after the
// student does something. An empty list shows nothing.
function useRewardToast() {
  const [rewards, setRewards] = useState(null)

  useEffect(() => {
    if (!rewards) return
    play('reward')
    const timeout = setTimeout(() => setRewards(null), 6000)
    return () => clearTimeout(timeout)
  }, [rewards])

  function showRewards(list) {
    if (list.length > 0) setRewards(list)
  }

  const toast = rewards ? <RewardToast rewards={rewards} onClose={() => setRewards(null)} /> : null
  return [toast, showRewards]
}

export default useRewardToast
