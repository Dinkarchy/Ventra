
import { useEffect } from 'react'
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
import { events } from '../data/events'

function Home() {
  const location = useLocation()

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

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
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
