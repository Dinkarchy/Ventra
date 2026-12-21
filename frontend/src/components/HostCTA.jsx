import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

function HostCTA() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-24">
      <div className="bg-flame px-8 py-16 text-obsidian sm:px-14 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] sm:text-sm">
          For organizers
        </p>

        <h2 className="mt-6 max-w-3xl font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-5xl md:text-7xl">
          Got something worth gathering for?
        </h2>

        <p className="mt-8 max-w-xl text-lg leading-relaxed text-obsidian/80">
          Host your event on VENTRA, set your capacity and let people
          register.
        </p>

        <Link
          to="/login"
          className="group mt-10 inline-flex items-center gap-2 rounded-full bg-obsidian px-8 py-4 font-semibold text-white transition-colors duration-200 hover:bg-white hover:text-obsidian"
        >
          Host an Event
          <ArrowUpRight
            size={20}
            className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </Link>
      </div>
    </section>
  )
}

export default HostCTA