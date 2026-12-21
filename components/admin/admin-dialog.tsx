"use client"

import { useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { errorMessage } from "./error-message"
import { ErrorNote } from "./form-field"

/**
 * Dialog of the admin pages: serif title, scrolls inside the screen on a
 * phone. While `locked` (a save is running) it cannot be dismissed.
 */
export function AdminDialog({
  open,
  onClose,
  locked,
  title,
  description,
  wide,
  children,
}: {
  open: boolean
  onClose: () => void
  locked?: boolean
  title: string
  description: ReactNode
  wide?: boolean
  children: ReactNode
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !locked) onClose()
      }}
    >
      <DialogContent
        className={cn("max-h-[92dvh] gap-5 overflow-y-auto bg-card", wide && "sm:max-w-xl")}
      >
        <DialogHeader className="space-y-2 pr-8 text-left">
          <DialogTitle className="font-serif text-xl font-normal leading-tight">
            {title}
          </DialogTitle>
          <DialogDescription className="leading-relaxed">{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

/**
 * Bottom of a dialog: the error of the last attempt and the buttons. Stays in
 * view while a long form scrolls, so a failed save is never out of sight.
 */
export function DialogActions({
  error,
  children,
}: {
  error: string | null
  children: ReactNode
}) {
  return (
    // -bottom-6: sticky offsets start inside the dialog's padding, so 0 would
    // leave the bar floating 24px above the bottom edge
    <div className="sticky -bottom-6 -mx-6 -mb-6 space-y-3 border-t bg-card px-6 py-4">
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{children}</div>
    </div>
  )
}

/**
 * Asks before something that cannot be undone. Stays open, with the reason,
 * when `onConfirm` fails.
 */
export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  pendingLabel,
  onConfirm,
}: {
  open: boolean
  onClose: () => void
  title: string
  description: ReactNode
  confirmLabel: string
  pendingLabel: string
  onConfirm: () => Promise<void>
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirm = async () => {
    setPending(true)
    setError(null)
    try {
      await onConfirm()
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  return (
    <AdminDialog
      open={open}
      onClose={onClose}
      locked={pending}
      title={title}
      description={description}
    >
      <DialogActions error={error}>
        <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
          Cancelar
        </Button>
        <Button type="button" variant="destructive" onClick={confirm} disabled={pending}>
          {pending ? pendingLabel : confirmLabel}
        </Button>
      </DialogActions>
    </AdminDialog>
  )
}
