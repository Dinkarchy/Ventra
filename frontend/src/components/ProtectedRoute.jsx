
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function ProtectedRoute({ children }) {
  const { organizer, refreshOrganizer } = useAuth()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    let active = true

    refreshOrganizer().finally(() => {
      if (active) setChecking(false)
    })

    return () => {
      active = false
    }
  }, [])

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-obsidian text-white">
        Checking your session...
      </div>
    )
  }

  if (!organizer) {
    return <Navigate to="/login" replace />
  }

  return children
}

export default ProtectedRoute
