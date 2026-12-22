import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import PetalBurst from '../components/PetalBurst.jsx'
import { checkNewRewards } from '../forest/garden.js'
import useRewardToast from '../forest/useRewardToast.jsx'
import { addDays, localDateString } from '../lib/dates.js'
import { addTask, deleteTask, fetchTaskPlan, moveTasks, updateTask } from '../lib/db.js'
import { play } from '../sound/sound.js'
import { dayAfter, dayName, planSections, sortTasks } from '../tasks/plan.js'
import styles from './Tasks.module.css'

// The Tasks page: plan small study tasks for today and the days ahead,
// catch up on ones from earlier days, and jump into a focus session for one.
//
// Every change shows on screen straight away and is saved in the background.
// If saving fails, just that task is put back the way it was.
function Tasks() {
  const today = localDateString()
  const [tasks, setTasks] = useState(null) // null while loading
  const [error, setError] = useState('')
  const [burst, setBurst] = useState(null) // { taskId, key } of the last tick
  const [toast, showRewards] = useRewardToast()

  useEffect(() => {
    let cancelled = false
    fetchTaskPlan(localDateString(addDays(new Date(), -7)))
      .then((rows) => !cancelled && setTasks(rows))
      .catch(() => !cancelled && setError("Couldn't load your tasks. Check your connection."))
    return () => {
      cancelled = true
    }
  }, [])

  // Swaps in new versions of some tasks (matched by id), keeping date order
  function replace(changed) {
    setTasks((current) =>
      sortTasks(current.map((task) => changed.find((other) => other.id === task.id) ?? task)),
    )
  }

  // Shows the new versions now, saves, and puts the old ones back if that fails
  async function save(before, after, request, failMessage) {
    replace(after)
    setError('')
    try {
      await request()
      return true
    } catch {
      replace(before)
      setError(failMessage)
      return false
    }
  }

  async function add(title, dueDate) {
    setError('')
    try {
      const task = await addTask(title, dueDate)
      setTasks((current) => sortTasks([...current, task]))
      play('pop')
      return true
    } catch {
      setError("Couldn't add that task. Try again.")
      return false
    }
  }

  async function toggle(task) {
    const done = !task.done
    // Finishing a task from an earlier day counts as finishing it today
    const changes = done && task.due_date < today ? { done, due_date: today } : { done }
    if (done) {
      play('taskDone')
      setBurst({ taskId: task.id, key: Date.now() })
    } else {
      play('untick')
    }
    const saved = await save(
      [task],
      [{ ...task, ...changes }],
      () => updateTask(task.id, changes),
      "Couldn't update that task. Try again.",
    )
    // Finished tasks count towards garden rewards (like on the Home page)
    if (saved && done) checkNewRewards('tasks', 1).then(showRewards)
  }

  function rename(task, title) {
    save([task], [{ ...task, title }], () => updateTask(task.id, { title }), "Couldn't rename that task.")
  }

  function move(task, dueDate) {
    play('pop')
    save(
      [task],
      [{ ...task, due_date: dueDate }],
      () => updateTask(task.id, { due_date: dueDate }),
      "Couldn't move that task. Try again.",
    )
  }

  function moveAll(list, dueDate) {
    play('pop')
    save(
      list,
      list.map((task) => ({ ...task, due_date: dueDate })),
      () => moveTasks(list.map((task) => task.id), dueDate),
      "Couldn't move those tasks. Try again.",
    )
  }

  async function remove(task) {
    setTasks((current) => current.filter((item) => item.id !== task.id))
    try {
      await deleteTask(task.id)
    } catch {
      setTasks((current) => sortTasks([...current, task]))
      setError("Couldn't delete that task. Try again.")
    }
  }

  if (!tasks) {
    return (
      <div className={styles.page}>
        <h1>Tasks</h1>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : (
          <p>Loading…</p>
        )}
      </div>
    )
  }

  const plan = planSections(tasks, today)
  const todayDone = plan.today.filter((task) => task.done).length
  const comingUp = plan.tomorrow.length + plan.later.reduce((sum, day) => sum + day.tasks.length, 0)
  const row = {
    today,
    burst,
    onToggle: toggle,
    onDelete: remove,
    onRename: rename,
    onMove: move,
  }

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <h1>Tasks</h1>
        <p>
          Today: {todayDone} of {plan.today.length} done
          {comingUp > 0 && ` · ${comingUp} coming up`}
          {plan.missed.length > 0 && ` · ${plan.missed.length} from earlier days`}
        </p>
      </header>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <AddTaskForm today={today} onAdd={add} />

      {plan.missed.length > 0 && (
        <Section
          title="From earlier days"
          note="Not finished yet. Bring them to today, move them to another day, or let them go."
          action={
            <Button variant="quiet" onClick={() => moveAll(plan.missed, today)}>
              Move all to today
            </Button>
          }
        >
          <TaskList tasks={plan.missed} showDay {...row} />
        </Section>
      )}

      <Section
        title="Today"
        count={plan.today.length > 0 ? `${todayDone}/${plan.today.length} done` : null}
      >
        {plan.today.length > 0 ? (
          <TaskList tasks={plan.today} {...row} />
        ) : (
          <p className={styles.muted}>Nothing for today yet. What's one small thing you'll finish?</p>
        )}
        {plan.today.length > 0 && todayDone === plan.today.length && (
          <p className={styles.allDone}>All done for today. Lovely work!</p>
        )}
      </Section>

      {plan.tomorrow.length > 0 && (
        <Section title="Tomorrow">
          <TaskList tasks={plan.tomorrow} {...row} />
        </Section>
      )}

      {plan.later.map((day) => (
        <Section key={day.date} title={dayName(day.date, today)}>
          <TaskList tasks={day.tasks} {...row} />
        </Section>
      ))}

      {plan.doneEarlier.length > 0 && (
        <details className={styles.doneEarlier}>
          <summary>Finished in the last 7 days ({plan.doneEarlier.length})</summary>
          <TaskList tasks={plan.doneEarlier} showDay {...row} />
        </details>
      )}

      {toast}
    </div>
  )
}

function Section({ title, count, note, action, children }) {
  const id = useId()
  return (
    <section className={styles.section} aria-labelledby={id}>
      <div className={styles.sectionTop}>
        <h2 id={id}>{title}</h2>
        {count && <span className={styles.count}>{count}</span>}
        {action}
      </div>
      {note && <p className={styles.note}>{note}</p>}
      {children}
    </section>
  )
}

function TaskList({ tasks, ...row }) {
  return (
    <ul className={styles.list}>
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} {...row} />
      ))}
    </ul>
  )
}

// One task: tick it, focus on it, move it to another day, rename or delete it.
// Finished tasks stay (they count towards your garden), so they can only be unticked.
function TaskRow({ task, today, showDay, burst, onToggle, onDelete, onRename, onMove }) {
  const [mode, setMode] = useState(null) // null, 'edit' or 'move'
  const [draft, setDraft] = useState(task.title)
  const inputId = useId()
  const tomorrow = dayAfter(today)

  function saveTitle(event) {
    event.preventDefault()
    const clean = draft.trim()
    if (clean && clean !== task.title) onRename(task, clean)
    setMode(null)
  }

  function cancelEdit() {
    setDraft(task.title)
    setMode(null)
  }

  function moveTo(day) {
    setMode(null)
    if (day && day !== task.due_date) onMove(task, day)
  }

  return (
    <li className={styles.task}>
      {burst?.taskId === task.id && <PetalBurst key={burst.key} />}

      {mode === 'edit' ? (
        <form className={styles.editForm} onSubmit={saveTitle}>
          <label htmlFor={inputId} className="visually-hidden">
            Task
          </label>
          <input
            id={inputId}
            className={styles.input}
            value={draft}
            maxLength={120}
            autoFocus
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && cancelEdit()}
          />
          <button type="submit" className={styles.action} aria-label="Save">
            <Icon name="check" size={18} />
          </button>
          <button type="button" className={styles.action} onClick={cancelEdit} aria-label="Cancel">
            <Icon name="close" size={16} />
          </button>
        </form>
      ) : (
        <label className={styles.check}>
          <input type="checkbox" checked={task.done} onChange={() => onToggle(task)} />
          <span className={task.done ? styles.done : undefined}>{task.title}</span>
          {showDay && <span className={styles.day}>{dayName(task.due_date, today)}</span>}
        </label>
      )}

      {!task.done && mode !== 'edit' && (
        <div className={styles.actions}>
          <Link
            to={`/focus?subject=${encodeURIComponent(task.title.slice(0, 40))}`}
            className={styles.action}
            aria-label={`Focus on "${task.title}"`}
            title="Focus on this"
          >
            <Icon name="play" size={16} />
          </Link>
          <button
            type="button"
            className={styles.action}
            onClick={() => setMode(mode === 'move' ? null : 'move')}
            aria-expanded={mode === 'move'}
            aria-label={`Move "${task.title}" to another day`}
            title="Move to another day"
          >
            <Icon name="calendar" size={17} />
          </button>
          <button
            type="button"
            className={styles.action}
            onClick={() => setMode('edit')}
            aria-label={`Rename "${task.title}"`}
            title="Rename"
          >
            <Icon name="pencil" size={17} />
          </button>
          <button
            type="button"
            className={styles.action}
            onClick={() => onDelete(task)}
            aria-label={`Delete "${task.title}"`}
            title="Delete"
          >
            <Icon name="trash" size={17} />
          </button>
        </div>
      )}

      {mode === 'move' && (
        <div className={styles.moveTo}>
          <span>Move to</span>
          {task.due_date !== today && (
            <button type="button" className={styles.chip} onClick={() => moveTo(today)}>
              Today
            </button>
          )}
          {task.due_date !== tomorrow && (
            <button type="button" className={styles.chip} onClick={() => moveTo(tomorrow)}>
              Tomorrow
            </button>
          )}
          <label className={styles.pick}>
            <span className="visually-hidden">Another day</span>
            <input type="date" min={today} onChange={(event) => moveTo(event.target.value)} />
          </label>
        </div>
      )}
    </li>
  )
}

// Adding a task: a title and a day (today, tomorrow or any day you pick)
function AddTaskForm({ today, onAdd }) {
  const tomorrow = dayAfter(today)
  const [title, setTitle] = useState('')
  const [when, setWhen] = useState('today')
  const [picked, setPicked] = useState(() => dayAfter(tomorrow))
  const id = useId()
  const days = { today, tomorrow, pick: picked }

  async function submit(event) {
    event.preventDefault()
    const clean = title.trim()
    if (!clean) return
    setTitle('')
    const added = await onAdd(clean, days[when])
    if (!added) setTitle(clean) // give them their words back
  }

  return (
    <form className={styles.addCard} onSubmit={submit}>
      <label htmlFor={id} className={styles.addLabel}>
        Add a task
      </label>
      <div className={styles.addRow}>
        <input
          id={id}
          className={styles.input}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Revise DBMS module 2"
          maxLength={120}
        />
        <Button type="submit">
          <Icon name="plus" size={18} />
          Add
        </Button>
      </div>
      <fieldset className={styles.when}>
        <legend className="visually-hidden">When</legend>
        {[
          ['today', 'Today'],
          ['tomorrow', 'Tomorrow'],
          ['pick', 'Another day'],
        ].map(([value, label]) => (
          <label key={value} className={when === value ? `${styles.chip} ${styles.chipOn}` : styles.chip}>
            <input
              type="radio"
              name={`${id}-when`}
              value={value}
              checked={when === value}
              onChange={() => setWhen(value)}
            />
            {label}
          </label>
        ))}
        {when === 'pick' && (
          <input
            type="date"
            className={styles.date}
            aria-label="Day"
            min={today}
            value={picked}
            onChange={(event) => event.target.value && setPicked(event.target.value)}
          />
        )}
      </fieldset>
    </form>
  )
}

export default Tasks
