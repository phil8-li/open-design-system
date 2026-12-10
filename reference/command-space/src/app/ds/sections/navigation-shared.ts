// Fixtures shared by the two halves of the old `sections/navigation.tsx`.
//
// `sections/navigation-left-panel.tsx` (the folder menu, NV.6) and
// `sections/navigation-modals.tsx` (the move dialog, NV.7) both document the
// same project folder, so the context walk that resolves it has one owner
// rather than a copy in each file.

import type { Project } from "@/lib/domain/workspace"
import { findProjectContext } from "@/lib/workspace-data"

import * as fx from "../ds-fixtures"

const context = findProjectContext(fx.POPULATED_PROJECT_ID)
if (!context) {
  throw new Error(
    `/ds navigation: POPULATED_PROJECT_ID "${fx.POPULATED_PROJECT_ID}" resolves no project context`
  )
}

export const project: Project = context.project
export const area = context.area
export const pod = context.pod
