"use client"

import { useState, useEffect, Suspense } from "react"
import { useSession, signOut } from "next-auth/react"
import { useSearchParams } from "next/navigation"
import {
  Save,
  Check,
  Eye,
  Shield,
  Link2,
  Key,
  RefreshCw,
  LogOut,
  AlertTriangle,
  MessageSquare,
  Loader2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { UserPreferences } from "@/types"

// ---------------------------------------------------------------------------
// Toggle switch
// ---------------------------------------------------------------------------

function Toggle({
  enabled,
  onToggle,
  label,
  description,
}: {
  enabled: boolean
  onToggle: (value: boolean) => void
  label: string
  description?: string
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <button
        onClick={() => onToggle(!enabled)}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors",
          enabled ? "bg-accent" : "bg-muted"
        )}
      >
        <span
          className={cn(
            "inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform",
            enabled ? "translate-x-[18px]" : "translate-x-[3px]"
          )}
        />
      </button>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Number input
// ---------------------------------------------------------------------------

function NumberSetting({
  value,
  onChange,
  label,
  description,
  min,
  max,
  suffix,
}: {
  value: number
  onChange: (value: number) => void
  label: string
  description?: string
  min?: number
  max?: number
  suffix?: string
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          min={min}
          max={max}
          className="h-8 w-16 rounded-md border border-input bg-background px-2 text-right text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
        {suffix && (
          <span className="text-xs text-muted-foreground">{suffix}</span>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Section wrapper
// ---------------------------------------------------------------------------

function SettingsSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ElementType
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section className="border-b border-border pb-6">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10">
          <Icon size={16} className="text-accent" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="divide-y divide-border">{children}</div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Settings skeleton
// ---------------------------------------------------------------------------

function SettingsSkeleton() {
  return (
    <div className="space-y-8 p-8">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <div className="space-y-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, j) => (
              <div key={j} className="flex items-center justify-between py-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-5 w-9 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Settings page
// ---------------------------------------------------------------------------

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  )
}

function SettingsContent() {
  const { data: session } = useSession()
  const searchParams = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // Slack state
  const [slackConnected, setSlackConnected] = useState(false)
  const [slackTeamName, setSlackTeamName] = useState<string | null>(null)
  const [slackSyncing, setSlackSyncing] = useState(false)
  const [slackSyncResult, setSlackSyncResult] = useState<string | null>(null)
  const [slackDisconnecting, setSlackDisconnecting] = useState(false)

  const [preferences, setPreferences] = useState<UserPreferences>({
    userId: "user-001",
    reading: {
      defaultView: "split",
      threadGrouping: true,
      previewLines: 2,
      autoParsing: true,
    },
    composing: {
      defaultStyleProfile: null,
      autoSuggestions: true,
      spellCheck: true,
      signatureId: null,
    },
    privacy: {
      localProcessingOnly: false,
      cacheInvariants: true,
      cacheDurationDays: 30,
      shareAnalytics: false,
    },
  })

  const [apiKey, setApiKey] = useState("")
  const [apiKeyVisible, setApiKeyVisible] = useState(false)

  // Simulate load + check Slack status
  useEffect(() => {
    Promise.all([
      new Promise((resolve) => setTimeout(resolve, 300)),
      fetch("/api/slack/status")
        .then((res) => res.json())
        .then((data) => {
          setSlackConnected(data.connected)
          setSlackTeamName(data.teamName)
        })
        .catch(() => {}),
    ]).then(() => setLoading(false))
  }, [])

  // Check for Slack OAuth callback params
  useEffect(() => {
    const slackParam = searchParams.get("slack")
    if (slackParam === "connected") {
      setSlackConnected(true)
      fetch("/api/slack/status")
        .then((res) => res.json())
        .then((data) => {
          setSlackConnected(data.connected)
          setSlackTeamName(data.teamName)
        })
        .catch(() => {})
    }
  }, [searchParams])

  async function handleSlackDisconnect() {
    setSlackDisconnecting(true)
    try {
      await fetch("/api/slack/disconnect", { method: "POST" })
      setSlackConnected(false)
      setSlackTeamName(null)
    } catch {
      // ignore
    }
    setSlackDisconnecting(false)
  }

  async function handleSlackSync() {
    setSlackSyncing(true)
    setSlackSyncResult(null)
    try {
      const res = await fetch("/api/slack/sync-profiles", { method: "POST" })
      const data = await res.json()
      setSlackSyncResult(
        `Synced ${data.profilesUpdated} profiles from ${data.matched} matched contacts`
      )
    } catch {
      setSlackSyncResult("Sync failed")
    }
    setSlackSyncing(false)
  }

  function handleSave() {
    setSaving(true)
    setTimeout(() => {
      setSaving(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }, 600)
  }

  function updatePrivacy<K extends keyof UserPreferences["privacy"]>(
    key: K,
    value: UserPreferences["privacy"][K]
  ) {
    setPreferences((prev) => ({
      ...prev,
      privacy: { ...prev.privacy, [key]: value },
    }))
  }

  if (loading) return <SettingsSkeleton />

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-8 py-4">
        <div>
          <h1 className="text-lg font-semibold text-foreground">Settings</h1>
          <p className="text-xs text-muted-foreground">
            Manage your Morphly preferences and connected accounts
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="gap-1.5">
          {saved ? (
            <>
              <Check size={14} />
              Saved
            </>
          ) : saving ? (
            <>
              <RefreshCw size={14} className="animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save size={14} />
              Save Changes
            </>
          )}
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl space-y-8 px-8 py-8">
          {/* Connected accounts */}
          <SettingsSection
            icon={Link2}
            title="Connected Accounts"
            description="Connect email and Slack so Morphly can learn communication styles"
          >
            {/* Google Account */}
            <div className="py-3">
              <div className="flex items-center justify-between rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                    <svg className="h-5 w-5" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Google Account
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {session?.user?.email ?? "Not connected"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {session ? (
                    <>
                      <Badge
                        variant="secondary"
                        className="bg-emerald-500/10 text-emerald-600 text-[10px]"
                      >
                        Connected
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-destructive"
                        onClick={() => signOut({ callbackUrl: "/" })}
                      >
                        <LogOut size={12} className="mr-1" />
                        Disconnect
                      </Button>
                    </>
                  ) : (
                    <Badge
                      variant="secondary"
                      className="bg-yellow-500/10 text-yellow-600 text-[10px]"
                    >
                      Demo Mode
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Slack Workspace */}
            <div className="py-3">
              <div className="flex items-center justify-between rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                    <svg className="h-5 w-5" viewBox="0 0 24 24">
                      <path fill="#E01E5A" d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313z"/>
                      <path fill="#36C5F0" d="M8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312z"/>
                      <path fill="#2EB67D" d="M18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zm-1.27 0a2.528 2.528 0 0 1-2.522 2.521 2.528 2.528 0 0 1-2.52-2.521V2.522A2.528 2.528 0 0 1 15.165 0a2.528 2.528 0 0 1 2.521 2.522v6.312z"/>
                      <path fill="#ECB22E" d="M15.165 18.956a2.528 2.528 0 0 1 2.521 2.522A2.528 2.528 0 0 1 15.165 24a2.528 2.528 0 0 1-2.52-2.522v-2.522h2.52zm0-1.27a2.528 2.528 0 0 1-2.52-2.522 2.528 2.528 0 0 1 2.52-2.52h6.313A2.528 2.528 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.521h-6.313z"/>
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Slack Workspace
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {slackConnected && slackTeamName
                        ? slackTeamName
                        : "Not connected"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {slackConnected ? (
                    <>
                      <Badge
                        variant="secondary"
                        className="bg-emerald-500/10 text-emerald-600 text-[10px]"
                      >
                        Connected
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-destructive"
                        onClick={handleSlackDisconnect}
                        disabled={slackDisconnecting}
                      >
                        {slackDisconnecting ? (
                          <Loader2 size={12} className="mr-1 animate-spin" />
                        ) : (
                          <LogOut size={12} className="mr-1" />
                        )}
                        Disconnect
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs"
                      onClick={() => {
                        window.location.href = "/api/slack/connect"
                      }}
                    >
                      <MessageSquare size={12} className="mr-1" />
                      Connect
                    </Button>
                  )}
                </div>
              </div>
              {slackConnected && (
                <div className="mt-3 flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={handleSlackSync}
                    disabled={slackSyncing}
                  >
                    {slackSyncing ? (
                      <Loader2 size={12} className="mr-1.5 animate-spin" />
                    ) : (
                      <RefreshCw size={12} className="mr-1.5" />
                    )}
                    Sync Style Profiles
                  </Button>
                  {slackSyncResult && (
                    <span className="text-xs text-muted-foreground">
                      {slackSyncResult}
                    </span>
                  )}
                </div>
              )}
            </div>
          </SettingsSection>

          {/* API Configuration */}
          <SettingsSection
            icon={Key}
            title="API Configuration"
            description="Configure your AI model API access"
          >
            <div className="py-3">
              <p className="mb-1 text-sm font-medium text-foreground">
                Gemini API Key
              </p>
              <p className="mb-3 text-xs text-muted-foreground">
                Required for real-time style adaptation. Your key is stored
                locally and never sent to Morphly servers.
              </p>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Input
                    type={apiKeyVisible ? "text" : "password"}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="AIza..."
                    className="pr-10 font-mono text-xs"
                  />
                  <button
                    onClick={() => setApiKeyVisible(!apiKeyVisible)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Eye size={14} />
                  </button>
                </div>
                <Button variant="outline" size="sm" className="text-xs">
                  Verify
                </Button>
              </div>
              {apiKey && (
                <div className="mt-2 flex items-center gap-1 text-xs text-yellow-600">
                  <AlertTriangle size={12} />
                  Remember to save changes
                </div>
              )}
            </div>
          </SettingsSection>

          {/* Privacy */}
          <SettingsSection
            icon={Shield}
            title="Privacy"
            description="Control how your data is processed and stored"
          >
            <Toggle
              label="Local Processing Only"
              description="Process all emails on your device without sending data externally"
              enabled={preferences.privacy.localProcessingOnly}
              onToggle={(v) => updatePrivacy("localProcessingOnly", v)}
            />
            <Toggle
              label="Cache Invariants"
              description="Cache extracted invariants locally for faster access"
              enabled={preferences.privacy.cacheInvariants}
              onToggle={(v) => updatePrivacy("cacheInvariants", v)}
            />
            {preferences.privacy.cacheInvariants && (
              <NumberSetting
                label="Cache Duration"
                description="How long to keep cached invariants"
                value={preferences.privacy.cacheDurationDays}
                onChange={(v) => updatePrivacy("cacheDurationDays", v)}
                min={1}
                max={365}
                suffix="days"
              />
            )}
            <Toggle
              label="Share Anonymous Analytics"
              description="Help improve Morphly by sharing anonymous usage data"
              enabled={preferences.privacy.shareAnalytics}
              onToggle={(v) => updatePrivacy("shareAnalytics", v)}
            />
          </SettingsSection>

          {/* Danger zone */}
          <section className="pb-8">
            <div className="rounded-lg border border-destructive/20 p-4">
              <h3 className="text-sm font-semibold text-destructive">
                Danger Zone
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                These actions are irreversible. Please be certain.
              </p>
              <div className="mt-4 flex gap-2">
                <Button variant="outline" size="sm" className="text-xs">
                  Clear All Cached Data
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  className="text-xs"
                >
                  Delete Account
                </Button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
