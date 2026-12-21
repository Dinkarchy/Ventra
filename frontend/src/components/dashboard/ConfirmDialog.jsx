import { useEffect, useRef } from 'react'

// Native <dialog>: gives focus trapping, Esc handling and focus return for free.
// Cancel/Close is first in the DOM, so it receives focus first (safer for destructive actions).
function ConfirmDialog({ open, title, children, confirmLabel, onConfirm, onCancel }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onCancel()
      }}
      className="m-auto w-[min(92vw,28rem)] border border-white/10 bg-charcoal p-0 text-white backdrop:bg-black/70"
    >
      <div className="p-7">
        <h2 id="dialog-title" className="font-display text-2xl font-extrabold uppercase">
          {title}
        </h2>
        <p className="mt-4 leading-relaxed text-white/60">{children}</p>

        <div className="mt-8 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-flame hover:text-flame"
          >
            {confirmLabel ? 'Cancel' : 'Close'}
          </button>
          {confirmLabel && (
            <button
              type="button"
              onClick={onConfirm}
              className="rounded-full bg-flame px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-obsidian"
            >
              {confirmLabel}
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}

export default ConfirmDialog