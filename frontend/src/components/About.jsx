import SectionHeading from './SectionHeading'

const pillars = [
  {
    title: 'Curated',
    text: 'Events chosen for substance, not volume. Fewer listings, better rooms.',
  },
  {
    title: 'Simple',
    text: 'Find an event, register and show up. No clutter in between.',
  },
  {
    title: 'Community-first',
    text: 'Built around the people who gather, not just the tickets sold.',
  },
]

function About() {
  return (
    <section id="about" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-24">
      <SectionHeading eyebrow="About" title="About Ventra" />

      <div className="grid gap-16 lg:grid-cols-2">
        <p className="font-display text-2xl font-semibold leading-snug text-white sm:text-3xl">
          VENTRA is a home for events worth showing up for. We bring
          organizers and audiences together around experiences that stay with
          you long after they end.
        </p>

        <ul className="divide-y divide-white/10 border-y border-white/10">
          {pillars.map((pillar) => (
            <li
              key={pillar.title}
              className="flex flex-col gap-2 py-6 sm:flex-row sm:gap-10"
            >
              <p className="font-display text-lg font-extrabold uppercase text-flame sm:w-44 sm:shrink-0">
                {pillar.title}
              </p>
              <p className="text-white/60">{pillar.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default About