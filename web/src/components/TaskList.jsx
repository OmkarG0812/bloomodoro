import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router'
import { addTask, deleteTask, fetchTasks, setTaskDone } from '../lib/db.js'
import { localDateString } from '../lib/dates.js'
import { play } from '../sound/sound.js'
import Icon from './Icon.jsx'
import PetalBurst from './PetalBurst.jsx'
import styles from './TaskList.module.css'

// Today's small study missions.
// Changes show on screen immediately ("optimistic updates") and are put back
// if the database says no, so ticking a box never feels slow.
// onToggled(done) tells the Home page, so it can check for garden rewards.
function TaskList({ onToggled }) {
  const [tasks, setTasks] = useState(null) // null while loading
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [burst, setBurst] = useState(null) // { taskId, key } of the last tick
  const inputId = useId()
  const today = localDateString()

  useEffect(() => {
    let cancelled = false
    fetchTasks(today)
      .then((rows) => !cancelled && setTasks(rows))
      .catch(() => !cancelled && setError("Couldn't load today's tasks."))
    return () => {
      cancelled = true
    }
  }, [today])

  async function handleAdd(event) {
    event.preventDefault()
    const clean = title.trim()
    if (!clean) return
    setTitle('')
    setError('')
    try {
      const task = await addTask(clean, today)
      setTasks((current) => [...(current ?? []), task])
      play('pop')
    } catch {
      setTitle(clean) // give them their text back
      setError("Couldn't add that task. Try again.")
    }
  }

  async function handleToggle(task) {
    const done = !task.done
    const flip = (list, value) =>
      list.map((item) => (item.id === task.id ? { ...item, done: value } : item))
    setTasks((current) => flip(current, done))
    if (done) {
      play('taskDone')
      setBurst({ taskId: task.id, key: Date.now() })
    } else {
      play('untick')
    }
    try {
      await setTaskDone(task.id, done)
      onToggled?.(done)
    } catch {
      setTasks((current) => flip(current, task.done))
      setError("Couldn't update that task. Try again.")
    }
  }

  async function handleDelete(task) {
    setTasks((current) => current.filter((item) => item.id !== task.id))
    try {
      await deleteTask(task.id)
    } catch {
      setTasks((current) => [...current, task])
      setError("Couldn't delete that task. Try again.")
    }
  }

  const doneCount = tasks?.filter((task) => task.done).length ?? 0
  const allDone = tasks?.length > 0 && doneCount === tasks.length

  return (
    <section className={styles.card} aria-labelledby={`${inputId}-heading`}>
      <div className={styles.heading}>
        <h2 id={`${inputId}-heading`}>Today's tasks</h2>
        {tasks?.length > 0 && (
          <span className={styles.count}>
            {doneCount}/{tasks.length} done
          </span>
        )}
        <Link to="/tasks" className={styles.plan}>
          Plan ahead
        </Link>
      </div>

      {tasks === null && !error && <p className={styles.muted}>Loading…</p>}

      {tasks?.length === 0 && (
        <p className={styles.muted}>No tasks yet. What's one small thing you'll finish today?</p>
      )}

      {tasks?.length > 0 && (
        <ul className={styles.list}>
          {tasks.map((task) => (
            <li key={task.id} className={styles.task}>
              {burst?.taskId === task.id && <PetalBurst key={burst.key} />}
              <label className={styles.check}>
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={() => handleToggle(task)}
                />
                <span className={task.done ? styles.done : undefined}>{task.title}</span>
              </label>
              {/* Finished tasks stay: they count towards your garden */}
              {!task.done && (
                <button
                  type="button"
                  className={styles.remove}
                  onClick={() => handleDelete(task)}
                  aria-label={`Delete "${task.title}"`}
                >
                  <Icon name="close" size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {allDone && <p className={styles.allDone}>All done for today. Lovely work!</p>}

      <form className={styles.add} onSubmit={handleAdd}>
        <label htmlFor={inputId} className="visually-hidden">
          New task
        </label>
        <input
          id={inputId}
          className={styles.input}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Add a task, e.g. Revise chapter 3"
          maxLength={120}
        />
        <button type="submit" className={styles.addButton} aria-label="Add task">
          <Icon name="plus" size={20} />
        </button>
      </form>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  )
}

export default TaskList
