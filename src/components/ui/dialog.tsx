import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { Button } from './button'

export function Dialog({ title, description, children, onClose, wide = false }:
  { title: string; description?: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const returnFocus = useRef(document.activeElement)
  return <DialogPrimitive.Root open onOpenChange={open => { if (!open) onClose() }}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="dialog-overlay" />
      <DialogPrimitive.Content className={'dialog-content' + (wide ? ' dialog-wide' : '')}
        onPointerDownOutside={event => event.preventDefault()}
        onCloseAutoFocus={event => {
          event.preventDefault()
          if (returnFocus.current instanceof HTMLElement) returnFocus.current.focus()
        }}>
        <div className="dialog-header">
          <div><DialogPrimitive.Title>{title}</DialogPrimitive.Title>
            <DialogPrimitive.Description className={description ? undefined : 'sr-only'}>{description ?? title}</DialogPrimitive.Description></div>
          <DialogPrimitive.Close asChild><Button aria-label="Schliessen" variant="ghost" size="icon"><X size={19} /></Button></DialogPrimitive.Close>
        </div>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
}
