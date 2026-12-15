import Button from '../components/Button.jsx'
import Logo from '../components/Logo.jsx'
import styles from './SimplePage.module.css'

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

// A placeholder until the real dashboard from the mockup is built
function Dashboard() {
  return (
    <main className={styles.page}>
      <Logo />
      <h1>{greeting()}</h1>
      <p>
        Your dashboard is still growing. Soon this is where you'll start a
        focus session, tick off today's tasks and visit your forest.
      </p>
      <Button to="/">Back to the home page</Button>
    </main>
  )
}

export default Dashboard
