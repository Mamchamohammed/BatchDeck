import { useEffect, useRef, type ReactNode } from 'react'

const glyphs = {
  overview: '\ue80f',
  folder: '\ue8b7',
  settings: '\ue713',
  terminal: '\ue756',
  file: '\ue7c3',
  activity: '\ue9d9',
  warning: '\ue7ba',
  refresh: '\ue72c',
  plus: '\ue710',
  search: '\ue721',
  play: '\ue768',
  stop: '\ue71a',
  edit: '\ue70f',
  more: '\ue712',
  close: '\ue711',
  copy: '\ue8c8',
  arrow: '\ue70d',
  external: '\ue8a7',
  rename: '\ue8ac',
  delete: '\ue74d'
} as const

export type IconName = keyof typeof glyphs

export function Icon({
  name,
  className = ''
}: {
  name: IconName
  className?: string
}): React.JSX.Element {
  return (
    <span className={`glyph ${className}`} aria-hidden="true">
      {glyphs[name]}
    </span>
  )
}

export function IconButton({
  icon,
  label,
  onClick,
  disabled,
  tone = ''
}: {
  icon: IconName
  label: string
  onClick: () => void
  disabled?: boolean
  tone?: string
}): React.JSX.Element {
  return (
    <button
      type="button"
      className={`icon-button ${tone}`}
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  )
}

export function Modal({
  title,
  close,
  children,
  wide
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}): React.JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className={`modal ${wide ? 'modal-wide' : ''}`}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <header className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="text-base font-semibold">{title}</h2>
        <IconButton icon="close" label="Close dialog" onClick={close} />
      </header>
      {children}
    </dialog>
  )
}
