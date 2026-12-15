// Every database call the app makes lives here, so pages never talk to
// Supabase directly. Each function throws if something goes wrong.
import { supabase } from './supabase.js'

function check({ data, error }) {
  if (error) throw error
  return data
}

// ---------- Focus sessions ----------

export async function saveSession({
  startedAt,
  endedAt,
  plannedMinutes,
  focusedSeconds,
  subject,
  completed,
}) {
  return check(
    await supabase
      .from('focus_sessions')
      .insert({
        started_at: new Date(startedAt).toISOString(),
        ended_at: new Date(endedAt).toISOString(),
        planned_minutes: plannedMinutes,
        focused_seconds: Math.round(focusedSeconds),
        subject: subject || null,
        completed,
      })
      .select('id, tree_seed')
      .single(),
  )
}

export async function setPlanted(sessionId, planted) {
  return check(
    await supabase.from('focus_sessions').update({ planted }).eq('id', sessionId),
  )
}

// Every session the student has ever had, oldest first, for stats, streaks
// and garden rewards. Supabase sends at most 1000 rows per request, so this
// asks page by page until a page comes back short.
export async function fetchAllSessions() {
  const pageSize = 1000
  const rows = []
  for (let from = 0; ; from += pageSize) {
    const page = check(
      await supabase
        .from('focus_sessions')
        .select('id, started_at, focused_seconds, completed, planted')
        .order('started_at', { ascending: true })
        .range(from, from + pageSize - 1),
    )
    rows.push(...page)
    if (page.length < pageSize) return rows
  }
}

export async function fetchPlantedTrees(from, to) {
  return check(
    await supabase
      .from('focus_sessions')
      .select('id, started_at, planned_minutes, focused_seconds, subject, tree_seed')
      .eq('planted', true)
      .gte('started_at', from.toISOString())
      .lt('started_at', to.toISOString())
      .order('started_at', { ascending: true }),
  )
}

// ---------- Tasks ----------

export async function fetchTasks(dueDate) {
  return check(
    await supabase
      .from('tasks')
      .select('id, title, done')
      .eq('due_date', dueDate)
      .order('created_at', { ascending: true }),
  )
}

export async function addTask(title, dueDate) {
  return check(
    await supabase
      .from('tasks')
      .insert({ title, due_date: dueDate })
      .select('id, title, done')
      .single(),
  )
}

export async function setTaskDone(taskId, done) {
  return check(await supabase.from('tasks').update({ done }).eq('id', taskId))
}

export async function deleteTask(taskId) {
  return check(await supabase.from('tasks').delete().eq('id', taskId))
}
