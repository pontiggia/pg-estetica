"use client"

import { useState } from "react"
import { errorMessage } from "./error-message"

/**
 * On/off switches of a list that save as soon as they are flipped. While a
 * save is in flight the switch shows the new value; if it fails, the switch
 * goes back to what is saved and `error` says why.
 */
export function useSwitchToggle(save: (id: string, value: boolean) => Promise<void>) {
  const [pending, setPending] = useState<Record<string, boolean>>({})
  const [error, setError] = useState<string | null>(null)

  const toggle = async (id: string, value: boolean) => {
    setError(null)
    setPending((prev) => ({ ...prev, [id]: value }))
    try {
      await save(id, value)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setPending((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    }
  }

  return {
    error,
    toggle,
    isPending: (id: string) => id in pending,
    valueOf: (id: string, saved: boolean) => pending[id] ?? saved,
  }
}
