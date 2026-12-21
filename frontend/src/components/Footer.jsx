import { Link } from 'react-router-dom'

const exploreLinks = [
  { label: 'Home', to: '/' },
  { label: 'Explore Events', to: '/#events' },
  { label: 'About', to: '/#about' },
  { label: 'How it works', to: '/#how-it-works' },
  { label: 'FAQ', to: '/#faq' },
]

const organizerLinks = [
  { label: 'Organizer Login', to: '/login' },
  { label: 'Host an Event', to: '/login' },
]

const linkStyle =
  'text-white/60 transition-colors duration-200 hover:text-flame'

function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto max-w-7xl px-6 pb-8 pt-16">
        <div className="grid gap-12 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Link
              to="/"
              className="font-display text-5xl font-extrabold tracking-tight sm:text-6xl"
            >
              VENTRA<span className="text-flame">.</span>
            </Link>
            <p className="mt-4 max-w-xs text-white/50">
              Where Experiences Begin.
            </p>
          </div>

          <nav aria-label="Explore">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-flame">
              Explore
            </p>
            <ul className="mt-5 space-y-3">
              {exploreLinks.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className={linkStyle}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Organizers">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-flame">
              Organizers
            </p>
            <ul className="mt-5 space-y-3">
              {organizerLinks.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className={linkStyle}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="mt-16 border-t border-white/10 pt-6 text-sm text-white/40">
          © {year} VENTRA. All rights reserved.
        </p>
      </div>
    </footer>
  )
}

export default Footer