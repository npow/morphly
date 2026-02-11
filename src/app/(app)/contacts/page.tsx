"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import {
  Search,
  Users,
  Mail,
  MessageSquare,
  BarChart3,
  User,
  Building2,
  Clock,
  Sparkles,
  RefreshCw,
} from "lucide-react"
import { format, formatDistanceToNow } from "date-fns"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/ui/empty-state"
import { cn } from "@/lib/utils"
import { RadarChart } from "@/components/radar-chart"
import type { Contact, StyleProfile } from "@/types"

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function extractInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

// ---------------------------------------------------------------------------
// Contact list item
// ---------------------------------------------------------------------------

function ContactListItem({
  contact,
  isSelected,
  onClick,
}: {
  contact: Contact & { styleProfile?: StyleProfile }
  isSelected: boolean
  onClick: () => void
}) {
  const initials = extractInitials(contact.displayName)
  const profile = contact.styleProfile ?? null

  return (
    <button
      onClick={onClick}
      className={cn(
        "group flex w-full items-center gap-3 border-b border-border px-4 py-3 text-left transition-colors",
        isSelected ? "bg-accent/5 border-l-2 border-l-accent" : "hover:bg-muted/50"
      )}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-medium text-accent-foreground">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {contact.displayName}
          </span>
          {profile && (
            <span className="shrink-0 text-[10px] text-muted-foreground">
              {profile.dataPoints} msgs
            </span>
          )}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {contact.identities.email[0]}
        </p>
      </div>
    </button>
  )
}

// ---------------------------------------------------------------------------
// Style profile detail panel
// ---------------------------------------------------------------------------

function StyleProfileDetail({
  contact,
  profile,
}: {
  contact: Contact
  profile: StyleProfile
}) {
  const initials = extractInitials(contact.displayName)
  const metadata = contact.metadata as Record<string, string>

  return (
    <div className="h-full overflow-y-auto">
      {/* Header */}
      <div className="border-b border-border px-6 py-6">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-medium text-accent-foreground">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-foreground">
              {contact.displayName}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Mail size={11} />
                {contact.identities.email[0]}
              </span>
              {contact.identities.slack[0] && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MessageSquare size={11} />
                  {contact.identities.slack[0]}
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge variant="secondary" className="text-[10px]">
                {contact.relationship}
              </Badge>
              {metadata.department && (
                <Badge variant="outline" className="text-[10px]">
                  <Building2 size={9} className="mr-0.5" />
                  {metadata.department}
                </Badge>
              )}
              {metadata.title && (
                <Badge variant="outline" className="text-[10px]">
                  <User size={9} className="mr-0.5" />
                  {metadata.title}
                </Badge>
              )}
              {metadata.company && (
                <Badge variant="outline" className="text-[10px]">
                  <Building2 size={9} className="mr-0.5" />
                  {metadata.company}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Profile metadata */}
      <div className="border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <Sparkles size={14} className="text-accent" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Style Profile
          </h3>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Source</p>
            <Badge
              variant="secondary"
              className={cn(
                "mt-0.5 text-[10px]",
                profile.source === "email+slack"
                  ? "bg-violet-500/10 text-violet-600"
                  : profile.source === "slack"
                    ? "bg-blue-500/10 text-blue-600"
                    : "bg-emerald-500/10 text-emerald-600"
              )}
            >
              {profile.source === "email+slack"
                ? "Email + Slack"
                : profile.source === "slack"
                  ? "Slack"
                  : profile.source === "email"
                    ? "Email"
                    : profile.source}
            </Badge>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Confidence</p>
            <p className="text-sm font-medium text-foreground">
              {Math.round(profile.confidence * 100)}%
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Data Points</p>
            <p className="text-sm font-medium text-foreground">
              {profile.dataPoints}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Last Updated</p>
            <p className="text-sm font-medium text-foreground">
              {formatDistanceToNow(new Date(profile.lastUpdated), {
                addSuffix: true,
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Style dimensions — radar chart */}
      <div className="border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <BarChart3 size={14} className="text-accent" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Style Dimensions
          </h3>
        </div>
        <div className="mt-4 flex justify-center">
          <RadarChart
            size={220}
            dimensions={[
              { label: "Analytical", value: profile.dimensions.analyticalThinking },
              { label: "Clout", value: profile.dimensions.clout },
              { label: "Authentic", value: profile.dimensions.authenticity },
              { label: "Tone", value: profile.dimensions.emotionalTone },
              { label: "Formal", value: profile.dimensions.formality },
              { label: "Concise", value: profile.dimensions.conciseness },
            ]}
          />
        </div>
      </div>

      {/* Writing patterns */}
      <div className="px-6 py-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Writing Patterns
        </h3>
        <div className="mt-3 space-y-3">
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Greeting Style</p>
            <p className="mt-0.5 font-mono text-sm text-foreground">
              {profile.patterns.greetingStyle || "(no greeting)"}
            </p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Sign-off Style</p>
            <p className="mt-0.5 font-mono text-sm text-foreground">
              {profile.patterns.signoffStyle || "(no sign-off)"}
            </p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Preferred Format</p>
            <p className="mt-0.5 text-sm text-foreground">
              {profile.patterns.preferredFormat}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">Avg. Sentence</p>
              <p className="mt-0.5 text-sm font-medium text-foreground">
                {profile.patterns.averageSentenceLength} words
              </p>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">Avg. Message</p>
              <p className="mt-0.5 text-sm font-medium text-foreground">
                {profile.patterns.averageMessageLength} chars
              </p>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">Response Time</p>
              <p className="mt-0.5 text-sm font-medium text-foreground">
                {profile.patterns.typicalResponseTime < 3600
                  ? `${Math.round(profile.patterns.typicalResponseTime / 60)}m`
                  : `${Math.round(profile.patterns.typicalResponseTime / 3600)}h`}
              </p>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">Uses Lists</p>
              <p className="mt-0.5 text-sm font-medium text-foreground">
                {profile.patterns.usesBulletPoints ? "Bullets" : ""}
                {profile.patterns.usesBulletPoints && profile.patterns.usesNumberedLists ? " + " : ""}
                {profile.patterns.usesNumberedLists ? "Numbered" : ""}
                {!profile.patterns.usesBulletPoints && !profile.patterns.usesNumberedLists ? "Rarely" : ""}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Contact list skeleton
// ---------------------------------------------------------------------------

function ContactListSkeleton() {
  return (
    <div className="space-y-0">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3 w-44" />
          </div>
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Profile detail skeleton
// ---------------------------------------------------------------------------

function ProfileDetailSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-start gap-4">
        <Skeleton className="h-14 w-14 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-3 w-48" />
          <div className="flex gap-1.5">
            <Skeleton className="h-4 w-16 rounded-full" />
            <Skeleton className="h-4 w-20 rounded-full" />
          </div>
        </div>
      </div>
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-1.5 w-full rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Contacts page
// ---------------------------------------------------------------------------

type ContactWithProfile = Contact & { styleProfile?: StyleProfile }

export default function ContactsPage() {
  const [contacts, setContacts] = useState<ContactWithProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)

  // Fetch contacts from API
  const fetchContacts = useCallback(() => {
    setLoading(true)
    fetch("/api/contacts")
      .then((res) => res.json())
      .then((data) => setContacts(data.contacts ?? []))
      .catch(() => setContacts([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchContacts()
  }, [fetchContacts])

  // Sync from Slack
  async function handleSlackSync() {
    setIsSyncing(true)
    setSyncError(null)
    try {
      const res = await fetch("/api/slack/sync-profiles", { method: "POST" })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? `Sync failed (${res.status})`)
      }
      fetchContacts()
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "Sync failed")
    } finally {
      setIsSyncing(false)
    }
  }

  // Filtered contacts
  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) return contacts
    const q = searchQuery.toLowerCase()
    return contacts.filter(
      (c) =>
        c.displayName.toLowerCase().includes(q) ||
        c.identities.email.some((e) => e.toLowerCase().includes(q)) ||
        c.relationship.toLowerCase().includes(q)
    )
  }, [contacts, searchQuery])

  const selectedContact = contacts.find((c) => c.id === selectedContactId)
  const selectedProfile = selectedContact?.styleProfile ?? null

  return (
    <div className="flex h-full">
      {/* Contact list panel */}
      <div
        className={cn(
          "flex h-full flex-col border-r border-border",
          selectedContact ? "hidden w-72 lg:flex" : "w-full lg:w-72"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">Contacts</h2>
            <Badge variant="secondary" className="text-[10px]">
              {contacts.length}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSlackSync}
            disabled={isSyncing}
            className="gap-1.5 text-xs"
          >
            <RefreshCw size={12} className={cn(isSyncing && "animate-spin")} />
            {isSyncing ? "Syncing..." : "Sync from Slack"}
          </Button>
        </div>

        {/* Search */}
        <div className="border-b border-border px-3 py-2">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search contacts..."
              className="h-8 pl-8 text-xs"
            />
          </div>
        </div>

        {/* Contact list */}
        <div className="flex-1 overflow-y-auto">
          {syncError && (
            <div className="border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400">
              {syncError}
            </div>
          )}
          {loading ? (
            <ContactListSkeleton />
          ) : filteredContacts.length === 0 ? (
            <EmptyState
              icon={Users}
              title={searchQuery ? "No contacts found" : "No contacts yet"}
              description={
                searchQuery
                  ? "Try adjusting your search"
                  : "Click \"Sync from Slack\" to import contacts, or connect Slack in Settings first"
              }
            />
          ) : (
            filteredContacts.map((contact) => (
              <ContactListItem
                key={contact.id}
                contact={contact}
                isSelected={selectedContactId === contact.id}
                onClick={() => setSelectedContactId(contact.id)}
              />
            ))
          )}
        </div>
      </div>

      {/* Detail panel */}
      <div
        className={cn(
          "flex-1",
          !selectedContact && "hidden lg:flex"
        )}
      >
        {loading ? (
          <ProfileDetailSkeleton />
        ) : selectedContact && selectedProfile ? (
          <StyleProfileDetail
            contact={selectedContact}
            profile={selectedProfile}
          />
        ) : selectedContact && !selectedProfile ? (
          <div className="flex h-full items-center justify-center">
            <EmptyState
              icon={BarChart3}
              title="No style profile yet"
              description="Morphly needs more data to build a style profile for this contact"
            />
          </div>
        ) : (
          <div className="flex h-full items-center justify-center">
            <EmptyState
              icon={User}
              title="Select a contact"
              description="Choose a contact to view their communication style profile"
            />
          </div>
        )}
      </div>
    </div>
  )
}
