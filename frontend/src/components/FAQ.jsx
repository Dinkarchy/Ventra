import { useState } from 'react'
import { Plus, Minus } from 'lucide-react'
import SectionHeading from './SectionHeading'

const faqs = [
  {
    question: 'What is VENTRA?',
    answer:
      'VENTRA is an event discovery and registration platform. Browse upcoming events, see the details and reserve your place.',
  },
  {
    question: 'How do I find events?',
    answer:
      'Head to the Upcoming Experiences section on the home page. Each event card shows its category, date, time, location and how many spots are left.',
  },
  {
    question: 'How do I register for an event?',
    answer:
      'Open the event with View Details and follow the registration steps on its page. Registration is still being built, so this will be updated when it is live.',
  },
  {
    question: 'Can I host my own event?',
    answer:
      'Yes, that is the plan. Organizers will log in, create an event and set its capacity. The organizer area is under development.',
  },
  {
    question: 'What does "spots left" mean?',
    answer:
      'Every event has a fixed capacity set by its organizer. The number shows how many places are still available.',
  },
]

function FAQ() {
  const [openIndex, setOpenIndex] = useState(0)

  const toggle = (index) => {
    setOpenIndex((current) => (current === index ? -1 : index))
  }

  return (
    <section id="faq" className="mx-auto max-w-4xl px-6 py-24">
      <SectionHeading eyebrow="FAQ" title="Questions" />

      <div className="space-y-3">
        {faqs.map((item, index) => {
          const isOpen = openIndex === index

          return (
            <div
              key={item.question}
              className={`border bg-charcoal transition-colors duration-200 ${
                isOpen ? 'border-flame' : 'border-white/10 hover:border-white/30'
              }`}
            >
              <h3>
                <button
                  type="button"
                  onClick={() => toggle(index)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${index}`}
                  id={`faq-button-${index}`}
                  className="flex w-full items-center justify-between gap-6 px-6 py-5 text-left"
                >
                  <span className="font-display text-lg font-semibold sm:text-xl">
                    {item.question}
                  </span>
                  {isOpen ? (
                    <Minus size={22} className="shrink-0 text-flame" aria-hidden="true" />
                  ) : (
                    <Plus size={22} className="shrink-0 text-white/60" aria-hidden="true" />
                  )}
                </button>
              </h3>

              {isOpen && (
                <div
                  id={`faq-panel-${index}`}
                  role="region"
                  aria-labelledby={`faq-button-${index}`}
                  className="px-6 pb-6 leading-relaxed text-white/60"
                >
                  {item.answer}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default FAQ