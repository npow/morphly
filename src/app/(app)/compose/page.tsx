"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Sparkles, Users } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import {
  ContactAutocomplete,
  type ContactOption,
} from "@/components/contact-autocomplete"
import { RadarChart } from "@/components/radar-chart"
import type { EmailInvariant } from "@/types"

// ---------------------------------------------------------------------------
// Render card for a single recipient
// ---------------------------------------------------------------------------

interface RenderResult {
  contactId: string
  html: string
  plainText: string
}

function RecipientRenderCard({
  contact,
  render,
  isRendering,
}: {
  contact: ContactOption
  render: RenderResult | null
  isRendering: boolean
}) {
  const initials = contact.displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
  return (
    <div className="rounded-lg border border-border bg-card">
      {/* Card header */}
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/10 text-xs font-semibold text-accent">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">
            {contact.displayName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {contact.email}
          </p>
        </div>
      </div>

      {/* Style radar */}
      {contact.dimensions && (
        <div className="flex justify-center border-b border-border py-2">
          <RadarChart
            size={130}
            dimensions={[
              { label: "Analytical", value: contact.dimensions.analyticalThinking ?? 0.5 },
              { label: "Clout", value: contact.dimensions.clout ?? 0.5 },
              { label: "Authentic", value: contact.dimensions.authenticity ?? 0.5 },
              { label: "Tone", value: contact.dimensions.emotionalTone ?? 0.5 },
              { label: "Formal", value: contact.dimensions.formality ?? 0.5 },
              { label: "Concise", value: contact.dimensions.conciseness ?? 0.5 },
            ]}
          />
        </div>
      )}

      {/* Rendered content */}
      <div className="px-4 py-3">
        {isRendering ? (
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner size={18} className="mr-2" />
            <span className="text-xs text-muted-foreground">
              Adapting to {contact.displayName.split(" ")[0]}&apos;s style...
            </span>
          </div>
        ) : render ? (
          <div
            className="prose prose-sm max-w-none dark:prose-invert prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5"
            dangerouslySetInnerHTML={{ __html: render.html }}
          />
        ) : (
          <p className="py-4 text-center text-xs text-muted-foreground">
            Start typing to see the magic
          </p>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Compose page
// ---------------------------------------------------------------------------

export default function ComposePage() {
  const [toContacts, setToContacts] = useState<ContactOption[]>([])
  const [body, setBody] = useState("")
  const [invariant, setInvariant] = useState<EmailInvariant | null>(null)
  const [isExtracting, setIsExtracting] = useState(false)
  const [renders, setRenders] = useState<Map<string, RenderResult>>(new Map())
  const [renderingContacts, setRenderingContacts] = useState<Set<string>>(
    new Set()
  )
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const renderDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)

  // Auto-resize textarea
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.style.height = "auto"
      bodyRef.current.style.height = `${Math.max(bodyRef.current.scrollHeight, 200)}px`
    }
  }, [body])

  // Debounced invariant extraction
  const extractInvariant = useCallback(
    (value: string) => {
      if (debounceRef.current) clearTimeout(debounceRef.current)

      if (value.length > 50) {
        debounceRef.current = setTimeout(() => {
          setIsExtracting(true)
          fetch("/api/invariant/extract", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              body: value,
              subject: "Draft",
              from: "me",
              to: toContacts.map((c) => c.email),
            }),
          })
            .then((res) => res.json())
            .then((data) => {
              setInvariant(data)
              setIsExtracting(false)
            })
            .catch(() => setIsExtracting(false))
        }, 1000)
      } else {
        setInvariant(null)
        setIsExtracting(false)
      }
    },
    [toContacts]
  )

  // Render for each contact when invariant changes
  const renderForContacts = useCallback(
    (inv: EmailInvariant, contacts: ContactOption[]) => {
      if (renderDebounceRef.current) clearTimeout(renderDebounceRef.current)

      renderDebounceRef.current = setTimeout(() => {
        for (const contact of contacts) {
          setRenderingContacts((prev) => new Set(prev).add(contact.id))

          fetch("/api/render", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              invariant: inv,
              targetContactId: contact.id,
            }),
          })
            .then((res) => res.json())
            .then((data) => {
              setRenders((prev) => {
                const next = new Map(prev)
                next.set(contact.id, {
                  contactId: contact.id,
                  html: data.html,
                  plainText: data.plainText,
                })
                return next
              })
            })
            .catch(() => {})
            .finally(() => {
              setRenderingContacts((prev) => {
                const next = new Set(prev)
                next.delete(contact.id)
                return next
              })
            })
        }
      }, 300)
    },
    []
  )

  // Trigger render when invariant or contacts change
  useEffect(() => {
    if (invariant && toContacts.length > 0) {
      renderForContacts(invariant, toContacts)
    }
  }, [invariant, toContacts, renderForContacts])

  // Cleanup
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      if (renderDebounceRef.current) clearTimeout(renderDebounceRef.current)
    }
  }, [])

  function handleBodyChange(value: string) {
    setBody(value)
    extractInvariant(value)
  }

  return (
    <div className="flex h-full">
      {/* Left panel — recipient picker + message input */}
      <div className="flex w-1/2 min-w-[360px] flex-col border-r border-border">
        {/* Header */}
        <div className="flex items-center gap-2 border-b border-border px-6 py-3">
          <Sparkles size={16} className="text-accent" />
          <h2 className="text-sm font-semibold text-foreground">
            Write your message
          </h2>
        </div>

        {/* Recipients */}
        <div className="border-b border-border px-6 py-3">
          <label className="mb-2 block text-xs font-medium text-muted-foreground">
            Recipients
          </label>
          <ContactAutocomplete
            selected={toContacts}
            onChange={setToContacts}
            placeholder="Search contacts to add recipients..."
          />
        </div>

        {/* Textarea */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <textarea
            ref={bodyRef}
            value={body}
            onChange={(e) => handleBodyChange(e.target.value)}
            placeholder="Write your message here. Morphly will extract the semantic core and adapt it for each recipient's communication style..."
            className="w-full resize-none bg-transparent text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
            style={{ minHeight: "200px" }}
          />
        </div>

        {/* Footer: character count + extraction status */}
        <div className="flex items-center justify-between border-t border-border px-6 py-2">
          <span className="text-xs text-muted-foreground">
            {body.length} characters
          </span>
          {isExtracting && (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <LoadingSpinner size={10} />
              Extracting...
            </span>
          )}
          {!isExtracting && invariant && (
            <span className="flex items-center gap-1 text-xs text-accent">
              <Sparkles size={10} />
              Invariant extracted
            </span>
          )}
        </div>
      </div>

      {/* Right panel — side-by-side render cards */}
      <div className="flex flex-1 flex-col">
        {/* Header */}
        <div className="flex items-center gap-2 border-b border-border px-6 py-3">
          <Users size={16} className="text-muted-foreground" />
          <h2 className="text-sm font-semibold text-foreground">
            Style-Adapted Previews
          </h2>
          {toContacts.length > 0 && (
            <Badge variant="secondary" className="text-[10px]">
              {toContacts.length}
            </Badge>
          )}
        </div>

        {/* Render cards */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {toContacts.length === 0 && !body.trim() && (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Users size={20} className="text-muted-foreground" />
              </div>
              <h3 className="text-sm font-medium text-foreground">
                Add recipients to see style-adapted previews
              </h3>
              <p className="mt-1.5 max-w-[260px] text-xs leading-relaxed text-muted-foreground">
                Write a message and add recipients. Morphly will show you how your
                message adapts to each person&apos;s communication style.
              </p>
            </div>
          )}

          {toContacts.length === 0 && body.trim() && (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Users size={20} className="text-muted-foreground" />
              </div>
              <h3 className="text-sm font-medium text-foreground">
                Add recipients to see style-adapted previews
              </h3>
              <p className="mt-1.5 max-w-[260px] text-xs leading-relaxed text-muted-foreground">
                Use the recipient picker above the textarea to add contacts.
              </p>
            </div>
          )}

          {toContacts.length > 0 && (
            <div className="space-y-4">
              {toContacts.map((contact) => (
                <RecipientRenderCard
                  key={contact.id}
                  contact={contact}
                  render={renders.get(contact.id) ?? null}
                  isRendering={renderingContacts.has(contact.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
