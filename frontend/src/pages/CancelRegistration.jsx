import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { cancelRegistrationByToken } from '../services/registrationApi'

function CancelRegistration() {
  const [searchParams] = useSearchParams()
  const initialToken = searchParams.get('token') || ''

  const [token, setToken] = useState(initialToken)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [cancelled, setCancelled] = useState(null)

  const handleCancel = async (e) => {
    e.preventDefault()
    setError('')
    if (!token.trim()) {
      setError('Please provide a valid cancellation token.')
      return
    }

    setSubmitting(true)
    try {
      const res = await cancelRegistrationByToken(token.trim())
      setCancelled(res.registration)
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel registration.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-obsidian text-white">
      <Navbar />
      <main className="mx-auto max-w-xl px-6 py-24">
        <div className="border border-white/10 bg-charcoal p-8">
          {cancelled ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
                <h1 className="font-display text-2xl font-bold uppercase">
                  Registration Cancelled
                </h1>
              </div>
              <p className="text-sm text-white/70">
                Registration <span className="font-mono text-white">#{cancelled.id}</span> has been
                cancelled and your seats have been released.
              </p>
              <Link
                to="/"
                className="inline-block rounded-full bg-flame px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-white hover:text-obsidian"
              >
                Browse Events
              </Link>
            </div>
          ) : (
            <form onSubmit={handleCancel} className="space-y-6">
              <div className="flex items-center gap-2 text-flame">
                <AlertTriangle className="h-5 w-5" />
                <h1 className="font-display text-2xl font-bold uppercase">
                  Cancel Registration
                </h1>
              </div>
              <p className="text-sm text-white/60">
                Cancelling your registration is irreversible and immediately releases your booked
                seats.
              </p>

              {error && (
                <div className="border border-flame/50 bg-flame/10 p-3 text-xs text-flame">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-white/60">
                  Cancellation Token
                </label>
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full border border-white/10 bg-obsidian px-4 py-3 font-mono text-xs text-white focus:border-flame focus:outline-none"
                  placeholder="Paste your cancellation token"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-flame px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-obsidian disabled:opacity-40"
              >
                {submitting ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}

export default CancelRegistration
