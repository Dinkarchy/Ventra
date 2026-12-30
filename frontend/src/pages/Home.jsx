
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import SectionHeading from '../components/SectionHeading'
import EventCard from '../components/EventCard'
import About from '../components/About'
import HowItWorks from '../components/HowItWorks'
import HostCTA from '../components/HostCTA'
import FAQ from '../components/FAQ'
import Footer from '../components/Footer'
import { fetchPublicEvents } from '../services/eventApi'

function Home() {
  const location = useLocation()
  const [events, setEvents] = useState([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ page: 1, limit: 9, total: 0, total_pages: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    fetchPublicEvents({ page, limit: 9 })
      .then((data) => {
        if (!active) return
        setEvents(data.events || [])
        setPagination(data.pagination || { page: 1, limit: 9, total: 0, total_pages: 0 })
      })
      .catch((err) => {
        if (!active) return
        setError(err.response?.data?.message || 'Failed to load upcoming events.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page])

  useEffect(() => {
    if (!location.hash) return

    const targetId = location.hash.slice(1)

    requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    })
  }, [location.hash])

  return (
    <div className="min-h-screen bg-obsidian text-white">
      <Navbar />

      <main>
        <Hero />

        {/* EVENTS SECTION */}
        <section
          id="events"
          className="mx-auto max-w-7xl scroll-mt-24 px-6 py-24"
        >
          <SectionHeading
            eyebrow="Discover"
            title="Upcoming Experiences"
            description="Find something worth showing up for."
          />

          {loading ? (
            <div className="border border-white/10 bg-charcoal p-12 text-center text-white/50">
              Loading upcoming experiences...
            </div>
          ) : error ? (
            <div className="border border-flame/40 bg-flame/10 p-8 text-center text-sm text-flame">
              {error}
            </div>
          ) : events.length === 0 ? (
            <div className="border border-white/10 bg-charcoal p-12 text-center text-white/50">
              No published events available right now. Check back soon!
            </div>
          ) : (
            <>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>

              {pagination.total_pages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-4">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="border border-white/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/80 hover:border-flame hover:text-flame disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-white/50">
                    Page {pagination.page} of {pagination.total_pages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= pagination.total_pages}
                    onClick={() => setPage((p) => p + 1)}
                    className="border border-white/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/80 hover:border-flame hover:text-flame disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        <About />
        <HowItWorks />
        <HostCTA />
        <FAQ />
      </main>

      <Footer />
    </div>
  )
}

export default Home
