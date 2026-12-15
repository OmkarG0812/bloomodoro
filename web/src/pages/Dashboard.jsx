import { useNavigate } from 'react-router'
import useAuth from '../auth/useAuth.js'
import Button from '../components/Button.jsx'
import Logo from '../components/Logo.jsx'
import { supabase } from '../lib/supabase.js'
import styles from './SimplePage.module.css'

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

// A placeholder until the real dashboard from the mockup is built
function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  // The name they typed when signing up
  const name = user?.user_metadata?.name

  async function handleLogOut() {
    // Leave this page first. If the session ended while we were still here,
    // RequireAuth would see a logged-out visitor and send them to /login instead.
    navigate('/', { replace: true })
    await supabase.auth.signOut()
  }

  return (
    <main className={styles.page}>
      <Logo />
      <h1>
        {greeting()}
        {name ? `, ${name}` : ''}
      </h1>
      <p>
        Your dashboard is still growing. Soon this is where you'll start a
        focus session, tick off today's tasks and visit your forest.
      </p>
      <Button variant="quiet" onClick={handleLogOut}>
        Log out
      </Button>
    </main>
  )
}

export default Dashboard
