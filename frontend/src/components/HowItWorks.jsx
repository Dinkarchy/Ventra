import SectionHeading from './SectionHeading'

const steps = [
  {
    number: '01',
    title: 'Discover',
    text: 'Browse upcoming events by category, date and location, and find the ones that fit you.',
  },
  {
    number: '02',
    title: 'Register',
    text: 'Open an event, check the details and reserve your spot while places are available.',
  },
  {
    number: '03',
    title: 'Show up',
    text: 'Arrive, connect and be part of something that stays with you.',
  },
]

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-y border-white/10 bg-charcoal"
    >
      <div className="mx-auto max-w-7xl px-6 py-24">
        <SectionHeading
          eyebrow="Process"
          title="How it works"
          description="Three steps from curious to in the room."
        />

        <ol className="grid gap-10 md:grid-cols-3 md:gap-0">
          {steps.map((step, index) => (
            <li
              key={step.number}
              className={`md:px-8 ${
                index === 0 ? 'md:pl-0' : 'md:border-l md:border-white/10'
              }`}
            >
              <p className="font-display text-7xl font-extrabold leading-none text-flame">
                {step.number}
              </p>
              <h3 className="mt-6 font-display text-2xl font-extrabold uppercase">
                {step.title}
              </h3>
              <p className="mt-3 max-w-xs leading-relaxed text-white/60">
                {step.text}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default HowItWorks