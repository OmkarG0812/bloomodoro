import styles from './Button.module.css'

// variant="primary" is the plum "do this" button.
// variant="quiet" is the outlined button for the less important choice.
// Pass href to get a link that looks like a button (for moving to another page).
function Button({ variant = 'primary', type = 'button', href, children, ...props }) {
  const className = `${styles.button} ${styles[variant]}`

  if (href) {
    return (
      <a href={href} className={className} {...props}>
        {children}
      </a>
    )
  }

  return (
    <button type={type} className={className} {...props}>
      {children}
    </button>
  )
}

export default Button
