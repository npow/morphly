"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ContactOption {
  id: string
  displayName: string
  email: string
  relationship: string
  metadata: Record<string, unknown>
  styleSummary?: string[] // e.g. ["Formal", "Structured"]
  dimensions?: {
    analyticalThinking: number
    clout: number
    authenticity: number
    emotionalTone: number
    formality: number
    conciseness: number
  }
}

interface ContactAutocompleteProps {
  selected: ContactOption[]
  onChange: (contacts: ContactOption[]) => void
  placeholder?: string
  className?: string
}

// ---------------------------------------------------------------------------
// Dimension labels
// ---------------------------------------------------------------------------

function getStyleBadges(contact: ContactOption): string[] {
  if (contact.styleSummary?.length) return contact.styleSummary
  if (!contact.dimensions) return []
  const badges: string[] = []
  const d = contact.dimensions
  badges.push(d.formality >= 0.6 ? "Formal" : d.formality <= 0.3 ? "Casual" : "Balanced")
  badges.push(d.conciseness >= 0.6 ? "Concise" : d.conciseness <= 0.3 ? "Verbose" : "Moderate")
  if (d.analyticalThinking >= 0.7) badges.push("Analytical")
  if (d.clout >= 0.7) badges.push("Assertive")
  return badges
}

// ---------------------------------------------------------------------------
// Contact autocomplete
// ---------------------------------------------------------------------------

export function ContactAutocomplete({
  selected,
  onChange,
  placeholder = "Search contacts...",
  className,
}: ContactAutocompleteProps) {
  const [query, setQuery] = useState("")
  const [options, setOptions] = useState<ContactOption[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [highlightIndex, setHighlightIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Fetch contacts
  const fetchContacts = useCallback(async (search: string) => {
    try {
      const params = new URLSearchParams({ search, limit: "10" })
      const res = await fetch(`/api/contacts?${params}`)
      if (!res.ok) return
      const data = await res.json()

      const mapped: ContactOption[] = (data.contacts ?? []).map(
        (c: {
          id: string
          displayName: string
          identities: { email: string[] }
          relationship: string
          metadata: Record<string, unknown>
          styleProfile?: {
            dimensions?: {
              analyticalThinking: number
              clout: number
              authenticity: number
              emotionalTone: number
              formality: number
              conciseness: number
            }
          }
        }) => ({
          id: c.id,
          displayName: c.displayName,
          email: c.identities?.email?.[0] ?? "",
          relationship: c.relationship,
          metadata: c.metadata,
          dimensions: c.styleProfile?.dimensions
            ? {
                analyticalThinking: c.styleProfile.dimensions.analyticalThinking,
                clout: c.styleProfile.dimensions.clout,
                authenticity: c.styleProfile.dimensions.authenticity,
                emotionalTone: c.styleProfile.dimensions.emotionalTone,
                formality: c.styleProfile.dimensions.formality,
                conciseness: c.styleProfile.dimensions.conciseness,
              }
            : undefined,
        })
      )

      // Filter out already-selected
      const selectedIds = new Set(selected.map((s) => s.id))
      setOptions(mapped.filter((o) => !selectedIds.has(o.id)))
    } catch {
      // ignore
    }
  }, [selected])

  // Debounced search
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      fetchContacts(query)
    }, 200)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query, fetchContacts])

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  function handleSelect(contact: ContactOption) {
    onChange([...selected, contact])
    setQuery("")
    setIsOpen(false)
    setHighlightIndex(0)
    inputRef.current?.focus()
  }

  function handleRemove(contactId: string) {
    onChange(selected.filter((c) => c.id !== contactId))
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setHighlightIndex((prev) => Math.min(prev + 1, options.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setHighlightIndex((prev) => Math.max(prev - 1, 0))
    } else if (e.key === "Enter" && options[highlightIndex]) {
      e.preventDefault()
      handleSelect(options[highlightIndex])
    } else if (
      e.key === "Backspace" &&
      query === "" &&
      selected.length > 0
    ) {
      handleRemove(selected[selected.length - 1].id)
    } else if (e.key === "Escape") {
      setIsOpen(false)
    }
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {/* Input area with chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {selected.map((contact) => (
          <span
            key={contact.id}
            className="inline-flex items-center gap-1 rounded-md bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent"
          >
            {contact.displayName}
            <button
              onClick={() => handleRemove(contact.id)}
              className="text-accent/60 transition-colors hover:text-accent"
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setIsOpen(true)
            setHighlightIndex(0)
          }}
          onFocus={() => {
            setIsOpen(true)
            fetchContacts(query)
          }}
          onKeyDown={handleKeyDown}
          placeholder={selected.length === 0 ? placeholder : "Add more..."}
          className="min-w-[120px] flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
      </div>

      {/* Dropdown */}
      {isOpen && options.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-lg border border-border bg-card shadow-lg">
          {options.map((contact, i) => {
            const badges = getStyleBadges(contact)
            return (
              <button
                key={contact.id}
                onClick={() => handleSelect(contact)}
                onMouseEnter={() => setHighlightIndex(i)}
                className={cn(
                  "flex w-full flex-col gap-0.5 px-3 py-2.5 text-left transition-colors",
                  i === highlightIndex ? "bg-accent/10" : "hover:bg-muted/50"
                )}
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/10 text-[10px] font-semibold text-accent">
                    {contact.displayName
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {contact.displayName}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {contact.email}
                  </span>
                </div>
                {badges.length > 0 && (
                  <div className="ml-8 flex flex-wrap gap-1">
                    {badges.map((badge) => (
                      <Badge
                        key={badge}
                        variant="secondary"
                        className="text-[9px] px-1.5 py-0"
                      >
                        {badge}
                      </Badge>
                    ))}
                  </div>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
