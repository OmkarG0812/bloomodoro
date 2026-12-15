import { useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button.jsx'
import TextField from '../components/TextField.jsx'
import AuthLayout from '../layouts/AuthLayout.jsx'
import styles from './AuthForm.module.css'

// Real accounts arrive in the next step (Supabase).
// Until then, every action just shows a short note instead.
const NOT_YET = "Accounts aren't connected yet. That's the next step!"

function Login() {
  const [notice, setNotice] = useState('')

  function handleSubmit(event) {
    // A form reloads the whole page by default; this stops that
    event.preventDefault()
    setNotice(NOT_YET)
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
          onClick={() => setNotice(NOT_YET)}
        >
          Forgot password?
        </button>

        <Button type="submit" wide>
          Log in
        </Button>
        <p className={styles.divider}>or</p>
        <Button variant="quiet" wide onClick={() => setNotice(NOT_YET)}>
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
