import styles from './Button.module.css'

// variant="primary" is the plum "do this" button.
// variant="quiet" is the outlined button for the less important choice.
function Button({ variant = 'primary', type = 'button', children, ...props }) {
  return (
    <button
      type={type}
      className={`${styles.button} ${styles[variant]}`}
      {...props}
    >
      {children}
    </button>
  )
}

export default Button
