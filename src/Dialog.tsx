import { useEffect, useRef, type ReactNode } from 'react'

export function Dialog({ children, close, label, className = '' }: {
  children: ReactNode
  close: () => void
  label: string
  className?: string
}) {
  const modal = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = modal.current!
    element.showModal()
    element.querySelector<HTMLInputElement>('input')?.focus()
    return () => element.close()
  }, [])
  return (
    <dialog className={className} ref={modal} aria-label={label} onCancel={event => { event.preventDefault(); close() }}
      onClick={event => { if (event.target === modal.current) close() }}>
      <div className="dialog-body">{children}</div>
    </dialog>
  )
}
