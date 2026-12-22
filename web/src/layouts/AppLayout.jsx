import { NavLink, Outlet, useNavigate } from 'react-router'
import { isAdmin } from '../auth/isAdmin.js'
import useAuth from '../auth/useAuth.js'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import SakurooHelper from '../components/SakurooHelper.jsx'
import SoundToggle from '../components/SoundToggle.jsx'
import { supabase } from '../lib/supabase.js'
import styles from './AppLayout.module.css'

// The sidebar from the dashboard mockup. "soon" sections are visible,
// so the app feels complete, but lead to a friendly "still growing" page.
const NAV = [
  { to: '/dashboard', label: 'Home', icon: 'home' },
  { to: '/focus', label: 'Focus', icon: 'focus' },
  { to: '/forest', label: 'Forest', icon: 'forest' },
  { to: '/tasks', label: 'Tasks', icon: 'tasks', soon: true },
  { to: '/recall', label: 'Recall', icon: 'recall' },
  { to: '/games', label: 'Games', icon: 'games' },
  { to: '/leaderboard', label: 'Leaderboard', icon: 'trophy' },
  { to: '/reports', label: 'Reports', icon: 'reports', soon: true },
  { to: '/settings', label: 'Settings', icon: 'settings', soon: true },
]

// The frame around every logged-in page except the full-screen focus timer.
// <Outlet /> is where React Router puts the current page.
function AppLayout() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const name = user?.user_metadata?.name

  async function handleLogOut() {
    // Leave the protected pages first, then end the session (see Dashboard history)
    navigate('/', { replace: true })
    await supabase.auth.signOut()
  }

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <Logo />

        <nav aria-label="Main">
          <ul className={styles.nav}>
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    isActive ? `${styles.link} ${styles.active}` : styles.link
                  }
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                  {item.soon && <span className={styles.soon}>Soon</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.account}>
          {name && (
            <p className={styles.name}>
              {name}
              {isAdmin(user) && <span className={styles.adminBadge}>Admin</span>}
            </p>
          )}
          <SoundToggle className={styles.logout} labelClassName={styles.accountLabel} />
          <button type="button" className={styles.logout} onClick={handleLogOut}>
            <Icon name="logout" size={20} />
            <span className={styles.accountLabel}>Log out</span>
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <Outlet />
      </main>

      <SakurooHelper />
    </div>
  )
}

export default AppLayout
