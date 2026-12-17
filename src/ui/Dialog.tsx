import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export function Dialog({ title, children, onClose, busy = false, compact = false }: {
  title: string; children: ReactNode; onClose: () => void; busy?: boolean; compact?: boolean
}) {
  const headingId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const element = dialog.current!
    const previous = document.activeElement
    element.showModal()
    heading.current?.focus()
    return () => {
      element.close()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])
  return <dialog ref={dialog} aria-labelledby={headingId} className={compact ? 'dialog compact' : 'dialog'}
    onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
    <div className="dialog-heading">
      <h2 id={headingId} ref={heading} tabIndex={-1}>{title}</h2>
      <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose} disabled={busy}><X size={20} /></button>
    </div>
    {children}
  </dialog>
}
