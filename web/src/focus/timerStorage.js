// The running timer is saved in the browser (localStorage), so a reload,
// a closed tab or a trip to another page doesn't lose the session.
const KEY = 'bloomodoro.timer'

export function loadTimer(userId) {
  try {
    const timer = JSON.parse(localStorage.getItem(KEY))
    // Ignore a timer left behind by someone else who used this browser
    return timer && timer.userId === userId ? timer : null
  } catch {
    return null
  }
}

export function saveTimer(timer) {
  try {
    localStorage.setItem(KEY, JSON.stringify(timer))
  } catch {
    // Storage can be full or blocked (private mode); the timer still works until reload
  }
}

export function clearTimer() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Nothing to clean up
  }
}
