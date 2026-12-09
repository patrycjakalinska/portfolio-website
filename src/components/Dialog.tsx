import { useEffect, useRef } from 'react'

/** Native <dialog>: focus trap, Esc, and focus return come from the browser. */
export default function Dialog({ open, onClose, labelledBy, className = '', children }: { open: boolean; onClose: () => void; labelledBy: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} className={`detail-dialog ${className}`} aria-labelledby={labelledBy} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      {open && <div className="dialog-inner">
        <button className="dialog-close contrast" aria-label="Close" onClick={onClose}>×</button>
        {children}
      </div>}
    </dialog>
  )
}
