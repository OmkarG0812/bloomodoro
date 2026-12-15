import { useId, useState } from 'react'
import styles from './TextField.module.css'

// Simple line icons, drawn on a 24×24 grid
const ICONS = {
  name: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
    </>
  ),
  email: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  password: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
}

const EYE = (
  <>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </>
)

// A labelled input. type="password" adds a show/hide button.
// hint shows a short help line under the box.
function TextField({ label, type = 'text', icon, hint, ...props }) {
  // useId links the label (and hint) to this exact input
  const id = useId()
  const hintId = `${id}-hint`
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>

      <div className={styles.box}>
        {icon && (
          <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
            {ICONS[icon]}
          </svg>
        )}
        <input
          id={id}
          className={[styles.input, icon && styles.withIcon, isPassword && styles.withToggle]
            .filter(Boolean)
            .join(' ')}
          type={isPassword && showPassword ? 'text' : type}
          aria-describedby={hint ? hintId : undefined}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            className={styles.toggle}
            onClick={() => setShowPassword((shown) => !shown)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {EYE}
              {showPassword && <path d="m3 3 18 18" />}
            </svg>
          </button>
        )}
      </div>

      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  )
}

export default TextField
