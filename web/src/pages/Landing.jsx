import { Link } from 'react-router'
import useAuth from '../auth/useAuth.js'
import BloomingDemo from '../components/BloomingDemo.jsx'
import Button from '../components/Button.jsx'
import FallingPetals from '../components/FallingPetals.jsx'
import Logo from '../components/Logo.jsx'
import heroImage from '../assets/hero.webp'
import forestImage from '../assets/forest.webp'
import sakurooImage from '../assets/sakuroo-celebrating.webp'
import styles from './Landing.module.css'

function Landing() {
  const { user } = useAuth()

  return (
    <>
      <header className={styles.header}>
        <Logo />
        <nav className={styles.nav}>
          {user ? (
            <Button to="/dashboard">Open my garden</Button>
          ) : (
            <>
              <Link to="/login" className={styles.navLink}>
                Log in
              </Link>
              <span className={styles.headerCta}>
                <Button to="/signup">Start studying</Button>
              </span>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className={styles.hero}>
          <div className={styles.heroText}>
            <h1>
              Focus. <span className={styles.highlight}>Bloom.</span> Repeat.
            </h1>
            <p className={styles.lead}>
              A calm study space where every focus session grows your own cherry
              blossom forest.
            </p>
            <Button to="/signup">
              Start studying <span aria-hidden="true">→</span>
            </Button>
          </div>
          <img
            className={styles.heroImage}
            src={heroImage}
            width="1600"
            height="900"
            alt="A student with headphones writing in a notebook at a wooden desk under a cherry tree, with Sakuroo asleep beside him."
          />
          <FallingPetals count={14} />
        </section>

        <section className={styles.feature}>
          <div className={styles.demo}>
            <BloomingDemo />
          </div>
          <div className={styles.featureText}>
            <h2>Every five minutes, a petal blooms.</h2>
            <p>
              A focus session is 25 minutes, and each petal is five of them.
              Watch your blossom open while you work, so you never have to
              stare at a clock.
            </p>
          </div>
        </section>

        <section className={styles.feature}>
          <div className={styles.featureText}>
            <h2>Grow your own cherry blossom forest.</h2>
            <p>
              Every finished session plants a tree. Study a little each day and
              watch a month of effort turn into a garden.
            </p>
          </div>
          <img
            className={styles.forestImage}
            src={forestImage}
            width="1600"
            height="533"
            loading="lazy"
            alt="A small forest of cherry blossom trees on a grassy hill."
          />
        </section>

        <section className={styles.cta}>
          <img
            className={styles.sakuroo}
            src={sakurooImage}
            width="360"
            height="283"
            loading="lazy"
            alt=""
          />
          <div>
            <h2>Start your study garden today.</h2>
            <p>Your first tree is 25 minutes away.</p>
          </div>
          <Button to="/signup">
            Start studying <span aria-hidden="true">→</span>
          </Button>
        </section>
      </main>

      <footer className={styles.footer}>
        <p>
          Made by Omkar Gopale ·{' '}
          <a href="https://github.com/OmkarG0812/bloomodoro">Source on GitHub</a>
        </p>
      </footer>
    </>
  )
}

export default Landing
