function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
      <div>
        {eyebrow && (
          <p className="mb-4 flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.3em] text-flame sm:text-sm">
            <span aria-hidden="true" className="h-px w-10 bg-flame" />
            {eyebrow}
          </p>
        )}

        <h2 className="font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight sm:text-5xl md:text-6xl">
          {title}
          <span className="text-flame">.</span>
        </h2>
      </div>

      {description && (
        <p className="max-w-sm text-base text-white/50 sm:text-lg">
          {description}
        </p>
      )}
    </div>
  )
}

export default SectionHeading