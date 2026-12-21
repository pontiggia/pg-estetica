"use client"

import type { ComponentProps, ReactNode } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

/** Grows the tappable area of a small control (a 24px switch) to 40px */
export const touchTarget = "relative after:absolute after:-inset-2"

/** Message of something that went wrong, read out by screen readers */
export function ErrorNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      role="alert"
      className={cn(
        "rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive",
        className,
      )}
    >
      {children}
    </p>
  )
}

/** Shown next to the buttons when a form is sent with fields to fix */
export const CHECK_FIELDS = "Revisá los campos marcados antes de guardar."

/** Moves the focus (and the scroll) to the control with this id */
export function focusField(id: string) {
  document.getElementById(id)?.focus()
}

interface ControlProps {
  id: string
  "aria-invalid": true | undefined
  "aria-describedby": string | undefined
}

/**
 * Label, control and its hint or error. The control is rendered by the
 * caller, which spreads the props it receives so the label and the note are
 * tied to it.
 */
export function Field({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  optional?: boolean
  hint?: ReactNode
  error?: string | null
  children: (control: ControlProps) => ReactNode
}) {
  const noteId = `${id}-note`
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (opcional)</span>}
      </Label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error || hint ? noteId : undefined,
      })}
      {error ? (
        <p id={noteId} role="alert" className="text-xs leading-relaxed text-destructive">
          {error}
        </p>
      ) : (
        hint && (
          <p id={noteId} className="text-xs leading-relaxed text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

/**
 * Input with a fixed sign before or after the value ("$", "%").
 * `className` sizes the whole control, sign included.
 */
export function AffixInput({
  prefix,
  suffix,
  className,
  ...props
}: Omit<ComponentProps<"input">, "prefix"> & { prefix?: string; suffix?: string }) {
  return (
    <div className={cn("relative", className)}>
      {prefix && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground"
        >
          {prefix}
        </span>
      )}
      <Input className={cn(prefix && "pl-8", suffix && "pr-9")} {...props} />
      {suffix && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
        >
          {suffix}
        </span>
      )}
    </div>
  )
}

/** A setting that is on or off: label and hint on the left, switch on the right */
export function SwitchField({
  id,
  label,
  hint,
  checked,
  onCheckedChange,
}: {
  id: string
  label: string
  hint?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  const hintId = `${id}-hint`
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-1.5">
        <Label htmlFor={id} className="leading-snug">
          {label}
        </Label>
        {hint && (
          <p id={hintId} className="text-xs leading-relaxed text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-describedby={hint ? hintId : undefined}
        className={touchTarget}
      />
    </div>
  )
}

/** One choice among a few, as tiles. Real radio inputs: arrows and space work. */
export function RadioTiles<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  className,
}: {
  legend: string
  name: string
  options: { value: T; title: string; hint?: string }[]
  value: T
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-medium leading-none">{legend}</legend>
      <div className={cn("mt-2 grid gap-2", className)}>
        {options.map((option) => (
          <label
            key={option.value}
            className="relative flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-input bg-card p-3 transition-colors hover:border-brand has-checked:border-blue-text has-checked:bg-blue-pale has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 rounded-full border border-input bg-card transition-[border-width,border-color] peer-checked:border-[5px] peer-checked:border-blue-text"
            />
            <span className="min-w-0 space-y-1">
              <span className="block text-sm font-medium leading-snug">{option.title}</span>
              {option.hint && (
                <span className="block text-xs leading-relaxed text-muted-foreground">
                  {option.hint}
                </span>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
