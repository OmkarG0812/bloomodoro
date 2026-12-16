import { useId } from 'react'
import fieldStyles from './TextField.module.css'
import styles from './TextArea.module.css'

// A labelled box for longer text, styled like TextField
function TextArea({ label, hint, ...props }) {
  const id = useId()
  const hintId = `${id}-hint`

  return (
    <div className={fieldStyles.field}>
      <label htmlFor={id} className={fieldStyles.label}>
        {label}
      </label>
      <textarea
        id={id}
        className={`${fieldStyles.input} ${styles.area}`}
        aria-describedby={hint ? hintId : undefined}
        {...props}
      />
      {hint && (
        <p id={hintId} className={fieldStyles.hint}>
          {hint}
        </p>
      )}
    </div>
  )
}

export default TextArea
