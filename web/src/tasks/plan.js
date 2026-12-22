import { addDays, localDateString } from '../lib/dates.js'

// Dates are "YYYY-MM-DD" strings in the student's own time zone. Strings in
// that shape sort in date order, so they can be compared with < and >.

// "2026-12-25" -> a Date at local midnight of that day
export function parseDay(text) {
  const [year, month, day] = text.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function dayAfter(day) {
  return localDateString(addDays(parseDay(day), 1))
}

// Sorts tasks into the sections of the Tasks page.
//   missed       from earlier days and not finished yet
//   today        due today
//   tomorrow     due tomorrow
//   later        [{ date, tasks }] for each day after tomorrow, in order
//   doneEarlier  finished tasks from earlier days, newest first
// tasks come from the database sorted by due date, then by when they were added.
export function planSections(tasks, today) {
  const tomorrow = dayAfter(today)
  const sections = { missed: [], today: [], tomorrow: [], later: [], doneEarlier: [] }
  const laterDays = new Map()

  for (const task of tasks) {
    if (task.due_date < today) {
      ;(task.done ? sections.doneEarlier : sections.missed).push(task)
    } else if (task.due_date === today) {
      sections.today.push(task)
    } else if (task.due_date === tomorrow) {
      sections.tomorrow.push(task)
    } else {
      laterDays.set(task.due_date, [...(laterDays.get(task.due_date) ?? []), task])
    }
  }

  sections.later = [...laterDays.keys()].sort().map((date) => ({ date, tasks: laterDays.get(date) }))
  sections.doneEarlier.sort((a, b) => b.due_date.localeCompare(a.due_date))
  return sections
}

// "Today", "Tomorrow", "Yesterday", or a short date like "Thu 25 Dec"
export function dayName(date, today) {
  if (date === today) return 'Today'
  if (date === dayAfter(today)) return 'Tomorrow'
  if (dayAfter(date) === today) return 'Yesterday'
  return parseDay(date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

// Keeps the list in the same order the database gives: by day, then by
// when each task was added
export function sortTasks(tasks) {
  return [...tasks].sort(
    (a, b) => a.due_date.localeCompare(b.due_date) || a.created_at.localeCompare(b.created_at),
  )
}
