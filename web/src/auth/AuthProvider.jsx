import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { AuthContext } from './AuthContext.js'

// Wraps the whole app and keeps track of who is logged in
function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  // true until Supabase has told us whether someone is already logged in
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Supabase calls this straight away with the saved session (if any),
    // then again every time someone logs in, logs out, or their login is renewed.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setLoading(false)
    })

    // Stop listening when the app closes
    return () => subscription.unsubscribe()
  }, [])

  const value = { session, user: session?.user ?? null, loading }

  return <AuthContext value={value}>{children}</AuthContext>
}

export default AuthProvider
