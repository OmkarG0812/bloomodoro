import Button from '../components/Button.jsx'
import sakurooImage from '../assets/sakuroo-thinking.webp'
import styles from './ComingSoon.module.css'

// Shown for sections in the sidebar that haven't been built yet
function ComingSoon({ title, description }) {
  return (
    <section className={styles.page}>
      <img
        className={styles.sakuroo}
        src={sakurooImage}
        width="320"
        height="220"
        alt=""
      />
      <h1>{title} is still growing</h1>
      <p>{description}</p>
      <Button to="/dashboard">Back to home</Button>
    </section>
  )
}

export default ComingSoon
