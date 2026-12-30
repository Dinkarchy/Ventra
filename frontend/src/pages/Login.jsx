import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle, ArrowUpRight } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import api from '../services/api'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const inputStyle =
  'w-full border bg-charcoal px-4 py-4 text-white placeholder:text-white/30 transition-colors duration-200 focus:border-flame focus:outline-none'

function Login() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

  const validate = () => {
    const next = {}

    if (!email.trim()) {
      next.email = 'Enter your email address.'
    } else if (!emailPattern.test(email.trim())) {
      next.email = 'Enter a valid email address.'
    }

    if (!password) {
      next.password = 'Enter your password.'
    }

    return next
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const next = validate()
    setErrors(next)
    setFormError('')

    if (Object.keys(next).length > 0) return

    setLoading(true)

    try {
      await api.post('/auth/login', {
        email: email.trim(),
        password,
      })

      navigate('/dashboard', { replace: true })
    } catch (error) {
      setFormError(
        error.response?.data?.message ||
        'Unable to connect to the server. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-obsidian text-white">
      <Navbar />

      <main className="mx-auto grid max-w-7xl gap-16 px-6 py-16 lg:grid-cols-2 lg:items-center lg:py-28">
        <div>
          <p className="flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.3em] text-flame sm:text-sm">
            <span aria-hidden="true" className="h-px w-12 bg-flame" />
            Organizer Login
          </p>

          <h1 className="mt-8 font-display text-5xl font-extrabold uppercase leading-[0.92] tracking-tighter sm:text-6xl md:text-7xl">
            Welcome
            <br />
            back<span className="text-flame">.</span>
          </h1>

          <p className="mt-8 max-w-md text-lg leading-relaxed text-white/60">
            Log in to manage your events and see who is showing up.
          </p>
        </div>

        <div className="border border-white/10 bg-obsidian p-0 sm:p-2 lg:w-full lg:max-w-md lg:justify-self-end">
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-white/60"
              >
                Email
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setErrors((previous) => ({ ...previous, email: '' }))
                  setFormError('')
                }}
                placeholder="you@example.com"
                aria-invalid={errors.email ? 'true' : 'false'}
                aria-describedby={errors.email ? 'email-error' : undefined}
                className={`${inputStyle} ${
                  errors.email ? 'border-flame' : 'border-white/10'
                }`}
              />

              {errors.email && (
                <p
                  id="email-error"
                  className="mt-2 flex items-center gap-2 text-sm text-flame"
                >
                  <AlertCircle size={16} aria-hidden="true" />
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-white/60"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setErrors((previous) => ({ ...previous, password: '' }))
                    setFormError('')
                  }}
                  placeholder="Your password"
                  aria-invalid={errors.password ? 'true' : 'false'}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  className={`${inputStyle} pr-14 ${
                    errors.password ? 'border-flame' : 'border-white/10'
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((show) => !show)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-0 top-0 flex h-full w-14 items-center justify-center text-white/50 transition-colors hover:text-flame"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              {errors.password && (
                <p
                  id="password-error"
                  className="mt-2 flex items-center gap-2 text-sm text-flame"
                >
                  <AlertCircle size={16} aria-hidden="true" />
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-flame px-8 py-4 font-semibold text-white transition-colors duration-200 hover:bg-white hover:text-obsidian disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Logging in...' : 'Log in'}

              {!loading && (
                <ArrowUpRight
                  size={20}
                  className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              )}
            </button>

            {formError && (
              <p
                role="alert"
                className="flex items-start gap-2 border border-flame/50 bg-charcoal px-4 py-3 text-sm text-flame"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {formError}
              </p>
            )}
          </form>

          <p className="mt-8 text-sm text-white/50">
            <Link
              to="/"
              className="font-semibold text-white transition-colors hover:text-flame"
            >
              ← Back to home
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default Login