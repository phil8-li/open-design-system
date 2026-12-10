"use client"

import * as React from "react"

import { WorkspaceThemePicker } from "@/components/workspace/workspace-theme-picker"
import { Button } from "@/components/ui"
import {
  CUSTOM_WORKSPACE_THEME_ID,
  workspaceCustomThemePreset,
  type WorkspaceThemeCustomization,
  type WorkspaceThemeId,
} from "@/lib/workspace-theme"
import { themePickerPages, themePickerPreset, themePickerSwatchBackground } from "@/lib/workspace-theme-picker-presets"
import { formatExactCount } from "@/lib/content"
import { DS_GUTTER_X } from "../ds-page-section"
import { DS_BODY, DS_BODY_STRONG } from "../ds-type"

/** The documentation uses the product picker and its palette owner directly. */
export function ThemeSection() {
  const [themeId, setThemeId] = React.useState<WorkspaceThemeId>(CUSTOM_WORKSPACE_THEME_ID)
  const [customTheme, setCustomTheme] = React.useState<WorkspaceThemeCustomization>(workspaceCustomThemePreset)

  return (
    <div className={DS_GUTTER_X}>
      <p className={`pt-3 ${DS_BODY}`}>
        Try colors, blends, intensity, and texture. This is the same theme editor used in the app.
      </p>
      <div className="grid items-start gap-8 pt-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="min-w-0 rounded-3xl border border-border bg-card p-4">
          <WorkspaceThemePicker
            themeId={themeId}
            customTheme={customTheme}
            onThemeIdChange={setThemeId}
            onCustomThemeChange={setCustomTheme}
          />
        </div>
        <div className="min-w-0 space-y-6">
          <div>
            <h2 className={DS_BODY_STRONG}>Palette rows</h2>
            <p className={`pt-2 ${DS_BODY}`}>
              Select a color to try it. Choose Blends to mix colors.
            </p>
          </div>
          {themePickerPages.map((page) => (
            <section key={page.label} aria-label={page.label}>
              <h3 className={`pb-2 ${DS_BODY_STRONG}`}>{page.label}</h3>
              <div className="grid max-w-md grid-cols-9 gap-2">
                {page.colors.map((color, index) => (
                  <Button
                    key={`${page.label}-${color}`}
                    variant="ghost"
                    size="icon"
                    aria-label={`${page.label} ${formatExactCount(index + 1)}`}
                    title={color}
                    className="aspect-square h-auto w-full"
                    onClick={() => {
                      setCustomTheme((current) => themePickerPreset(current, color, page.count))
                      setThemeId(CUSTOM_WORKSPACE_THEME_ID)
                    }}
                  >
                    <span
                      className="block size-6 rounded-full border border-border"
                      style={{ background: themePickerSwatchBackground(customTheme, color, page.count) }}
                    />
                  </Button>
                ))}
              </div>
            </section>
          ))}
          <p className={DS_BODY}>
            The primary node stays larger as complementary colors are added.
            Removing the final node restores neutral chrome. The selected configuration
            is shared by the app chrome and reusable theme color roles.
          </p>
        </div>
      </div>
    </div>
  )
}
