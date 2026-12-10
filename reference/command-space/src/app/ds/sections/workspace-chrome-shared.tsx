"use client"

// Shared fixtures for the three files `sections/workspace-chrome.tsx` split
// into: `workspace-chrome-ui.tsx`, `workspace-chrome-left-panel.tsx` and
// `workspace-chrome-project-details.tsx`. Only what more than one of them reads
// lives here; everything a single file uses stayed with it.

import type { TeamMember } from "@/lib/domain/workspace"

import * as fx from "../ds-fixtures"

/** Three documentation teammates — enough rows to read the rhythm without scrolling. */
export const smallTeam: TeamMember[] = fx.headerTeam.slice(0, 3)

/**
 * Documentation-only chat titles. Chat history is interaction data, never Project
 * fixture data (`withoutSampleSessions`, workspace-data.ts), so no Project carries
 * sessions for /ds to borrow; these strings are hand-written and stable.
 * `SESSION_TITLE` fits a 240px row; `LONG_SESSION_TITLE` ellipsizes.
 */
export const SESSION_TITLE = "Planning checklist review"
export const LONG_SESSION_TITLE = "Planning checklist review with a deliberately long session title"
