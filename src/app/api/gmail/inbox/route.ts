import { NextResponse } from "next/server"
import { getAccessToken } from "@/lib/auth/session"
import { createGmailClient, fetchInbox } from "@/lib/gmail/client"
import type { GmailMessage } from "@/types"

// ---------------------------------------------------------------------------
// Mock inbox data
// ---------------------------------------------------------------------------

const MOCK_INBOX: GmailMessage[] = [
  {
    id: "msg-001",
    threadId: "thread-001",
    labelIds: ["INBOX", "IMPORTANT"],
    from: "Sarah Chen <sarah.chen@acmecorp.com>",
    to: ["me@example.com"],
    cc: [],
    subject: "Q1 Product Roadmap Review - Action Items",
    snippet: "Following up on yesterday's roadmap meeting. I've compiled the key decisions and next steps...",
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
    id: "msg-003",
    threadId: "thread-003",
    labelIds: ["INBOX", "CATEGORY_UPDATES"],
    from: "GitHub <notifications@github.com>",
    to: ["me@example.com"],
    cc: [],
    subject: "[acme/platform] PR #1247: Fix race condition in session handler",
    snippet: "maria-gonzalez requested your review on Pull Request #1247...",
    body: `<p><strong>maria-gonzalez</strong> requested your review on <a href="https://github.com/acme/platform/pull/1247">Pull Request #1247</a>.</p>
<p>Fix race condition in session handler that causes intermittent 500 errors during high traffic.</p>
<p><strong>Changes:</strong> 3 files changed, 47 insertions(+), 12 deletions(-)</p>
<p>The root cause was a missing mutex around the session refresh logic. Added proper locking and a regression test.</p>`,
    date: "2025-01-14T08:45:00Z",
    isRead: true,
  },
  {
    id: "msg-004",
    threadId: "thread-004",
    labelIds: ["INBOX"],
    from: "Maria Gonzalez <maria.g@acmecorp.com>",
    to: ["me@example.com"],
    cc: [],
    subject: "Quick question about the API rate limiting",
    snippet: "Hey! Quick question - are we still using the token bucket algorithm for rate limiting...",
    body: `<p>Hey!</p>
<p>Quick question - are we still using the token bucket algorithm for rate limiting on the public API? I'm seeing some weird behavior where requests are getting throttled even though the client should have plenty of quota left.</p>
<p>I checked the logs and it looks like the bucket might not be refilling correctly after a cold start. Could be related to the Redis connection pooling changes we made last sprint.</p>
<p>Can you take a look when you get a chance? No rush, but it'd be great to fix before the v2 launch.</p>
<p>Thanks!<br>Maria</p>`,
    date: "2025-01-13T16:20:00Z",
    isRead: true,
  },
  {
    id: "msg-005",
    threadId: "thread-005",
    labelIds: ["INBOX", "STARRED"],
    from: "David Park <david.park@investorgroup.com>",
    to: ["me@example.com", "ceo@acmecorp.com"],
    cc: ["board@acmecorp.com"],
    subject: "Series B Term Sheet - Follow Up",
    snippet: "Thank you for the productive meeting last Thursday. We're pleased to share the updated term sheet...",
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
  {
    id: "msg-006",
    threadId: "thread-006",
    labelIds: ["INBOX"],
    from: "HR Team <hr@acmecorp.com>",
    to: ["all-engineering@acmecorp.com"],
    cc: [],
    subject: "Reminder: Annual performance reviews due Jan 24th",
    snippet: "This is a friendly reminder that self-assessments for the annual performance review cycle are due...",
    body: `<p>Hi everyone,</p>
<p>This is a friendly reminder that self-assessments for the annual performance review cycle are due by <strong>Friday, January 24th</strong>.</p>
<p>Please complete the following in Workday:</p>
<ol>
<li>Self-assessment (required)</li>
<li>Peer nominations - select 3-5 peers (required)</li>
<li>Goals for Q1 2025 (required)</li>
<li>Development plan update (optional but recommended)</li>
</ol>
<p>Manager reviews will take place January 27-31. One-on-ones will be scheduled for the first week of February.</p>
<p>If you have any questions, please reach out to your HRBP or reply to this email.</p>
<p>Thanks,<br>The HR Team</p>`,
    date: "2025-01-13T10:00:00Z",
    isRead: true,
  },
  {
    id: "msg-007",
    threadId: "thread-007",
    labelIds: ["INBOX", "IMPORTANT"],
    from: "PagerDuty <alerts@pagerduty.com>",
    to: ["oncall-primary@acmecorp.com"],
    cc: ["me@example.com"],
    subject: "[TRIGGERED] High error rate on api-gateway-prod",
    snippet: "Alert: Error rate exceeded 5% threshold on api-gateway-prod cluster for the past 10 minutes...",
    body: `<p><strong>[TRIGGERED]</strong> High error rate on api-gateway-prod</p>
<p><strong>Service:</strong> api-gateway-prod<br>
<strong>Severity:</strong> High<br>
<strong>Duration:</strong> 10 minutes<br>
<strong>Error Rate:</strong> 7.3% (threshold: 5%)</p>
<p><strong>Details:</strong> HTTP 502 errors spiking on the /api/v2/users endpoint. Upstream health checks show 2 of 5 backend instances failing.</p>
<p><a href="https://app.pagerduty.com/incidents/P1234567">View Incident</a> | <a href="https://grafana.acme.internal/d/api-gateway">Grafana Dashboard</a></p>`,
    date: "2025-01-14T13:45:00Z",
    isRead: false,
  },
  {
    id: "msg-008",
    threadId: "thread-008",
    labelIds: ["INBOX"],
    from: "Lisa Wang <lisa.wang@acmecorp.com>",
    to: ["me@example.com"],
    cc: [],
    subject: "Coffee chat tomorrow?",
    snippet: "Hey! It's been a while since we caught up. Want to grab coffee tomorrow around 2pm?...",
    body: `<p>Hey!</p>
<p>It's been a while since we caught up. Want to grab coffee tomorrow around 2pm? I'm curious to hear about the notification system project - sounds like it's going to be a big one.</p>
<p>Also, I wanted to pick your brain about the team structure changes. I heard there might be some reorgs happening in Q2?</p>
<p>Let me know if 2pm works or suggest another time!</p>
<p>Cheers,<br>Lisa</p>`,
    date: "2025-01-14T12:30:00Z",
    isRead: true,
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
  {
    id: "msg-010",
    threadId: "thread-010",
    labelIds: ["INBOX"],
    from: "Stripe <receipts@stripe.com>",
    to: ["billing@acmecorp.com"],
    cc: ["me@example.com"],
    subject: "Your invoice from Stripe is ready",
    snippet: "Your January invoice for Stripe services is now available. Total: $4,827.50...",
    body: `<p>Hi Acme Corp,</p>
<p>Your January 2025 invoice is now available.</p>
<p><strong>Invoice Summary:</strong></p>
<ul>
<li>Payment processing fees: $3,450.00</li>
<li>Stripe Radar (fraud prevention): $892.50</li>
<li>Stripe Connect platform fees: $485.00</li>
</ul>
<p><strong>Total: $4,827.50</strong></p>
<p>Payment will be automatically charged to the card on file ending in 4242.</p>
<p><a href="https://dashboard.stripe.com/invoices/inv_12345">View Invoice</a></p>`,
    date: "2025-01-13T06:00:00Z",
    isRead: true,
  },
]

// ---------------------------------------------------------------------------
// GET /api/gmail/inbox
// ---------------------------------------------------------------------------

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get("limit") ?? "20", 10)
    const pageToken = searchParams.get("pageToken") ?? undefined

    // Try real Gmail if authenticated
    const accessToken = await getAccessToken()
    if (accessToken) {
      try {
        const client = createGmailClient(accessToken)
        const result = await fetchInbox(client, limit, pageToken)
        return NextResponse.json({
          messages: result.messages,
          total: result.messages.length,
          hasMore: !!result.nextPageToken,
          nextPageToken: result.nextPageToken ?? null,
          source: "live" as const,
        })
      } catch (error) {
        console.error("Gmail API error, falling back to mock:", error)
        // Fall through to mock
      }
    }

    // Mock fallback
    const offset = parseInt(searchParams.get("offset") ?? "0", 10)
    const messages = MOCK_INBOX.slice(offset, offset + limit)
    const total = MOCK_INBOX.length

    return NextResponse.json({
      messages,
      total,
      hasMore: offset + limit < total,
      nextOffset: offset + limit < total ? offset + limit : null,
      source: "mock" as const,
    })
  } catch (error) {
    console.error("GET /api/gmail/inbox error:", error)
    return NextResponse.json(
      { error: "Failed to fetch inbox" },
      { status: 500 }
    )
  }
}
