import Blossom from './Blossom.jsx'
import styles from './Logo.module.css'

function Logo() {
  return (
    <a href="/" className={styles.logo}>
      <Blossom progress={0.4} size={40} />
      <span>Bloomodoro</span>
    </a>
  )
}

export default Logo
