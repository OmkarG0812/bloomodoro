import { createContext } from 'react'

// Shared "who is logged in" information.
// AuthProvider fills it in; any component can read it with useAuth().
export const AuthContext = createContext({
  session: null,
  user: null,
  loading: true,
})
