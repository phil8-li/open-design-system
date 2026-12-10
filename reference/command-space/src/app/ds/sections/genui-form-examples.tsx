"use client"

import * as React from "react"
import { GenuiSurfaceView, type GenuiHost } from "@/components/genui/genui-renderers"
import type { GenuiBoundSurface, GenuiValue } from "@/lib/genui/surface"
import { showWorkspaceToast } from "@/lib/workspace-toast"

const surface: GenuiBoundSurface = { id: "sample-profile", children: [{ type: "form", id: "sample-form", title: "Profile", children: [
  { type: "field", id: "sample-first", name: "first", label: "First name", input: "text", required: true, placeholder: "Alex" },
  { type: "field", id: "sample-last", name: "last", label: "Last name", input: "text", placeholder: "River" },
  { type: "field", id: "sample-bio", name: "bio", label: "Biography", input: "multiline" },
], submit: { label: "Save profile", action: "act_sample" } }] }

export function GenuiFormExample({ layout = "standalone" }: { layout?: GenuiHost["formLayout"] }) {
  const [values, setValues] = React.useState<Record<string, GenuiValue>>({})
  return <div className="w-full space-y-3">
    <p className="text-caption text-muted-foreground">Sample profile. Save only changes this example.</p>
    <GenuiSurfaceView surface={surface} host={{ formLayout: layout, values, onValue: (id, value) => setValues(previous => ({ ...previous, [id]: value })), onSubmit: () => { void showWorkspaceToast({ title: "Sample profile saved" }) } }} />
  </div>
}
