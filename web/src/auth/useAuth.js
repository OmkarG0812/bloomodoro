import { useContext } from 'react'
import { AuthContext } from './AuthContext.js'

// const { user, loading } = useAuth()
// user is null when nobody is logged in
function useAuth() {
  return useContext(AuthContext)
}

export default useAuth
