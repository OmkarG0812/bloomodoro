import Logo from '../components/Logo.jsx'
import gardenImage from '../assets/login-garden.webp'
import sakurooImage from '../assets/sakuroo-waving.webp'
import styles from './AuthLayout.module.css'

// The shared frame for the log-in and sign-up pages:
// the garden at dusk on the left, the form card on the right,
// with Sakuroo peeking over the top of the card.
function AuthLayout({ title, children }) {
  return (
    <div className={styles.page}>
      <img
        className={styles.illustration}
        src={gardenImage}
        width="870"
        height="941"
        alt=""
      />

      <main className={styles.side}>
        <div className={styles.cardWrap}>
          <img
            className={styles.sakuroo}
            src={sakurooImage}
            width="320"
            height="238"
            alt=""
          />
          <section className={styles.card}>
            <Logo />
            <h1 className={styles.title}>{title}</h1>
            {children}
          </section>
        </div>
      </main>
    </div>
  )
}

export default AuthLayout
