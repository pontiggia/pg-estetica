"use client"

import { useCallback, useState } from "react"

/**
 * State of a dialog that works on one item (the row being edited or deleted).
 * The item is kept while the dialog closes, so its content does not change
 * during the closing animation. `key` changes on every opening: pass it as
 * the dialog's React key so each opening starts with a clean form.
 */
export function useDialogTarget<T>() {
  const [state, setState] = useState<{ open: boolean; target: T | null; key: number }>({
    open: false,
    target: null,
    key: 0,
  })

  const show = useCallback(
    (target: T) => setState((prev) => ({ open: true, target, key: prev.key + 1 })),
    [],
  )
  const close = useCallback(() => setState((prev) => ({ ...prev, open: false })), [])

  return { ...state, show, close }
}
