import { Link } from 'react-router'
import Blossom from './Blossom.jsx'
import styles from './Logo.module.css'

function Logo() {
  return (
    <Link to="/" className={styles.logo}>
      <Blossom progress={0.4} size={40} />
      <span>Bloomodoro</span>
    </Link>
  )
}

export default Logo
