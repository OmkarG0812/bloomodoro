import Button from '../components/Button.jsx'
import sakurooImage from '../assets/sakuroo-thinking.webp'
import styles from './SimplePage.module.css'

// Shown for any address that isn't a Bloomodoro page
function NotFound() {
  return (
    <main className={styles.page}>
      <img
        className={styles.sakuroo}
        src={sakurooImage}
        width="320"
        height="220"
        alt=""
      />
      <h1>This page wandered off.</h1>
      <p>Sakuroo looked everywhere, but there's nothing here.</p>
      <Button to="/">Back to the garden</Button>
    </main>
  )
}

export default NotFound
