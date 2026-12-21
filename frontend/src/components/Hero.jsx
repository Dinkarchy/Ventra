import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-white/10">
      {/* Soft brand glow (decorative) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-flame/10 blur-3xl"
      />

      <div className="relative mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-7xl flex-col justify-center px-6 py-20">
        <p className="flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.3em] text-flame sm:text-sm">
          <span aria-hidden="true" className="h-px w-12 bg-flame" />
          Where Experiences Begin.
        </p>

        <h1 className="mt-8 font-display text-[clamp(2.75rem,10.5vw,8.5rem)] font-extrabold uppercase leading-[0.9] tracking-tighter">
          Find your
          <br />
          next
          <br />
          <span className="text-flame">Experience.</span>
        </h1>

        <p className="mt-10 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">
          Discover events, connect with communities and be part of
          experiences that stay with you long after they end.
        </p>

        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            to="/#events"
            className="group inline-flex items-center gap-2 rounded-full bg-flame px-8 py-4 font-semibold text-white transition-colors duration-200 hover:bg-white hover:text-obsidian"
          >
            Explore Events
            <ArrowUpRight
              size={20}
              className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </Link>

          <Link
            to="/login"
            className="inline-flex items-center rounded-full bg-white px-8 py-4 font-semibold text-obsidian transition-colors duration-200 hover:bg-flame hover:text-white"
          >
            Host an Event
          </Link>
        </div>
      </div>
    </section>
  )
}

export default Hero