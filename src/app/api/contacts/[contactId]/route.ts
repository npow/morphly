import { NextResponse } from "next/server"
import type { Contact, StyleProfile } from "@/types"
import { DEFAULT_DIMENSIONS, DEFAULT_PATTERNS } from "@/lib/style/defaults"

// ---------------------------------------------------------------------------
// Mock data (subset for individual lookups)
// ---------------------------------------------------------------------------

const MOCK_CONTACTS_MAP: Record<
  string,
  Contact & { styleProfile?: StyleProfile }
> = {
  "contact-sarah": {
    id: "contact-sarah",
    displayName: "Sarah Chen",
    identities: {
      email: ["sarah.chen@acmecorp.com"],
      slack: ["@sarah.chen"],
    },
    styleProfileId: "contact-sarah",
    relationship: "colleague",
    metadata: { team: "Product", role: "VP of Product" },
    styleProfile: {
      contactId: "contact-sarah",
      source: "auto",
      confidence: 0.82,
      dataPoints: 47,
      lastUpdated: "2025-01-14T09:30:00Z",
      dimensions: {
        analyticalThinking: 0.65,
        clout: 0.7,
        authenticity: 0.85,
        emotionalTone: 0.4,
        formality: 0.1,
        conciseness: 0.6,
      },
      patterns: {
        greetingStyle: "Hi team",
        signoffStyle: "Best",
        preferredFormat: "html",
        usesHeadings: true,
        usesBulletPoints: true,
        usesNumberedLists: false,
        usesTables: false,
        averageSentenceLength: 14,
        averageMessageLength: 150,
        typicalResponseTime: 3600,
      },
      overrides: null,
    },
  },
  "contact-jake": {
    id: "contact-jake",
    displayName: "Jake Morrison",
    identities: {
      email: ["jake.m@acmecorp.com"],
      slack: ["@jake.morrison"],
    },
    styleProfileId: "contact-jake",
    relationship: "colleague",
    metadata: { team: "Engineering", role: "Senior Engineer" },
    styleProfile: {
      contactId: "contact-jake",
      source: "auto",
      confidence: 0.78,
      dataPoints: 83,
      lastUpdated: "2025-01-14T11:15:00Z",
      dimensions: {
        analyticalThinking: 0.55,
        clout: 0.3,
        authenticity: 0.5,
        emotionalTone: 0.9,
        formality: 0.05,
        conciseness: 0.5,
      },
      patterns: {
        greetingStyle: "Hey",
        signoffStyle: "- Jake",
        preferredFormat: "plain",
        usesHeadings: false,
        usesBulletPoints: false,
        usesNumberedLists: false,
        usesTables: false,
        averageSentenceLength: 18,
        averageMessageLength: 120,
        typicalResponseTime: 7200,
      },
      overrides: null,
    },
  },
  "contact-maria": {
    id: "contact-maria",
    displayName: "Maria Gonzalez",
    identities: {
      email: ["maria.g@acmecorp.com"],
      slack: ["@maria.gonzalez"],
    },
    styleProfileId: "contact-maria",
    relationship: "colleague",
    metadata: { team: "Engineering", role: "Engineer" },
    styleProfile: {
      contactId: "contact-maria",
      source: "auto",
      confidence: 0.71,
      dataPoints: 35,
      lastUpdated: "2025-01-13T16:20:00Z",
      dimensions: {
        analyticalThinking: 0.45,
        clout: 0.25,
        authenticity: 0.35,
        emotionalTone: 0.75,
        formality: 0.15,
        conciseness: 0.4,
      },
      patterns: {
        greetingStyle: "Hey!",
        signoffStyle: "Thanks!",
        preferredFormat: "html",
        usesHeadings: false,
        usesBulletPoints: false,
        usesNumberedLists: false,
        usesTables: false,
        averageSentenceLength: 12,
        averageMessageLength: 80,
        typicalResponseTime: 1800,
      },
      overrides: null,
    },
  },
  "contact-david": {
    id: "contact-david",
    displayName: "David Park",
    identities: {
      email: ["david.park@investorgroup.com"],
      slack: [],
    },
    styleProfileId: "contact-david",
    relationship: "external",
    metadata: { company: "Investor Group", role: "Managing Partner" },
    styleProfile: {
      contactId: "contact-david",
      source: "auto",
      confidence: 0.65,
      dataPoints: 12,
      lastUpdated: "2025-01-14T07:00:00Z",
      dimensions: {
        analyticalThinking: 0.6,
        clout: 0.9,
        authenticity: 0.75,
        emotionalTone: 0.2,
        formality: 0.0,
        conciseness: 0.55,
      },
      patterns: {
        greetingStyle: "Dear Team",
        signoffStyle: "Warm regards",
        preferredFormat: "html",
        usesHeadings: false,
        usesBulletPoints: true,
        usesNumberedLists: false,
        usesTables: false,
        averageSentenceLength: 16,
        averageMessageLength: 140,
        typicalResponseTime: 14400,
      },
      overrides: null,
    },
  },
  "contact-lisa": {
    id: "contact-lisa",
    displayName: "Lisa Wang",
    identities: {
      email: ["lisa.wang@acmecorp.com"],
      slack: ["@lisa.wang"],
    },
    styleProfileId: "contact-lisa",
    relationship: "colleague",
    metadata: { team: "Engineering", role: "Tech Lead" },
    styleProfile: {
      contactId: "contact-lisa",
      source: "auto",
      confidence: 0.68,
      dataPoints: 29,
      lastUpdated: "2025-01-14T12:30:00Z",
      dimensions: {
        analyticalThinking: 0.35,
        clout: 0.2,
        authenticity: 0.3,
        emotionalTone: 0.6,
        formality: 0.2,
        conciseness: 0.3,
      },
      patterns: {
        greetingStyle: "Hey!",
        signoffStyle: "Cheers",
        preferredFormat: "plain",
        usesHeadings: false,
        usesBulletPoints: false,
        usesNumberedLists: false,
        usesTables: false,
        averageSentenceLength: 10,
        averageMessageLength: 60,
        typicalResponseTime: 900,
      },
      overrides: null,
    },
  },
}

// ---------------------------------------------------------------------------
// GET /api/contacts/[contactId]
// ---------------------------------------------------------------------------

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ contactId: string }> }
) {
  try {
    const { contactId } = await params

    // Try database first
    try {
      const { getContact } = await import("@/lib/db/contacts")
      const { getProfile } = await import("@/lib/db/profiles")

      const contact = getContact(contactId)
      if (contact) {
        const profile = contact.styleProfileId
          ? getProfile(contact.styleProfileId)
          : null
        return NextResponse.json({ ...contact, styleProfile: profile })
      }
    } catch {
      // Database not available
    }

    // Fall back to mock data
    const contact = MOCK_CONTACTS_MAP[contactId]
    if (!contact) {
      return NextResponse.json(
        { error: `Contact '${contactId}' not found` },
        { status: 404 }
      )
    }

    return NextResponse.json(contact)
  } catch (error) {
    console.error("GET /api/contacts/[contactId] error:", error)
    return NextResponse.json(
      { error: "Failed to fetch contact" },
      { status: 500 }
    )
  }
}

// ---------------------------------------------------------------------------
// PUT /api/contacts/[contactId]
// ---------------------------------------------------------------------------

interface UpdateContactRequest {
  displayName?: string
  emails?: string[]
  relationship?: string
  metadata?: Record<string, unknown>
  styleOverrides?: Partial<{
    analyticalThinking: number
    clout: number
    authenticity: number
    emotionalTone: number
    formality: number
    conciseness: number
  }>
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ contactId: string }> }
) {
  try {
    const { contactId } = await params
    const payload = (await request.json()) as UpdateContactRequest

    // Try database first
    try {
      const { updateContact, getContact } = await import("@/lib/db/contacts")
      const { updateOverrides } = await import("@/lib/db/profiles")

      const existing = getContact(contactId)
      if (existing) {
        const updated = updateContact(contactId, {
          displayName: payload.displayName,
          identities: payload.emails
            ? { email: payload.emails }
            : undefined,
          relationship: payload.relationship,
          metadata: payload.metadata,
        })

        if (payload.styleOverrides !== undefined) {
          updateOverrides(contactId, payload.styleOverrides ?? null)
        }

        return NextResponse.json(updated)
      }
    } catch {
      // Database not available
    }

    // Fall back to mock — return the updated mock contact
    const existing = MOCK_CONTACTS_MAP[contactId]
    if (!existing) {
      return NextResponse.json(
        { error: `Contact '${contactId}' not found` },
        { status: 404 }
      )
    }

    // Apply updates to mock
    const updated = {
      ...existing,
      ...(payload.displayName && { displayName: payload.displayName }),
      ...(payload.relationship && { relationship: payload.relationship }),
      ...(payload.metadata && { metadata: payload.metadata }),
      ...(payload.emails && {
        identities: { ...existing.identities, email: payload.emails },
      }),
    }

    if (payload.styleOverrides && updated.styleProfile) {
      updated.styleProfile = {
        ...updated.styleProfile,
        overrides: payload.styleOverrides,
      }
    }

    return NextResponse.json(updated)
  } catch (error) {
    console.error("PUT /api/contacts/[contactId] error:", error)

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON in request body" },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: "Failed to update contact" },
      { status: 500 }
    )
  }
}
