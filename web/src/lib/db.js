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

const TASK_COLUMNS = 'id, title, done, due_date, created_at'

export async function fetchTasks(dueDate) {
  return check(
    await supabase
      .from('tasks')
      .select(TASK_COLUMNS)
      .eq('due_date', dueDate)
      .order('created_at', { ascending: true }),
  )
}

export async function addTask(title, dueDate) {
  return check(
    await supabase
      .from('tasks')
      .insert({ title, due_date: dueDate })
      .select(TASK_COLUMNS)
      .single(),
  )
}

export async function setTaskDone(taskId, done) {
  return check(await supabase.from('tasks').update({ done }).eq('id', taskId))
}

export async function deleteTask(taskId) {
  return check(await supabase.from('tasks').delete().eq('id', taskId))
}

// For the Tasks page: everything not finished yet (whatever its date), plus
// everything from `since` onwards, finished or not. Sorted by day, then by
// when it was added.
export async function fetchTaskPlan(since) {
  return check(
    await supabase
      .from('tasks')
      .select(TASK_COLUMNS)
      .or(`done.eq.false,due_date.gte.${since}`)
      .order('due_date', { ascending: true })
      .order('created_at', { ascending: true }),
  )
}

// changes: { title } or { due_date } (or both)
export async function updateTask(taskId, changes) {
  return check(await supabase.from('tasks').update(changes).eq('id', taskId))
}

// Moves several tasks to one day, e.g. "Move all to today"
export async function moveTasks(taskIds, dueDate) {
  return check(await supabase.from('tasks').update({ due_date: dueDate }).in('id', taskIds))
}

// ---------- Counts for garden rewards ----------

// "How many rows?" without downloading the rows themselves
async function countRows(query) {
  const { count, error } = await query
  if (error) throw error
  return count ?? 0
}

export async function fetchActivityCounts() {
  const head = { count: 'exact', head: true }
  const [tasks, reviews, blurts, games] = await Promise.all([
    countRows(supabase.from('tasks').select('id', head).eq('done', true)),
    countRows(supabase.from('recall_reviews').select('id', head)),
    countRows(supabase.from('blurts').select('id', head)),
    countRows(supabase.from('game_scores').select('id', head)),
  ])
  return { tasks, reviews, blurts, games }
}

// ---------- Flashcards ----------

export async function fetchDecks() {
  return check(
    await supabase
      .from('decks')
      .select('id, name, cards (box, due_date)')
      .order('created_at', { ascending: true }),
  )
}

export async function addDeck(name) {
  return check(await supabase.from('decks').insert({ name }).select('id, name').single())
}

export async function deleteDeck(deckId) {
  return check(await supabase.from('decks').delete().eq('id', deckId))
}

export async function fetchDeck(deckId) {
  return check(
    await supabase
      .from('decks')
      .select('id, name, cards (id, front, back, box, due_date, created_at)')
      .eq('id', deckId)
      .order('created_at', { referencedTable: 'cards', ascending: true })
      .single(),
  )
}

export async function addCard(deckId, front, back, dueDate) {
  return check(
    await supabase
      .from('cards')
      .insert({ deck_id: deckId, front, back, due_date: dueDate })
      .select('id, front, back, box, due_date, created_at')
      .single(),
  )
}

export async function deleteCard(cardId) {
  return check(await supabase.from('cards').delete().eq('id', cardId))
}

// Saves one answer: moves the card to its new box and due date, and keeps
// a record of the review for garden rewards
export async function saveReview(card, remembered, { box, dueDate }) {
  check(await supabase.from('cards').update({ box, due_date: dueDate }).eq('id', card.id))
  check(await supabase.from('recall_reviews').insert({ card_id: card.id, remembered }))
}

// ---------- Blurts ----------

export async function fetchBlurts() {
  return check(
    await supabase
      .from('blurts')
      .select('id, topic, recalled, missed, minutes, created_at')
      .order('created_at', { ascending: false })
      .limit(20),
  )
}

export async function saveBlurt({ topic, recalled, missed, minutes }) {
  return check(
    await supabase
      .from('blurts')
      .insert({ topic, recalled, missed, minutes })
      .select('id, topic, recalled, missed, minutes, created_at')
      .single(),
  )
}

// ---------- Memory games ----------

export async function saveGameScore(game, score) {
  return check(await supabase.from('game_scores').insert({ game, score }))
}

// The best score so far. lowerIsBetter is for games scored in moves.
export async function fetchBestScore(game, lowerIsBetter) {
  const rows = check(
    await supabase
      .from('game_scores')
      .select('score')
      .eq('game', game)
      .order('score', { ascending: lowerIsBetter })
      .limit(1),
  )
  return rows[0]?.score ?? null
}

// ---------- Garden island ----------

// Every planted tree, oldest first (page by page, like fetchAllSessions)
export async function fetchAllTrees() {
  const pageSize = 1000
  const rows = []
  for (let from = 0; ; from += pageSize) {
    const page = check(
      await supabase
        .from('focus_sessions')
        .select('id, started_at, planned_minutes, focused_seconds, subject, tree_seed')
        .eq('planted', true)
        .order('started_at', { ascending: true })
        .range(from, from + pageSize - 1),
    )
    rows.push(...page)
    if (page.length < pageSize) return rows
  }
}

// Where everything stands on the island
export async function fetchPlots() {
  return check(await supabase.from('garden_plots').select('id, kind, item, x, y'))
}

// rows: [{ kind: 'tree' | 'reward', item, x, y }]
export async function plantInGarden(rows) {
  return check(await supabase.from('garden_plots').insert(rows).select('id, kind, item, x, y'))
}

// Admins only: takes everything off the island so it can be planted again.
// The database refuses this for everyone else (see 0005_admin.sql).
export async function clearGarden(userId) {
  check(await supabase.from('garden_plots').delete().eq('user_id', userId))
}

// Moves planted things to new plots. rows: [{ id, kind, item, x, y }].
// A swap is two rows saved together in one request, so the database checks
// "one thing per plot" once both have moved (see 0004_garden_swaps.sql).
export async function moveInGarden(rows) {
  return check(await supabase.from('garden_plots').upsert(rows).select('id, kind, item, x, y'))
}

// ---------- Leaderboard ----------

// Your leaderboard nickname, or null if you haven't joined
export async function fetchMyNickname() {
  const row = check(await supabase.from('leaderboard_players').select('nickname').maybeSingle())
  return row?.nickname ?? null
}

// These three throw an error with code '23505' if the nickname is taken
export async function joinLeaderboard(nickname) {
  check(await supabase.from('leaderboard_players').insert({ nickname }))
}

export async function changeNickname(userId, nickname) {
  check(await supabase.from('leaderboard_players').update({ nickname }).eq('user_id', userId))
}

export async function leaveLeaderboard(userId) {
  check(await supabase.from('leaderboard_players').delete().eq('user_id', userId))
}

// One board: 'week' (focus minutes since Monday), 'trees' or 'streak'.
// Returns the top 50 and your own row: [{ place, nickname, score, is_me }].
// The database works this out (see 0006_leaderboard.sql), so the website
// never sees anyone else's sessions.
export async function fetchLeaderboard(board) {
  return check(await supabase.rpc('leaderboard', { board }))
}
