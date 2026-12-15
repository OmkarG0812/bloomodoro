// The timer never counts down second by second. It remembers WHEN it started
// and works out the remaining time from the clock. That way it stays exact even
// if the browser slows down a background tab or the page is reloaded.
//
// timer = {
//   kind: 'focus' | 'break',
//   durationMs, startedAt,          // startedAt is a timestamp in ms
//   pausedAt: null | timestamp,     // set while paused
//   pausedTotalMs,                  // all earlier pauses added together
//   subject, plannedMinutes,
// }

export function createTimer(kind, minutes, subject = '', now = Date.now()) {
  return {
    kind,
    durationMs: minutes * 60 * 1000,
    plannedMinutes: minutes,
    subject: subject.trim(),
    startedAt: now,
    pausedAt: null,
    pausedTotalMs: 0,
  }
}

export function elapsedMs(timer, now = Date.now()) {
  const until = timer.pausedAt ?? now
  return Math.min(Math.max(until - timer.startedAt - timer.pausedTotalMs, 0), timer.durationMs)
}

export function remainingMs(timer, now = Date.now()) {
  return timer.durationMs - elapsedMs(timer, now)
}

export function progress(timer, now = Date.now()) {
  return elapsedMs(timer, now) / timer.durationMs
}

export function isFinished(timer, now = Date.now()) {
  return remainingMs(timer, now) <= 0
}

export function pause(timer, now = Date.now()) {
  if (timer.pausedAt) return timer
  return { ...timer, pausedAt: now }
}

export function resume(timer, now = Date.now()) {
  if (!timer.pausedAt) return timer
  return {
    ...timer,
    pausedAt: null,
    pausedTotalMs: timer.pausedTotalMs + (now - timer.pausedAt),
  }
}
