
import { createContext, useContext, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [organizer, setOrganizer] = useState(null)
  const [loading, setLoading] = useState(false)

  const refreshOrganizer = async () => {
    setLoading(true)

    try {
      const response = await api.get('/auth/me')
      setOrganizer(response.data.organizer)
      return response.data.organizer
    } catch {
      setOrganizer(null)
      return null
    } finally {
      setLoading(false)
    }
  }

  const logout = async () => {
    await api.post('/auth/logout')
    setOrganizer(null)
  }

  return (
    <AuthContext.Provider
      value={{ organizer, loading, refreshOrganizer, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
