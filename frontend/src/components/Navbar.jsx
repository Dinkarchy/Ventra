import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'

function Navbar() {
  const [isOpen, setIsOpen] = useState(false)

  const closeMenu = () => setIsOpen(false)

  const desktopLink =
    'text-sm font-medium text-white/60 transition-colors duration-200 hover:text-flame'

  const mobileLink =
    'block border-b border-white/10 py-4 font-display text-2xl font-semibold text-white transition-colors hover:text-flame'

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-obsidian/90 backdrop-blur-xl">
      <nav
        aria-label="Primary"
        className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4"
      >
        {/* Brand logo */}
        <Link
          to="/"
          onClick={closeMenu}
          className="font-display text-2xl font-extrabold tracking-tight text-white"
        >
          VENTRA<span className="text-flame">.</span>
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-8 md:flex">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `text-sm font-medium transition-colors duration-200 hover:text-flame ${
                isActive ? 'text-white' : 'text-white/60'
              }`
            }
          >
            Home
          </NavLink>

          <Link to="/#events" className={desktopLink}>
            Explore Events
          </Link>

          <Link to="/#about" className={desktopLink}>
            About
          </Link>

          <Link to="/login" className={desktopLink}>
            Organizer Login
          </Link>

          <Link
            to="/login"
            className="rounded-full bg-flame px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-white hover:text-obsidian"
          >
            Host an Event
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          aria-controls="mobile-menu"
          aria-label={isOpen ? 'Close menu' : 'Open menu'}
          className="rounded-full p-2 text-white transition-colors hover:text-flame md:hidden"
        >
          {isOpen ? <X size={26} /> : <Menu size={26} />}
        </button>
      </nav>

      {/* Mobile menu panel */}
      {isOpen && (
        <div
          id="mobile-menu"
          className="border-t border-white/10 bg-obsidian px-6 pb-8 pt-2 md:hidden"
        >
          <Link to="/" onClick={closeMenu} className={mobileLink}>
            Home
          </Link>
          <Link to="/#events" onClick={closeMenu} className={mobileLink}>
            Explore Events
          </Link>
          <Link to="/#about" onClick={closeMenu} className={mobileLink}>
            About
          </Link>
          <Link to="/login" onClick={closeMenu} className={mobileLink}>
            Organizer Login
          </Link>

          <Link
            to="/login"
            onClick={closeMenu}
            className="mt-8 block rounded-full bg-flame px-6 py-4 text-center font-semibold text-white transition-colors hover:bg-white hover:text-obsidian"
          >
            Host an Event
          </Link>
        </div>
      )}
    </header>
  )
}

export default Navbar