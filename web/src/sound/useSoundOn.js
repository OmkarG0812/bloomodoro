import { useSyncExternalStore } from 'react'
import { isSoundOn, subscribe } from './sound.js'

// true or false, and every component using it re-draws when the student
// switches sound on or off anywhere in the app
function useSoundOn() {
  return useSyncExternalStore(subscribe, isSoundOn, () => true)
}

export default useSoundOn
