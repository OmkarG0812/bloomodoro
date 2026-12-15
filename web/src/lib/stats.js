import { addDays, localDateString, startOfDay } from './dates.js'

// sessions: rows from focus_sessions with started_at, focused_seconds, completed

export function todayStats(sessions, now = new Date()) {
  const today = localDateString(now)
  const todays = sessions.filter(
    (session) => localDateString(new Date(session.started_at)) === today,
  )
  const seconds = todays.reduce((sum, session) => sum + session.focused_seconds, 0)

  return {
    minutes: Math.round(seconds / 60),
    sessions: todays.filter((session) => session.completed).length,
  }
}

// How many days in a row (ending today) the student finished at least one session.
// If they haven't studied yet today, yesterday's streak still counts: the day isn't over.
export function currentStreak(sessions, now = new Date()) {
  const studyDays = new Set(
    sessions
      .filter((session) => session.completed)
      .map((session) => localDateString(new Date(session.started_at))),
  )

  let day = startOfDay(now)
  if (!studyDays.has(localDateString(day))) day = addDays(day, -1)

  let streak = 0
  while (studyDays.has(localDateString(day))) {
    streak += 1
    day = addDays(day, -1)
  }
  return streak
}

// The longest run of days in a row the student ever finished a session.
// Rewards use this instead of the current streak, so a reward stays earned
// even after the streak breaks.
export function longestStreak(sessions) {
  const days = [
    ...new Set(
      sessions
        .filter((session) => session.completed)
        .map((session) => localDateString(new Date(session.started_at))),
    ),
  ].sort()

  let longest = 0
  let run = 0
  let previous = null
  for (const day of days) {
    // "YYYY-MM-DD" strings sort in date order, so we only need to check
    // whether this day comes right after the previous one
    const isNextDay = previous !== null && localDateString(addDays(parseDay(previous), 1)) === day
    run = isNextDay ? run + 1 : 1
    longest = Math.max(longest, run)
    previous = day
  }
  return longest
}

// "2026-12-15" → a Date at local midnight of that day
function parseDay(text) {
  const [year, month, day] = text.split('-').map(Number)
  return new Date(year, month - 1, day)
}
