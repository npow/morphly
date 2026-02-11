import { NextResponse } from "next/server"
import { getAccessToken } from "@/lib/auth/session"
import { createGmailClient, fetchThread } from "@/lib/gmail/client"
import type { GmailThread } from "@/types"

// ---------------------------------------------------------------------------
// Mock thread data
// ---------------------------------------------------------------------------

const MOCK_THREADS: Record<string, GmailThread> = {
  "thread-001": {
    id: "thread-001",
    subject: "Q1 Product Roadmap Review - Action Items",
    snippet: "Following up on yesterday's roadmap meeting...",
    lastMessageDate: "2025-01-14T09:30:00Z",
    messages: [
      {
        id: "msg-001",
        threadId: "thread-001",
        labelIds: ["INBOX", "IMPORTANT"],
        from: "Sarah Chen <sarah.chen@acmecorp.com>",
        to: ["me@example.com", "team@acmecorp.com"],
        cc: [],
        subject: "Q1 Product Roadmap Review - Action Items",
        snippet: "Following up on yesterday's roadmap meeting...",
        body: `<p>Hi team,</p>
<p>Following up on yesterday's roadmap meeting. I've compiled the key decisions and next steps for Q1:</p>
<p><strong>Decisions Made:</strong></p>
<ul>
<li>We'll prioritize the notification system overhaul over the dashboard redesign</li>
<li>Mobile app v2.0 launch moves to March 15th</li>
<li>Hiring freeze for engineering is lifted - we can proceed with 2 senior roles</li>
</ul>
<p><strong>Action Items:</strong></p>
<ul>
<li>@Jake: Draft the notification system RFC by Friday Jan 17th</li>
<li>@Maria: Update the mobile timeline and share with stakeholders by EOD Wednesday</li>
<li>@Everyone: Review the updated OKRs doc and leave comments by next Monday</li>
</ul>
<p>Let me know if I missed anything from the meeting.</p>
<p>Best,<br>Sarah</p>`,
        date: "2025-01-14T09:30:00Z",
        isRead: false,
      },
    ],
  },
  "thread-002": {
    id: "thread-002",
    subject: "Re: Notification System Architecture",
    snippet: "Event sourcing sounds promising. A few concerns from the product side...",
    lastMessageDate: "2025-01-14T14:10:00Z",
    messages: [
      {
        id: "msg-002-orig",
        threadId: "thread-002",
        labelIds: ["INBOX"],
        from: "me@example.com",
        to: ["jake.m@acmecorp.com"],
        cc: ["sarah.chen@acmecorp.com"],
        subject: "Notification System Architecture",
        snippet: "I've been thinking about the architecture for the new notification system...",
        body: `<p>Hey Jake, Sarah,</p>
<p>I've been thinking about the architecture for the new notification system. Currently we have a simple pub/sub setup with Redis, but I think we need something more robust for the scale we're targeting.</p>
<p>Key requirements:</p>
<ul>
<li>At-least-once delivery guarantee</li>
<li>Support for 100k+ notifications per minute</li>
<li>Priority queuing (critical alerts vs. marketing)</li>
<li>Cross-channel delivery (email, push, SMS, in-app)</li>
</ul>
<p>I'm leaning toward a Kafka-based event pipeline. Thoughts?</p>
<p>Cheers</p>`,
        date: "2025-01-13T15:00:00Z",
        isRead: true,
      },
      {
        id: "msg-002",
        threadId: "thread-002",
        labelIds: ["INBOX"],
        from: "Jake Morrison <jake.m@acmecorp.com>",
        to: ["me@example.com"],
        cc: ["sarah.chen@acmecorp.com"],
        subject: "Re: Notification System Architecture",
        snippet: "I've been looking at the current architecture and I think we should consider event sourcing...",
        body: `<p>Hey,</p>
<p>I've been looking at the current notification architecture and I think we should consider event sourcing instead of the current pub/sub approach. Here's my thinking:</p>
<p>The main issue is that we're losing events when the consumer crashes mid-processing. With event sourcing, we'd get replay capability for free and better auditability.</p>
<p>I prototyped a basic version using Kafka Streams over the weekend - throughput looks good (about 50k events/sec on my machine). Happy to demo it Thursday.</p>
<p>One concern: migration path from the existing system. We'd need to run both in parallel for at least 2 sprints. Thoughts?</p>
<p>- Jake</p>`,
        date: "2025-01-14T11:15:00Z",
        isRead: false,
      },
      {
        id: "msg-009",
        threadId: "thread-002",
        labelIds: ["INBOX"],
        from: "Sarah Chen <sarah.chen@acmecorp.com>",
        to: ["jake.m@acmecorp.com"],
        cc: ["me@example.com"],
        subject: "Re: Notification System Architecture",
        snippet: "Event sourcing sounds promising. A few concerns from the product side...",
        body: `<p>Jake,</p>
<p>Event sourcing sounds promising. A few concerns from the product side:</p>
<ol>
<li>How does this affect our notification delivery SLA? We promised customers &lt;500ms for critical alerts.</li>
<li>Storage costs - event logs can grow fast. What's the retention policy?</li>
<li>Can we still support the "undo send" feature we have on the roadmap?</li>
</ol>
<p>I'm +1 on the Thursday demo. Can we do 2pm in the Sequoia room?</p>
<p>Also - @me can you make sure we have monitoring set up for the new pipeline before we start the migration? We don't want to fly blind during the transition.</p>
<p>Thanks,<br>Sarah</p>`,
        date: "2025-01-14T14:10:00Z",
        isRead: false,
      },
    ],
  },
  "thread-005": {
    id: "thread-005",
    subject: "Series B Term Sheet - Follow Up",
    snippet: "Thank you for the productive meeting last Thursday...",
    lastMessageDate: "2025-01-14T07:00:00Z",
    messages: [
      {
        id: "msg-005",
        threadId: "thread-005",
        labelIds: ["INBOX", "STARRED"],
        from: "David Park <david.park@investorgroup.com>",
        to: ["me@example.com", "ceo@acmecorp.com"],
        cc: ["board@acmecorp.com"],
        subject: "Series B Term Sheet - Follow Up",
        snippet: "Thank you for the productive meeting last Thursday...",
        body: `<p>Dear Team,</p>
<p>Thank you for the productive meeting last Thursday. We're pleased to share the updated term sheet reflecting our discussions.</p>
<p>Key terms:</p>
<ul>
<li>Investment amount: $25M at a $120M pre-money valuation</li>
<li>Board seat: One seat for Investor Group</li>
<li>Pro-rata rights: Standard pro-rata for all Series B investors</li>
<li>Closing timeline: Target close by February 28th, 2025</li>
</ul>
<p>We'd like to schedule a call this week to discuss the anti-dilution provisions in Section 4.2. Our legal team has some suggestions that we believe are mutually beneficial.</p>
<p>Please have your counsel review and we can discuss any questions on the call.</p>
<p>Warm regards,<br>David Park<br>Managing Partner, Investor Group</p>`,
        date: "2025-01-14T07:00:00Z",
        isRead: false,
      },
    ],
  },
}

// ---------------------------------------------------------------------------
// GET /api/gmail/thread/[threadId]
// ---------------------------------------------------------------------------

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ threadId: string }> }
) {
  try {
    const { threadId } = await params

    // Try real Gmail if authenticated
    const accessToken = await getAccessToken()
    if (accessToken) {
      try {
        const client = createGmailClient(accessToken)
        const thread = await fetchThread(client, threadId)
        return NextResponse.json({ ...thread, source: "live" as const })
      } catch (error) {
        console.error("Gmail thread fetch error, falling back to mock:", error)
        // Fall through to mock
      }
    }

    // Mock fallback
    const thread = MOCK_THREADS[threadId]

    if (!thread) {
      const fallbackThread: GmailThread & { source: string } = {
        id: threadId,
        subject: "Thread not found",
        snippet: "This thread does not exist in the mock data.",
        lastMessageDate: new Date().toISOString(),
        source: "mock",
        messages: [
          {
            id: `msg-${threadId}-1`,
            threadId,
            labelIds: ["INBOX"],
            from: "system@prism.app",
            to: ["me@example.com"],
            cc: [],
            subject: "Thread not found",
            snippet: "This thread does not exist in the mock data.",
            body: "<p>This thread ID does not match any mock data. In production, this would fetch from the Gmail API.</p>",
            date: new Date().toISOString(),
            isRead: true,
          },
        ],
      }

      return NextResponse.json(fallbackThread)
    }

    return NextResponse.json({ ...thread, source: "mock" as const })
  } catch (error) {
    console.error("GET /api/gmail/thread error:", error)
    return NextResponse.json(
      { error: "Failed to fetch thread" },
      { status: 500 }
    )
  }
}
