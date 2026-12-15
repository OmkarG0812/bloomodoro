import { Navigate, useLocation } from 'react-router'
import useAuth from './useAuth.js'

// For pages only logged-in people may see, like the dashboard.
// Anyone else is sent to the log-in page, which remembers where they were going.
export function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  // Still checking for a saved login: show nothing for that split second
  if (loading) return null

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return children
}

// For pages only logged-out people need: log in and sign up.
// Someone already logged in goes straight to where they were heading.
export function GuestOnly({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return null

  if (user) {
    return <Navigate to={location.state?.from ?? '/dashboard'} replace />
  }

  return children
}
