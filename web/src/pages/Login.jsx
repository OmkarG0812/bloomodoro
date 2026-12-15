import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { friendlyAuthError } from '../auth/authErrors.js'
import Button from '../components/Button.jsx'
import TextField from '../components/TextField.jsx'
import AuthLayout from '../layouts/AuthLayout.jsx'
import { supabase } from '../lib/supabase.js'
import styles from './AuthForm.module.css'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    // A form reloads the whole page by default; this stops that
    event.preventDefault()
    const form = new FormData(event.currentTarget)

    setBusy(true)
    setNotice('')
    const { error } = await supabase.auth.signInWithPassword({
      email: form.get('email'),
      password: form.get('password'),
    })
    setBusy(false)

    if (error) {
      setNotice(friendlyAuthError(error))
      return
    }
    // Back to the page they wanted, or the dashboard
    navigate(location.state?.from ?? '/dashboard', { replace: true })
  }

  return (
    <AuthLayout title="Welcome back">
      <form className={styles.form} onSubmit={handleSubmit}>
        <TextField
          label="Email"
          type="email"
          name="email"
          icon="email"
          autoComplete="email"
          required
        />
        <TextField
          label="Password"
          type="password"
          name="password"
          icon="password"
          autoComplete="current-password"
          required
        />
        <button
          type="button"
          className={styles.textButton}
          onClick={() => setNotice('Password reset is coming soon.')}
        >
          Forgot password?
        </button>

        <Button type="submit" wide disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </Button>
        <p className={styles.divider}>or</p>
        <Button
          variant="quiet"
          wide
          onClick={() => setNotice('Google sign-in is coming soon.')}
        >
          Continue with Google
        </Button>

        {/* role="status" makes screen readers announce the note when it appears */}
        <p className={styles.notice} role="status">
          {notice}
        </p>
      </form>

      <p className={styles.switch}>
        New here? <Link to="/signup">Create an account</Link>
      </p>
    </AuthLayout>
  )
}

export default Login
