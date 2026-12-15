import { useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button.jsx'
import TextField from '../components/TextField.jsx'
import AuthLayout from '../layouts/AuthLayout.jsx'
import styles from './AuthForm.module.css'

const NOT_YET = "Accounts aren't connected yet. That's the next step!"

function SignUp() {
  const [notice, setNotice] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setNotice(NOT_YET)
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

        <Button type="submit" wide>
          Create account
        </Button>
        <p className={styles.divider}>or</p>
        <Button variant="quiet" wide onClick={() => setNotice(NOT_YET)}>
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
