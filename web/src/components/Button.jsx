import { Link } from 'react-router'
import styles from './Button.module.css'

// variant="primary" is the plum "do this" button.
// variant="quiet" is the outlined button for the less important choice.
// to="/page" moves to another Bloomodoro page without reloading.
// href="https://..." links to another website.
// wide stretches the button to the full width of its container.
function Button({
  variant = 'primary',
  type = 'button',
  to,
  href,
  wide = false,
  children,
  ...props
}) {
  const className = [styles.button, styles[variant], wide && styles.wide]
    .filter(Boolean)
    .join(' ')

  if (to) {
    return (
      <Link to={to} className={className} {...props}>
        {children}
      </Link>
    )
  }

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
