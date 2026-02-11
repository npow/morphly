import type { StyleDimensions, StylePatterns, StyleProfile } from "@/types"

// ---------------------------------------------------------------------------
// Default style dimensions — middle-of-road values
// ---------------------------------------------------------------------------

export const DEFAULT_DIMENSIONS: StyleDimensions = {
  analyticalThinking: 0.5,
  clout: 0.5,
  authenticity: 0.5,
  emotionalTone: 0.5,
  formality: 0.5,
  conciseness: 0.5,
}

// ---------------------------------------------------------------------------
// Default style patterns — neutral patterns
// ---------------------------------------------------------------------------

export const DEFAULT_PATTERNS: StylePatterns = {
  greetingStyle: "",
  signoffStyle: "",
  preferredFormat: "html",
  usesHeadings: false,
  usesBulletPoints: false,
  usesNumberedLists: false,
  usesTables: false,
  averageSentenceLength: 15,
  averageMessageLength: 100,
  typicalResponseTime: 0,
}

// ---------------------------------------------------------------------------
// Neutral profile — complete default for unknown contacts
// ---------------------------------------------------------------------------

export const NEUTRAL_PROFILE: StyleProfile = {
  contactId: "unknown",
  source: "auto",
  confidence: 0,
  dataPoints: 0,
  lastUpdated: new Date().toISOString(),
  dimensions: { ...DEFAULT_DIMENSIONS },
  patterns: { ...DEFAULT_PATTERNS },
  overrides: null,
}

/**
 * Create a fresh default profile for a specific contact.
 */
export function createDefaultProfile(contactId: string): StyleProfile {
  return {
    ...NEUTRAL_PROFILE,
    contactId,
    lastUpdated: new Date().toISOString(),
    dimensions: { ...DEFAULT_DIMENSIONS },
    patterns: { ...DEFAULT_PATTERNS },
  }
}
