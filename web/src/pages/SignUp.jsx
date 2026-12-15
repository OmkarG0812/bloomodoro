import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { friendlyAuthError } from '../auth/authErrors.js'
import Button from '../components/Button.jsx'
import TextField from '../components/TextField.jsx'
import AuthLayout from '../layouts/AuthLayout.jsx'
import { supabase } from '../lib/supabase.js'
import styles from './AuthForm.module.css'

function SignUp() {
  const navigate = useNavigate()
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = form.get('email')

    setBusy(true)
    setNotice('')
    const { data, error } = await supabase.auth.signUp({
      email,
      password: form.get('password'),
      options: {
        // Saved with the account, so the dashboard can greet them by name
        data: { name: form.get('name') },
        // Where the "confirm your email" link sends them back to
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    })
    setBusy(false)

    if (error) {
      setNotice(friendlyAuthError(error))
      return
    }

    if (data.session) {
      // Email confirmation is switched off: they're logged in already
      navigate('/dashboard', { replace: true })
    } else {
      // Email confirmation is on: they need to click the link first
      setNotice(
        `Almost there! We sent a link to ${email}. Open it to finish creating your account.`,
      )
    }
  }

  return (
    <AuthLayout title="Plant your first tree">
      <form className={styles.form} onSubmit={handleSubmit}>
        <TextField
          label="Your name"
          name="name"
          icon="name"
          autoComplete="given-name"
          required
        />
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
          autoComplete="new-password"
          minLength={8}
          hint="At least 8 characters."
          required
        />

        <Button type="submit" wide disabled={busy}>
          {busy ? 'Creating your account…' : 'Create account'}
        </Button>
        <p className={styles.divider}>or</p>
        <Button
          variant="quiet"
          wide
          onClick={() => setNotice('Google sign-in is coming soon.')}
        >
          Continue with Google
        </Button>

        <p className={styles.notice} role="status">
          {notice}
        </p>
      </form>

      <p className={styles.switch}>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  )
}

export default SignUp
