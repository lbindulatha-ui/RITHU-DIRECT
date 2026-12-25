import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    localStorage.removeItem('rythu_token')
    api.getMe()
      .then((data) => setUser(data.user))
      .catch((error) => {
        if (error.status !== 401) {
          setAuthError('Unable to verify your saved session. Check the connection and try again.')
        }
      })
      .finally(() => setLoading(false))
  }, [])

  function saveSession(data) {
    setUser(data.user)
    setAuthError('')
  }

  async function login(mobile, password) {
    const data = await api.login(mobile, password)
    saveSession(data)
    return data.user
  }

  async function registerFarmer(form) {
    const data = await api.registerFarmer(form)
    saveSession(data)
    return data.user
  }

  async function registerBuyer(form) {
    const data = await api.registerBuyer(form)
    saveSession(data)
    return data.user
  }

  async function logout() {
    setUser(null)
    setAuthError('')
    try {
      await api.logout()
    } catch (error) {
      setAuthError(`Signed out locally, but the server session could not be revoked: ${error.message}`)
      throw error
    }
  }

  const value = useMemo(
    () => ({ user, loading, authError, login, registerFarmer, registerBuyer, logout }),
    [user, loading, authError]
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
