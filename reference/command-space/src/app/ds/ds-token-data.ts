// GENERATED FILE — do not edit by hand.
// Regenerate with: node scripts/build-ds-nav-registry.mjs
//
// A typed copy of docs/figma-conversion/tokens.figma.json — the same export
// that syncs the Figma variable collections — so the /ds Foundations tables and
// the Figma variables are the same numbers by construction, not by discipline.
//
// Source of truth for the values (from the export's own manifest):
//   src/app/globals.css
//   src/lib/typography.ts
//   src/lib/motion-tokens.ts
//   src/lib/icon-tokens.ts
//   docs/design-tokens-reference.md
//   docs/spacing.md
//   docs/typography.md

export type DsColorToken = {
  name: string
  cssVar: string
  scope: string[]
  light: string
  dark: string
  /** How the token is written in code — what c2d resolves a CSS var through. */
  $codeSyntax?: { WEB: string }
}

export type DsScalarToken = {
  name: string
  cssVar?: string
  value: number
  scope: string[]
}

/** A rung of the Typography system's READING register — design-tunable, emitted
 *  as `--type-*` CSS variables. Casing is NOT a field: uppercase is a component
 *  decision (see `EYEBROW` in src/lib/utils.ts), not a property of a size. */
export type DsTextStyle = {
  name: string
  cssPrefix: string
  /** Set on the three rungs a call site may also spell as a Tailwind class —
   *  Body, Body Small and Caption. One rung, two spellings, one number. */
  cssUtility?: string
  size: number
  lineHeight: number
  weight: number
  tracking: number
}

/** A UTILITY-ONLY rung: a size with no reading twin to merge into, so a Tailwind
 *  `@theme` rung is its only emission and it carries no `--type-*` group and no
 *  weight. `Badge` alone since the register collapse of 21 Aug 2026. Tracking is
 *  in px, not em. */
export type DsUiTextStyle = { name: string; cssUtility: string; size: number; lineHeight: number; tracking: number }
export type DsIconStep = { name: string; value: number; usage: string }
export type DsMotionToken = { name: string; visualDuration: number; bounce: number }

export const DS_TOKEN_SOURCE: string[] = [
  "src/app/globals.css",
  "src/lib/typography.ts",
  "src/lib/motion-tokens.ts",
  "src/lib/icon-tokens.ts",
  "docs/design-tokens-reference.md",
  "docs/spacing.md",
  "docs/typography.md"
]

export const DS_COLOR_MODES: string[] = ["Light","Dark"]

export const DS_COLOR_TOKENS: DsColorToken[] = [
  {
    "name": "workspace/page",
    "cssVar": "--workspace-page",
    "scope": [
      "FRAME_FILL"
    ],
    "light": "#363c44",
    "dark": "oklch(0.17 0.003 255)"
  },
  {
    "name": "Decorative/Amber",
    "cssVar": "--sem-decorative-amber",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.72 0.13 82)",
    "dark": "oklch(0.78 0.13 82)",
    "$codeSyntax": {
      "WEB": "var(--sem-decorative-amber)"
    }
  },
  {
    "name": "Decorative/Blue",
    "cssVar": "--sem-decorative-blue",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.59 0.16 248)",
    "dark": "oklch(0.72 0.16 248)",
    "$codeSyntax": {
      "WEB": "var(--sem-decorative-blue)"
    }
  },
  {
    "name": "Decorative/Coral",
    "cssVar": "--sem-decorative-coral",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.62 0.15 39)",
    "dark": "oklch(0.73 0.15 39)",
    "$codeSyntax": {
      "WEB": "var(--sem-decorative-coral)"
    }
  },
  {
    "name": "Decorative/Ochre",
    "cssVar": "--sem-decorative-ochre",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.66 0.084 64)",
    "dark": "oklch(0.77 0.086 68)",
    "$codeSyntax": {
      "WEB": "var(--sem-decorative-ochre)"
    }
  },
  {
    "name": "Decorative/Green",
    "cssVar": "--sem-decorative-green",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.57 0.12 145)",
    "dark": "oklch(0.72 0.12 145)",
    "$codeSyntax": {
      "WEB": "var(--sem-decorative-green)"
    }
  },
  {
    "name": "Decorative/Indigo",
    "cssVar": "--sem-decorative-indigo",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#4a5df9",
    "dark": "oklch(0.68 0.17 274)",
    "$codeSyntax": {
      "WEB": "var(--sem-decorative-indigo)"
    }
  },
  {
    "name": "Decorative/Lime",
    "cssVar": "--sem-decorative-lime",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.74 0.17 128)",
    "dark": "oklch(0.82 0.16 128)",
    "$codeSyntax": {
      "WEB": "var(--sem-decorative-lime)"
    }
  },
  {
    "name": "Decorative/Teal",
    "cssVar": "--sem-decorative-teal",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.56 0.11 190)",
    "dark": "oklch(0.72 0.11 190)",
    "$codeSyntax": {
      "WEB": "var(--sem-decorative-teal)"
    }
  },
  {
    "name": "Decorative/Violet",
    "cssVar": "--sem-decorative-violet",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.55 0.12 305)",
    "dark": "oklch(0.75 0.12 305)",
    "$codeSyntax": {
      "WEB": "var(--sem-decorative-violet)"
    }
  },
  {
    "name": "Border/Primary",
    "cssVar": "--sem-border-primary",
    "scope": [
      "STROKE_COLOR"
    ],
    "light": "#e9edf0",
    "dark": "oklch(1 0 0 / 10%)",
    "$codeSyntax": {
      "WEB": "var(--sem-border-primary)"
    }
  },
  {
    "name": "Border/Hairline",
    "cssVar": "--sem-border-hairline",
    "scope": [
      "STROKE_COLOR"
    ],
    "light": "oklch(0 0 0 / 7%)",
    "dark": "oklch(1 0 0 / 8%)",
    "$codeSyntax": {
      "WEB": "var(--sem-border-hairline)"
    }
  },
  {
    "name": "Border/Secondary",
    "cssVar": "--sem-border-secondary",
    "scope": [
      "STROKE_COLOR"
    ],
    "light": "#e9edf0",
    "dark": "oklch(1 0 0 / 15%)",
    "$codeSyntax": {
      "WEB": "var(--sem-border-secondary)"
    }
  },
  {
    "name": "Background/Blur",
    "cssVar": "--sem-background-blur",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(1 0 0 / 82%)",
    "dark": "oklch(0.24 0.004 255 / 78%)",
    "$codeSyntax": {
      "WEB": "var(--sem-background-blur)"
    }
  },
  {
    "name": "Background/Blur hover",
    "cssVar": "--sem-background-blur-hover",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.94 0.003 255 / 78%)",
    "dark": "oklch(0.32 0.004 255 / 72%)",
    "$codeSyntax": {
      "WEB": "var(--sem-background-blur-hover)"
    }
  },
  {
    "name": "Data Vis/Negative",
    "cssVar": "--sem-data-vis-negative",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.57 0.185 24)",
    "dark": "oklch(0.7 0.17 24)",
    "$codeSyntax": {
      "WEB": "var(--sem-data-vis-negative)"
    }
  },
  {
    "name": "Fixed/Always dark (weakest)",
    "cssVar": "--sem-fixed-always-dark-weakest",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0 0 0 / 0.06)",
    "dark": "oklch(0 0 0 / 0.35)",
    "$codeSyntax": {
      "WEB": "var(--sem-fixed-always-dark-weakest)"
    }
  },
  {
    "name": "Fixed/Always light (weakest)",
    "cssVar": "--sem-fixed-always-light-weakest",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(1 0 0 / 0.7)",
    "dark": "oklch(1 0 0 / 10%)",
    "$codeSyntax": {
      "WEB": "var(--sem-fixed-always-light-weakest)"
    }
  },
  {
    "name": "Background/Inverse",
    "cssVar": "--sem-background-inverse",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#0c1014",
    "dark": "oklch(0.922 0 0)",
    "$codeSyntax": {
      "WEB": "var(--sem-background-inverse)"
    }
  },
  {
    "name": "Border/Focus",
    "cssVar": "--sem-border-focus",
    "scope": [
      "STROKE_COLOR"
    ],
    "light": "#3849da",
    "dark": "oklch(0.62 0.19 274)",
    "$codeSyntax": {
      "WEB": "var(--sem-border-focus)"
    }
  },
  {
    "name": "Reading/Code surface",
    "cssVar": "--sem-reading-code-surface",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.96 0.003 255)",
    "dark": "oklch(1 0 0 / 5%)",
    "$codeSyntax": {
      "WEB": "var(--sem-reading-code-surface)"
    }
  },
  {
    "name": "Reading/Highlight",
    "cssVar": "--sem-reading-highlight",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.94 0.08 100)",
    "dark": "oklch(0.82 0.12 100 / 40%)",
    "$codeSyntax": {
      "WEB": "var(--sem-reading-highlight)"
    }
  },
  {
    "name": "Text and Icon/Link",
    "cssVar": "--sem-text-icon-link",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.52 0.17 250)",
    "dark": "oklch(0.78 0.13 240)",
    "$codeSyntax": {
      "WEB": "var(--sem-text-icon-link)"
    }
  },
  {
    "name": "Reading/Marker",
    "cssVar": "--sem-reading-marker",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0 0 0 / 32%)",
    "dark": "oklch(1 0 0 / 34%)",
    "$codeSyntax": {
      "WEB": "var(--sem-reading-marker)"
    }
  },
  {
    "name": "Reading/Row hover",
    "cssVar": "--sem-reading-row-hover",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0 0 0 / 4%)",
    "dark": "var(\n    --base-paper-a06\n  )",
    "$codeSyntax": {
      "WEB": "var(--sem-reading-row-hover)"
    }
  },
  {
    "name": "Reading/Rule",
    "cssVar": "--sem-reading-rule",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0 0 0 / 8%)",
    "dark": "oklch(1 0 0 / 10%)",
    "$codeSyntax": {
      "WEB": "var(--sem-reading-rule)"
    }
  },
  {
    "name": "Reading/Selection",
    "cssVar": "--sem-reading-selection",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.52 0.17 250 / 0.16)",
    "dark": "var(\n    --base-blue-7813-a28\n  )",
    "$codeSyntax": {
      "WEB": "var(--sem-reading-selection)"
    }
  },
  {
    "name": "Overlay/Primary",
    "cssVar": "--sem-overlay-primary",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#0c1014b2",
    "dark": "#0c1014b2",
    "$codeSyntax": {
      "WEB": "var(--sem-overlay-primary)"
    }
  },
  {
    "name": "Scrollbar/Thumb",
    "cssVar": "--sem-scrollbar-thumb",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0 0 0 / 0.26)",
    "dark": "oklch(1 0 0 / 0.28)",
    "$codeSyntax": {
      "WEB": "var(--sem-scrollbar-thumb)"
    }
  },
  {
    "name": "Scrollbar/Thumb hover",
    "cssVar": "--sem-scrollbar-thumb-hover",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0 0 0 / 0.45)",
    "dark": "oklch(1 0 0 / 0.5)",
    "$codeSyntax": {
      "WEB": "var(--sem-scrollbar-thumb-hover)"
    }
  },
  {
    "name": "Status/Alert",
    "cssVar": "--sem-status-alert",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.577 0.245 27.325)",
    "dark": "oklch(0.704 0.191 22.216)",
    "$codeSyntax": {
      "WEB": "var(--sem-status-alert)"
    }
  },
  {
    "name": "Status/Record",
    "cssVar": "--sem-status-record",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.58 0.2 25)",
    "dark": "oklch(0.64 0.21 25)",
    "$codeSyntax": {
      "WEB": "var(--sem-status-record)"
    }
  },
  {
    "name": "Background/Recessed",
    "cssVar": "--sem-background-recessed",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.966 0.004 255)",
    "dark": "oklch(0.155 0.003 255)",
    "$codeSyntax": {
      "WEB": "var(--sem-background-recessed)"
    }
  },
  {
    "name": "Background/Blur (strong)",
    "cssVar": "--sem-background-blur-strong",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.998 0.001 255 / 94%)",
    "dark": "oklch(0.235 0.002 255 / 90%)",
    "$codeSyntax": {
      "WEB": "var(--sem-background-blur-strong)"
    }
  },
  {
    "name": "Background/Primary hover",
    "cssVar": "--sem-background-primary-hover",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#fbfbfb",
    "dark": "oklch(0.205 0 0)",
    "$codeSyntax": {
      "WEB": "var(--sem-background-primary-hover)"
    }
  },
  {
    "name": "Background/Primary",
    "cssVar": "--sem-background-primary",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#ffffff",
    "dark": "oklch(0.145 0 0)",
    "$codeSyntax": {
      "WEB": "var(--sem-background-primary)"
    }
  },
  {
    "name": "Background/Elevated",
    "cssVar": "--sem-background-elevated",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#ffffff",
    "dark": "oklch(0.205 0 0)",
    "$codeSyntax": {
      "WEB": "var(--sem-background-elevated)"
    }
  },
  {
    "name": "Background/Blur (strongest)",
    "cssVar": "--sem-background-blur-strongest",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.998 0.001 255 / 98%)",
    "dark": "oklch(0.19 0.002 255 / 98%)",
    "$codeSyntax": {
      "WEB": "var(--sem-background-blur-strongest)"
    }
  },
  {
    "name": "Background/Secondary",
    "cssVar": "--sem-background-secondary",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#f0f2f5",
    "dark": "#25292e",
    "$codeSyntax": {
      "WEB": "var(--sem-background-secondary)"
    }
  },
  {
    "name": "Text and Icon/Secondary",
    "cssVar": "--sem-text-icon-secondary",
    "scope": [
      "TEXT_FILL"
    ],
    "light": "#5f6670",
    "dark": "oklch(0.708 0 0)",
    "$codeSyntax": {
      "WEB": "var(--sem-text-icon-secondary)"
    }
  },
  {
    "name": "Text and Icon/Inverse",
    "cssVar": "--sem-text-icon-inverse",
    "scope": [
      "TEXT_FILL"
    ],
    "light": "#ffffff",
    "dark": "oklch(0.985 0 0)",
    "$codeSyntax": {
      "WEB": "var(--sem-text-icon-inverse)"
    }
  },
  {
    "name": "Text and Icon/Primary",
    "cssVar": "--sem-text-icon-primary",
    "scope": [
      "TEXT_FILL"
    ],
    "light": "#0c1014",
    "dark": "oklch(0.985 0 0)",
    "$codeSyntax": {
      "WEB": "var(--sem-text-icon-primary)"
    }
  },
  {
    "name": "Decorative/On chrome",
    "cssVar": "--sem-decorative-on-chrome",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#a1bbff",
    "dark": "#a1bbff",
    "$codeSyntax": {
      "WEB": "var(--sem-decorative-on-chrome)"
    }
  },
  {
    "name": "Background/Chrome",
    "cssVar": "--sem-background-chrome",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#363c44",
    "dark": "#363c44",
    "$codeSyntax": {
      "WEB": "var(--sem-background-chrome)"
    }
  },
  {
    "name": "Status/Neutral",
    "cssVar": "--sem-status-neutral",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#a1bbff",
    "dark": "#a1bbff",
    "$codeSyntax": {
      "WEB": "var(--sem-status-neutral)"
    }
  },
  {
    "name": "Background/Canvas",
    "cssVar": "--sem-background-canvas",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#ffffff",
    "dark": "#141414",
    "$codeSyntax": {
      "WEB": "var(--sem-background-canvas)"
    }
  },
  {
    "name": "Fixed/Always light (weaker)",
    "cssVar": "--sem-fixed-always-light-weaker",
    "scope": [
      "TEXT_FILL"
    ],
    "light": "oklch(1 0 0 / 75%)",
    "dark": "oklch(1 0 0 / 75%)",
    "$codeSyntax": {
      "WEB": "var(--sem-fixed-always-light-weaker)"
    }
  },
  {
    "name": "Fixed/Always dark",
    "cssVar": "--sem-fixed-always-dark",
    "scope": [
      "TEXT_FILL",
      "SHAPE_FILL"
    ],
    "light": "#0c1014",
    "dark": "#0c1014",
    "$codeSyntax": {
      "WEB": "var(--sem-fixed-always-dark)"
    }
  },
  {
    "name": "Fixed/Always light",
    "cssVar": "--sem-fixed-always-light",
    "scope": [
      "TEXT_FILL",
      "FRAME_FILL",
      "SHAPE_FILL",
      "STROKE_COLOR"
    ],
    "light": "#ffffff",
    "dark": "#ffffff",
    "$codeSyntax": {
      "WEB": "var(--sem-fixed-always-light)"
    }
  },
  {
    "name": "Text and Icon/Inverse (strong)",
    "cssVar": "--sem-text-icon-inverse-strong",
    "scope": [
      "TEXT_FILL"
    ],
    "light": "#ffffff",
    "dark": "oklch(0.205 0 0)",
    "$codeSyntax": {
      "WEB": "var(--sem-text-icon-inverse-strong)"
    }
  },
  {
    "name": "Text and Icon/Positive",
    "cssVar": "--sem-text-icon-positive",
    "scope": [
      "TEXT_FILL"
    ],
    "light": "#0e6c34",
    "dark": "oklch(0.72 0.12 145)",
    "$codeSyntax": {
      "WEB": "var(--sem-text-icon-positive)"
    }
  },
  {
    "name": "Text and Icon/Warning",
    "cssVar": "--sem-text-icon-warning",
    "scope": [
      "TEXT_FILL"
    ],
    "light": "oklch(0.52 0.13 82)",
    "dark": "oklch(0.78 0.13 82)",
    "$codeSyntax": {
      "WEB": "var(--sem-text-icon-warning)"
    }
  },
  {
    "name": "Text and Icon/Alert",
    "cssVar": "--sem-text-icon-alert",
    "scope": [
      "TEXT_FILL"
    ],
    "light": "#b74a00",
    "dark": "oklch(0.73 0.15 39)",
    "$codeSyntax": {
      "WEB": "var(--sem-text-icon-alert)"
    }
  },
  {
    "name": "Text and Icon/Primary (weak)",
    "cssVar": "--sem-text-icon-primary-weak",
    "scope": [
      "TEXT_FILL",
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.34 0 0)",
    "dark": "oklch(0.86 0 0)",
    "$codeSyntax": {
      "WEB": "var(--sem-text-icon-primary-weak)"
    }
  },
  {
    "name": "Data Vis/Sequential 1",
    "cssVar": "--sem-data-vis-sequential-1",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL",
      "TEXT_FILL"
    ],
    "light": "oklch(0.44 0.2 274)",
    "dark": "oklch(0.62 0.19 274)",
    "$codeSyntax": {
      "WEB": "var(--sem-data-vis-sequential-1)"
    }
  },
  {
    "name": "Data Vis/Sequential 2",
    "cssVar": "--sem-data-vis-sequential-2",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL",
      "TEXT_FILL"
    ],
    "light": "oklch(0.52 0.19 274)",
    "dark": "oklch(0.68 0.17 274)",
    "$codeSyntax": {
      "WEB": "var(--sem-data-vis-sequential-2)"
    }
  },
  {
    "name": "Data Vis/Sequential 3",
    "cssVar": "--sem-data-vis-sequential-3",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL",
      "TEXT_FILL"
    ],
    "light": "oklch(0.6 0.17 274)",
    "dark": "oklch(0.74 0.14 274)",
    "$codeSyntax": {
      "WEB": "var(--sem-data-vis-sequential-3)"
    }
  },
  {
    "name": "Data Vis/Sequential 4",
    "cssVar": "--sem-data-vis-sequential-4",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL",
      "TEXT_FILL"
    ],
    "light": "oklch(0.7 0.13 274)",
    "dark": "oklch(0.8 0.11 274)",
    "$codeSyntax": {
      "WEB": "var(--sem-data-vis-sequential-4)"
    }
  },
  {
    "name": "Data Vis/Sequential 5",
    "cssVar": "--sem-data-vis-sequential-5",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL",
      "TEXT_FILL"
    ],
    "light": "oklch(0.8 0.09 274)",
    "dark": "oklch(0.86 0.08 274)",
    "$codeSyntax": {
      "WEB": "var(--sem-data-vis-sequential-5)"
    }
  },
  {
    "name": "Background/Secondary (stronger)",
    "cssVar": "--sem-background-secondary-stronger",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#dce0e5",
    "dark": "#363c44",
    "$codeSyntax": {
      "WEB": "var(--sem-background-secondary-stronger)"
    }
  },
  {
    "name": "Background/Secondary (weakest)",
    "cssVar": "--sem-background-secondary-weakest",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#f8f9f9",
    "dark": "oklch(0.269 0.008 254)",
    "$codeSyntax": {
      "WEB": "var(--sem-background-secondary-weakest)"
    }
  },
  {
    "name": "Background/Secondary (weak)",
    "cssVar": "--sem-background-secondary-weak",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#f3f5f7",
    "dark": "oklch(0.274 0.009 254)",
    "$codeSyntax": {
      "WEB": "var(--sem-background-secondary-weak)"
    }
  },
  {
    "name": "Text and Icon/On decorative",
    "cssVar": "--sem-text-icon-on-decorative",
    "scope": [
      "TEXT_FILL"
    ],
    "light": "#ffffff",
    "dark": "#0c1014",
    "$codeSyntax": {
      "WEB": "var(--sem-text-icon-on-decorative)"
    }
  },
  {
    "name": "Background/Unseen",
    "cssVar": "--sem-background-unseen",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#ebf1ff",
    "dark": "#24272e",
    "$codeSyntax": {
      "WEB": "var(--sem-background-unseen)"
    }
  },
  {
    "name": "Background/Unseen hover",
    "cssVar": "--sem-background-unseen-hover",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#e1e7f5",
    "dark": "#4d5057",
    "$codeSyntax": {
      "WEB": "var(--sem-background-unseen-hover)"
    }
  },
  {
    "name": "Background/Unseen plate",
    "cssVar": "--sem-background-unseen-plate",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#ffffff",
    "dark": "#2e3138",
    "$codeSyntax": {
      "WEB": "var(--sem-background-unseen-plate)"
    }
  },
  {
    "name": "Border/Hairline (strong)",
    "cssVar": "--sem-border-hairline-strong",
    "scope": [
      "STROKE_COLOR"
    ],
    "light": "oklch(0 0 0 / 0.26)",
    "dark": "oklch(1 0 0 / 0.5)",
    "$codeSyntax": {
      "WEB": "var(--sem-border-hairline-strong)"
    }
  },
  {
    "name": "identity/ink",
    "cssVar": "--sem-identity-ink",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#0c1014",
    "dark": "oklch(0.922 0 0)",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-ink)"
    }
  },
  {
    "name": "identity/ink-ink",
    "cssVar": "--sem-identity-ink-ink",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#ffffff",
    "dark": "oklch(0.205 0 0)",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-ink-ink)"
    }
  },
  {
    "name": "identity/violet",
    "cssVar": "--sem-identity-violet",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.55 0.12 305)",
    "dark": "oklch(0.75 0.12 305)",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-violet)"
    }
  },
  {
    "name": "identity/violet-ink",
    "cssVar": "--sem-identity-violet-ink",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#ffffff",
    "dark": "#0c1014",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-violet-ink)"
    }
  },
  {
    "name": "identity/coral",
    "cssVar": "--sem-identity-coral",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.62 0.15 39)",
    "dark": "oklch(0.73 0.15 39)",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-coral)"
    }
  },
  {
    "name": "identity/coral-ink",
    "cssVar": "--sem-identity-coral-ink",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#0c1014",
    "dark": "#0c1014",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-coral-ink)"
    }
  },
  {
    "name": "identity/teal",
    "cssVar": "--sem-identity-teal",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.72 0.11 190)",
    "dark": "oklch(0.72 0.11 190)",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-teal)"
    }
  },
  {
    "name": "identity/teal-ink",
    "cssVar": "--sem-identity-teal-ink",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#0c1014",
    "dark": "#0c1014",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-teal-ink)"
    }
  },
  {
    "name": "identity/ochre",
    "cssVar": "--sem-identity-ochre",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.66 0.084 64)",
    "dark": "oklch(0.77 0.086 68)",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-ochre)"
    }
  },
  {
    "name": "identity/ochre-ink",
    "cssVar": "--sem-identity-ochre-ink",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#0c1014",
    "dark": "#0c1014",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-ochre-ink)"
    }
  },
  {
    "name": "identity/indigo",
    "cssVar": "--sem-identity-indigo",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#4a5df9",
    "dark": "oklch(0.68 0.17 274)",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-indigo)"
    }
  },
  {
    "name": "identity/indigo-ink",
    "cssVar": "--sem-identity-indigo-ink",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#ffffff",
    "dark": "#0c1014",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-indigo-ink)"
    }
  },
  {
    "name": "identity/green",
    "cssVar": "--sem-identity-green",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "oklch(0.72 0.12 145)",
    "dark": "oklch(0.72 0.12 145)",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-green)"
    }
  },
  {
    "name": "identity/green-ink",
    "cssVar": "--sem-identity-green-ink",
    "scope": [
      "FRAME_FILL",
      "SHAPE_FILL"
    ],
    "light": "#0c1014",
    "dark": "#0c1014",
    "$codeSyntax": {
      "WEB": "var(--sem-identity-green-ink)"
    }
  }
]

export const DS_SPACING_TOKENS: DsScalarToken[] = [
  {
    "name": "spacing/3xs",
    "value": 2,
    "scope": [
      "GAP",
      "WIDTH_HEIGHT"
    ]
  },
  {
    "name": "spacing/2xs",
    "value": 4,
    "scope": [
      "GAP",
      "WIDTH_HEIGHT"
    ]
  },
  {
    "name": "spacing/xs",
    "value": 6,
    "scope": [
      "GAP",
      "WIDTH_HEIGHT"
    ]
  },
  {
    "name": "spacing/sm",
    "value": 8,
    "scope": [
      "GAP",
      "WIDTH_HEIGHT"
    ]
  },
  {
    "name": "spacing/md",
    "value": 12,
    "scope": [
      "GAP",
      "WIDTH_HEIGHT"
    ]
  },
  {
    "name": "spacing/lg",
    "value": 16,
    "scope": [
      "GAP",
      "WIDTH_HEIGHT"
    ]
  },
  {
    "name": "spacing/xl",
    "value": 20,
    "scope": [
      "GAP",
      "WIDTH_HEIGHT"
    ]
  },
  {
    "name": "spacing/2xl",
    "value": 24,
    "scope": [
      "GAP",
      "WIDTH_HEIGHT"
    ]
  },
  {
    "name": "spacing/3xl",
    "value": 28,
    "scope": [
      "GAP",
      "WIDTH_HEIGHT"
    ]
  },
  {
    "name": "spacing/4xl",
    "value": 32,
    "scope": [
      "GAP",
      "WIDTH_HEIGHT"
    ]
  },
  {
    "name": "spacing/5xl",
    "value": 40,
    "scope": [
      "GAP",
      "WIDTH_HEIGHT"
    ]
  }
]

export const DS_RADIUS_TOKENS: DsScalarToken[] = [
  {
    "name": "radius/xs",
    "cssVar": "--radius-xs",
    "value": 4,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/sm",
    "cssVar": "--radius-sm",
    "value": 8,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/md",
    "cssVar": "--radius-md",
    "value": 10,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/lg",
    "cssVar": "--radius-lg",
    "value": 12,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/xl",
    "cssVar": "--radius-xl",
    "value": 12,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/2xl",
    "cssVar": "--radius-2xl",
    "value": 14,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/3xl",
    "cssVar": "--radius-3xl",
    "value": 16,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/4xl",
    "cssVar": "--radius-4xl",
    "value": 16,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/5xl",
    "cssVar": "--radius-5xl",
    "value": 18,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/6xl",
    "cssVar": "--radius-6xl",
    "value": 22,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/7xl",
    "cssVar": "--radius-7xl",
    "value": 26,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/8xl",
    "cssVar": "--radius-8xl",
    "value": 30,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/9xl",
    "cssVar": "--radius-9xl",
    "value": 34,
    "scope": [
      "CORNER_RADIUS"
    ]
  },
  {
    "name": "radius/pill",
    "value": 999,
    "scope": [
      "CORNER_RADIUS"
    ]
  }
]

export const DS_TEXT_STYLES: DsTextStyle[] = [
  {
    "name": "Display",
    "cssPrefix": "--type-display",
    "size": 40,
    "lineHeight": 44,
    "weight": 650,
    "tracking": -0.035
  },
  {
    "name": "Heading/H1",
    "cssPrefix": "--type-h1",
    "size": 36,
    "lineHeight": 40,
    "weight": 650,
    "tracking": -0.035
  },
  {
    "name": "Heading/H2",
    "cssPrefix": "--type-h2",
    "size": 32,
    "lineHeight": 36,
    "weight": 650,
    "tracking": -0.03
  },
  {
    "name": "Heading/H3",
    "cssPrefix": "--type-h3",
    "size": 24,
    "lineHeight": 26,
    "weight": 650,
    "tracking": -0.025
  },
  {
    "name": "Heading/H4",
    "cssPrefix": "--type-h4",
    "size": 20,
    "lineHeight": 22,
    "weight": 650,
    "tracking": -0.02
  },
  {
    "name": "Body/Default",
    "cssPrefix": "--type-body",
    "cssUtility": "text-body",
    "size": 16,
    "lineHeight": 26,
    "weight": 400,
    "tracking": -0.02
  },
  {
    "name": "Body/Default Semi bold",
    "cssPrefix": "--type-bodySemibold",
    "size": 16,
    "lineHeight": 26,
    "weight": 600,
    "tracking": -0.02
  },
  {
    "name": "Body/Small",
    "cssPrefix": "--type-bodySm",
    "cssUtility": "text-body-sm",
    "size": 14,
    "lineHeight": 22,
    "weight": 400,
    "tracking": -0.01
  },
  {
    "name": "Body/Small Semi bold",
    "cssPrefix": "--type-bodySmSemibold",
    "size": 14,
    "lineHeight": 22,
    "weight": 600,
    "tracking": -0.01
  },
  {
    "name": "Caption",
    "cssPrefix": "--type-caption",
    "cssUtility": "text-caption",
    "size": 12,
    "lineHeight": 16,
    "weight": 500,
    "tracking": 0
  },
  {
    "name": "Caption/Semi bold",
    "cssPrefix": "--type-captionSemibold",
    "size": 12,
    "lineHeight": 16,
    "weight": 600,
    "tracking": 0
  }
]

export const DS_UI_TEXT_STYLES: DsUiTextStyle[] = [
  {
    "name": "Badge",
    "cssUtility": "text-badge",
    "size": 10,
    "lineHeight": 10,
    "tracking": 0
  }
]

export const DS_ICON_SCALE: DsIconStep[] = [
  {
    "name": "marker",
    "value": 12,
    "usage": "Passive status markers, dense inline pills."
  },
  {
    "name": "inline",
    "value": 14,
    "usage": "Secondary or inline chrome."
  },
  {
    "name": "action",
    "value": 16,
    "usage": "Default action icons."
  },
  {
    "name": "chrome",
    "value": 18,
    "usage": "Primary floating chrome."
  },
  {
    "name": "header",
    "value": 20,
    "usage": "Details-view header controls."
  },
  {
    "name": "feature",
    "value": 24,
    "usage": "Feature moments and empty states."
  }
]

export const DS_MOTION_TOKENS: DsMotionToken[] = [
  {
    "name": "crossfade",
    "visualDuration": 0.15,
    "bounce": 0
  },
  {
    "name": "calm",
    "visualDuration": 0.24,
    "bounce": 0
  },
  {
    "name": "snappy",
    "visualDuration": 0.18,
    "bounce": 0.08
  },
  {
    "name": "navigation",
    "visualDuration": 0.36,
    "bounce": 0.08
  },
  {
    "name": "fullScreen",
    "visualDuration": 0.45,
    "bounce": 0.1
  },
  {
    "name": "lively",
    "visualDuration": 0.3,
    "bounce": 0.2
  },
  {
    "name": "sinkInRecede",
    "visualDuration": 0.24,
    "bounce": 0.2
  }
]
