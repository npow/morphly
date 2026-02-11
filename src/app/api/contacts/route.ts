import { NextResponse } from "next/server"
import type { Contact } from "@/types"
import { getAllContacts, createContact } from "@/lib/db/contacts"
import { getProfile } from "@/lib/db/profiles"

// ---------------------------------------------------------------------------
// GET /api/contacts
// ---------------------------------------------------------------------------

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const limit = parseInt(searchParams.get("limit") ?? "50", 10)
    const offset = parseInt(searchParams.get("offset") ?? "0", 10)

    const contacts = getAllContacts({ search: search ?? undefined, limit, offset })

    // Attach style profiles to each contact
    const contactsWithProfiles = contacts.map((contact) => {
      const styleProfile = contact.styleProfileId
        ? getProfile(contact.styleProfileId)
        : null
      return { ...contact, styleProfile: styleProfile ?? undefined }
    })

    return NextResponse.json({
      contacts: contactsWithProfiles,
      total: contactsWithProfiles.length,
    })
  } catch (error) {
    console.error("GET /api/contacts error:", error)
    const message = error instanceof Error ? error.message : "Failed to fetch contacts"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// ---------------------------------------------------------------------------
// POST /api/contacts
// ---------------------------------------------------------------------------

interface CreateContactRequest {
  displayName: string
  email?: string
  emails?: string[]
  relationship?: string
  metadata?: Record<string, unknown>
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as CreateContactRequest

    if (!payload.displayName || typeof payload.displayName !== "string") {
      return NextResponse.json(
        { error: "Field 'displayName' is required and must be a string" },
        { status: 400 }
      )
    }

    const emails = payload.emails ?? (payload.email ? [payload.email] : [])
    const contact = createContact({
      displayName: payload.displayName,
      identities: { email: emails },
      relationship: payload.relationship,
      metadata: payload.metadata,
    })

    return NextResponse.json(contact, { status: 201 })
  } catch (error) {
    console.error("POST /api/contacts error:", error)

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON in request body" },
        { status: 400 }
      )
    }

    const message = error instanceof Error ? error.message : "Failed to create contact"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
