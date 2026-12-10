// GENERATED FILE — do not edit by hand.
// Regenerate with: node scripts/build-ds-nav-registry.mjs
//
// The /ds documentation navigation: every <DsSection> on the page, in the order
// it renders, grouped by surface and tagged with the functional category the
// browse index groups by. Parsed out of ds-matrix.tsx + sections/*.tsx, so a
// section that moves or disappears moves in the sidebar with it.
// Paths belong to this checkout, not the caller's cwd.
//
// 187 sections across 6 surfaces.

export const DS_CATEGORIES = [
  "Action",
  "Chat",
  "Container",
  "Content",
  "Data Input",
  "Data Visualization",
  "Feedback & Status",
  "Layout",
  "Navigation",
  "Overlay",
  "Table & List",
  "Utility"
] as const

export type DsCategory = (typeof DS_CATEGORIES)[number]

export type DsNavSection = {
  /** Matrix id, e.g. "B.1" / "A3" — the label the Figma frames carry. */
  matrix: string
  surface: string
  component: string
  title: string
  category: DsCategory
  /**
   * The folder this component is listed under inside its group. Authored in
   * `scripts/ds-nav-folders.mjs`, which is also where the order comes from —
   * `sections` below is sorted by it.
   */
  folder: string
  /** Shared primitives this component instances, declared on the section. */
  composes: string[]
  /**
   * The `state` name of every specimen cell the section draws, in render
   * order — the third field of its `data-ds-state` selector. Parsed from the
   * `<DsState>` tags, so it cannot drift from what the page mounts. Empty for
   * the prose-only sections that draw no cell. Unreachable states are absent by
   * design: they render nothing, so there is nothing to peek at.
   */
  states: string[]
  /** Sections that declare this one in `composes` — derived, never authored. */
  usedBy: string[]
}

/** One folder inside a group: a heading and the rows listed under it. */
export type DsNavFolder = {
  title: string
  components: string[]
}

export type DsNavSurface = {
  surface: string
  title: string
  /**
   * Every section in the group, flat and in reading order — folder by folder,
   * and inside a folder in the order `ds-nav-folders.mjs` lists them.
   */
  sections: DsNavSection[]
  /**
   * The same rows, grouped. The panel renders from this so the folder layer is
   * read rather than re-derived by scanning `sections` for boundaries; every
   * other consumer keeps reading the flat list.
   */
  folders: DsNavFolder[]
}

/** Stable DOM id for a section anchor. Mirrored by <DsSection>. */
export function dsSectionId(surface: string, component: string): string {
  return `ds-${surface}--${component}`
}

export const DS_NAV: DsNavSurface[] = [
  {
    "surface": "ui",
    "title": "UI primitives",
    "sections": [
      {
        "surface": "ui",
        "component": "button",
        "matrix": "UI.9",
        "title": "Button",
        "composes": [],
        "states": [
          "variant-default",
          "variant-outline",
          "variant-secondary",
          "variant-ghost",
          "variant-quiet",
          "variant-destructive-ghost",
          "variant-sidebar",
          "variant-toolbar",
          "variant-destructive",
          "variant-link",
          "size-xs",
          "size-sm",
          "size-default",
          "size-lg",
          "size-xl",
          "size-2xl",
          "size-icon-xs",
          "size-icon-sm",
          "size-icon",
          "size-icon-lg",
          "size-icon-xl",
          "icon-primary",
          "icon-expanded",
          "icon-disabled",
          "icon-inverse",
          "hover-default",
          "hover-outline",
          "hover-secondary",
          "hover-ghost",
          "hover-quiet",
          "hover-destructive-ghost",
          "hover-sidebar",
          "hover-toolbar",
          "hover-destructive",
          "hover-link",
          "focus-visible-default",
          "focus-visible-destructive",
          "aria-expanded-outline",
          "aria-expanded-secondary",
          "aria-expanded-ghost",
          "aria-expanded-quiet",
          "aria-expanded-destructive-ghost",
          "aria-expanded-sidebar",
          "aria-expanded-toolbar",
          "disabled",
          "aria-invalid",
          "icon-inline-start",
          "icon-inline-end"
        ],
        "category": "Action",
        "folder": "Controls",
        "usedBy": [
          "ui/sheet",
          "ui/list-row",
          "ui/action-modal",
          "left-panel/b16-sidebar-trigger",
          "left-panel/left-panel-toggle",
          "left-panel/right-panel-toggle",
          "left-panel/global-nav-row",
          "project-details/details-header",
          "project-details/action-bar",
          "project-details/space-header",
          "project-details/space-empty-states",
          "project-details/access-controls",
          "project-details/portfolio-row-editor",
          "project-details/chart-playground",
          "project-details/chart-card",
          "project-details/project-stage-name-editor",
          "project-details/artifact-overflow-menu",
          "project-details/automations-overview",
          "project-details/google-doc-object-card",
          "right-panel/panel-header",
          "right-panel/personal-harness-menu",
          "right-panel/team-tab",
          "right-panel/personal-memory-tab",
          "right-panel/team-roster-row",
          "right-panel/invite-empty-state",
          "right-panel/join-requests-section",
          "right-panel/artifact-view",
          "right-panel/google-doc-source-meta",
          "chat/conversation-status",
          "chat/approval-card",
          "chat/selection-actions",
          "chat/chats-view",
          "chat/feedback-conversation",
          "chat/feedback-controls",
          "chat/answer-option-cards",
          "chat/answer-insights",
          "chat/context-card",
          "modals/new-project-modal",
          "modals/edit-project-modal",
          "modals/archive-project-modal",
          "modals/move-project-modal",
          "modals/create-modal",
          "modals/share-modal",
          "modals/source-connect-modal",
          "modals/rename-session-modal",
          "modals/edit-summary-modal",
          "modals/manager-review-modal",
          "modals/personal-tool-setup-modal",
          "modals/theme-settings-modal",
          "modals/workspace-theme-picker",
          "modals/settings-account-section",
          "modals/settings-mac-app-section",
          "modals/settings-feedback-forms"
        ]
      },
      {
        "surface": "ui",
        "component": "input",
        "matrix": "UI.3",
        "title": "Input",
        "composes": [],
        "states": [
          "placeholder",
          "outline",
          "code",
          "inline",
          "inline-edit",
          "title",
          "sidebar",
          "value",
          "focus-visible",
          "disabled",
          "disabled-with-value",
          "aria-invalid",
          "aria-invalid-focus-visible",
          "with-leading-icon-search"
        ],
        "category": "Data Input",
        "folder": "Controls",
        "usedBy": [
          "project-details/project-stage-name-editor",
          "project-details/automations-overview",
          "modals/new-project-modal",
          "modals/edit-project-modal",
          "modals/move-project-modal",
          "modals/create-modal",
          "modals/source-connect-modal",
          "modals/rename-session-modal",
          "modals/personal-tool-setup-modal",
          "modals/workspace-theme-picker",
          "modals/settings-feedback-forms"
        ]
      },
      {
        "surface": "ui",
        "component": "textarea",
        "matrix": "UI.8",
        "title": "Textarea",
        "composes": [],
        "states": [
          "placeholder",
          "table",
          "code",
          "memory",
          "title",
          "value",
          "value-overflowing",
          "focus-visible",
          "disabled",
          "aria-invalid",
          "aria-invalid-focus-visible"
        ],
        "category": "Data Input",
        "folder": "Controls",
        "usedBy": [
          "project-details/portfolio-row-editor",
          "right-panel/personal-memory-tab",
          "modals/new-project-modal",
          "modals/edit-project-modal",
          "modals/edit-summary-modal",
          "modals/manager-review-modal",
          "modals/settings-feedback-forms"
        ]
      },
      {
        "surface": "ui",
        "component": "tab-strip",
        "matrix": "UI.7",
        "title": "TabStrip",
        "composes": [],
        "states": [
          "browser-first-selected",
          "browser-file-selected",
          "md-first-selected",
          "md-last-selected",
          "pill-md-first-selected",
          "pill-md-last-selected",
          "pill-closable-rest",
          "pill-closable-hover",
          "pill-closable-close-focus-visible",
          "pill-closable-scrolled-to-selection",
          "pill-inactive-hover",
          "pill-sm-with-icons",
          "md-justify-center",
          "md-with-icon",
          "sm-with-icons",
          "sm-label-only",
          "inactive-hover",
          "focus-visible",
          "overflow-unclipped"
        ],
        "category": "Navigation",
        "folder": "Controls",
        "usedBy": [
          "project-details/chart-playground",
          "project-details/automations-overview",
          "right-panel/right-panel",
          "right-panel/panel-header"
        ]
      },
      {
        "surface": "ui",
        "component": "cell",
        "matrix": "UI.10",
        "title": "Cell",
        "composes": [],
        "states": [
          "type-list-cell",
          "type-people-cell",
          "region-trailing",
          "selected",
          "size-52-people",
          "size-50-people",
          "size-50",
          "size-44",
          "size-56",
          "size-68"
        ],
        "category": "Table & List",
        "folder": "Containers",
        "usedBy": [
          "project-details/access-controls",
          "project-details/d4-detail-row",
          "right-panel/people-list",
          "chat/chat-suggestions-popover",
          "chat/mention-palette",
          "modals/workspace-search-modal"
        ]
      },
      {
        "surface": "ui",
        "component": "collapsible",
        "matrix": "UI.2",
        "title": "Collapsible",
        "composes": [],
        "states": [
          "closed",
          "open",
          "disabled"
        ],
        "category": "Container",
        "folder": "Containers",
        "usedBy": []
      },
      {
        "surface": "ui",
        "component": "separator",
        "matrix": "UI.4",
        "title": "Separator (Divider)",
        "composes": [],
        "states": [
          "horizontal",
          "horizontal-inset",
          "thick",
          "vertical",
          "horizontal-semantic"
        ],
        "category": "Layout",
        "folder": "Containers",
        "usedBy": [
          "project-details/google-doc-object-card",
          "right-panel/people-list",
          "right-panel/card-reader"
        ]
      },
      {
        "surface": "ui",
        "component": "sheet",
        "matrix": "UI.5",
        "title": "Sheet",
        "composes": [
          "ui/button"
        ],
        "states": [
          "side-right",
          "side-left",
          "side-top",
          "side-bottom",
          "no-close-button",
          "with-footer",
          "close-button-hover",
          "close-button-focus-visible",
          "closed-trigger-only"
        ],
        "category": "Overlay",
        "folder": "Containers",
        "usedBy": []
      },
      {
        "surface": "ui",
        "component": "list-row",
        "matrix": "NV.10",
        "title": "List row",
        "composes": [
          "ui/button"
        ],
        "states": [
          "rest",
          "plate-only",
          "hover",
          "focus-visible",
          "static",
          "no-trailing",
          "coarse-pointer"
        ],
        "category": "Navigation",
        "folder": "Rows & headings",
        "usedBy": [
          "project-details/d4-detail-row",
          "chat/chats-view"
        ]
      },
      {
        "surface": "ui",
        "component": "drivers-cell",
        "matrix": "VW.8",
        "title": "DriversPile",
        "composes": [
          "ui/person-avatar",
          "ui/member-profile-card"
        ],
        "states": [
          "single",
          "three",
          "overflow",
          "names-only",
          "interactive",
          "empty"
        ],
        "category": "Content",
        "folder": "Rows & headings",
        "usedBy": [
          "project-details/portfolio-row"
        ]
      },
      {
        "surface": "ui",
        "component": "section-heading",
        "matrix": "NV.11",
        "title": "Section heading",
        "composes": [],
        "states": [
          "tier-top",
          "tier-nested",
          "tier-sub",
          "all-three",
          "truncated"
        ],
        "category": "Navigation",
        "folder": "Rows & headings",
        "usedBy": [
          "project-details/space-view",
          "project-details/sandbox-view",
          "project-details/project-priorities-table",
          "project-details/automations-overview",
          "chat/chats-view"
        ]
      },
      {
        "surface": "ui",
        "component": "dropdown-menu",
        "matrix": "O.1",
        "title": "DropdownMenu",
        "composes": [],
        "states": [
          "open",
          "closed"
        ],
        "category": "Overlay",
        "folder": "Overlays",
        "usedBy": [
          "left-panel/project-folder-menu",
          "left-panel/a5-overlay-states",
          "project-details/c4-status-pill",
          "project-details/space-header",
          "project-details/access-controls",
          "project-details/portfolio-row",
          "project-details/chart-playground",
          "project-details/chart-card",
          "project-details/b14-stage-row-actions",
          "project-details/artifact-overflow-menu",
          "project-details/google-doc-object-card",
          "right-panel/personal-harness-menu",
          "right-panel/personal-memory-tab",
          "right-panel/team-roster-row",
          "chat/chat-context-banner",
          "chat/composer-harness-pill",
          "chat/harness-local-setup"
        ]
      },
      {
        "surface": "ui",
        "component": "tooltip",
        "matrix": "O.2",
        "title": "Tooltip",
        "composes": [],
        "states": [
          "open"
        ],
        "category": "Overlay",
        "folder": "Overlays",
        "usedBy": [
          "ui/truncated-title",
          "left-panel/left-panel-toggle",
          "left-panel/right-panel-toggle",
          "left-panel/project-folder-menu",
          "left-panel/b2-sidebar-menu-button",
          "left-panel/b12-trailing-cluster",
          "project-details/details-header",
          "project-details/action-bar",
          "project-details/space-header",
          "project-details/portfolio-row",
          "project-details/project-priorities-table",
          "project-details/project-summary-section",
          "project-details/b14-stage-row-actions",
          "project-details/artifact-overflow-menu",
          "project-details/google-doc-object-card",
          "right-panel/panel-header",
          "right-panel/personal-memory-tab",
          "right-panel/team-roster-row",
          "right-panel/google-doc-source-meta",
          "chat/chat-composer",
          "chat/chat-context-banner",
          "chat/voice-dictation-bar",
          "chat/composer-harness-pill",
          "chat/answer-ref-pill",
          "chat/answer-insights",
          "chat/context-card",
          "chat/floating-card"
        ]
      },
      {
        "surface": "ui",
        "component": "action-modal",
        "matrix": "O.3",
        "title": "ActionModal",
        "composes": [
          "ui/button"
        ],
        "states": [
          "open",
          "canvas-insets-expanded",
          "canvas-insets-collapsed",
          "canvas-insets-right-panel",
          "placement-viewport",
          "appearance-dark"
        ],
        "category": "Overlay",
        "folder": "Overlays",
        "usedBy": [
          "project-details/portfolio-row",
          "modals/new-project-modal",
          "modals/edit-project-modal",
          "modals/archive-project-modal",
          "modals/move-project-modal",
          "modals/create-modal",
          "modals/share-modal",
          "modals/source-connect-modal",
          "modals/rename-session-modal",
          "modals/edit-summary-modal",
          "modals/manager-review-modal",
          "modals/personal-tool-setup-modal",
          "modals/theme-settings-modal",
          "modals/settings-feedback-forms"
        ]
      },
      {
        "surface": "ui",
        "component": "external-link-hover",
        "matrix": "O.4",
        "title": "External link hover",
        "composes": [],
        "states": [
          "external-link"
        ],
        "category": "Overlay",
        "folder": "Overlays",
        "usedBy": []
      },
      {
        "surface": "ui",
        "component": "artifact-category-badge",
        "matrix": "AR.3",
        "title": "ArtifactCategoryBadge — all nine categories",
        "composes": [
          "ui/meta-badge"
        ],
        "states": [
          "strategy",
          "prd",
          "uxr",
          "design",
          "analytics",
          "task",
          "experiment-automation",
          "meeting-source",
          "document-fallback",
          "design-feedback-review",
          "header-register",
          "icon-only"
        ],
        "category": "Feedback & Status",
        "folder": "Status & feedback",
        "usedBy": [
          "project-details/stage-detail",
          "right-panel/card-reader",
          "chat/artifact-object-card"
        ]
      },
      {
        "surface": "ui",
        "component": "artifact-kind-badge",
        "matrix": "AR.4",
        "title": "ArtifactKindBadge — the three render kinds",
        "composes": [
          "ui/meta-badge"
        ],
        "states": [
          "document",
          "design-prototype",
          "analytics-dashboard"
        ],
        "category": "Feedback & Status",
        "folder": "Status & feedback",
        "usedBy": [
          "chat/conversation-context-stack"
        ]
      },
      {
        "surface": "ui",
        "component": "artifact-lifecycle-badge",
        "matrix": "AR.5",
        "title": "ReviewStatePill",
        "composes": [
          "ui/meta-badge"
        ],
        "states": [
          "review-draft",
          "review-in-review",
          "review-approved",
          "review-shipped",
          "review-archived",
          "review-undefined"
        ],
        "category": "Feedback & Status",
        "folder": "Status & feedback",
        "usedBy": [
          "project-details/artifact-meta"
        ]
      },
      {
        "surface": "ui",
        "component": "meta-badge",
        "matrix": "G.7",
        "title": "MetaBadge",
        "composes": [],
        "states": [
          "icon-leading",
          "dot-leading",
          "ring-dot-leading",
          "no-leading",
          "label-class-override"
        ],
        "category": "Feedback & Status",
        "folder": "Status & feedback",
        "usedBy": [
          "ui/artifact-category-badge",
          "ui/artifact-kind-badge",
          "ui/artifact-lifecycle-badge",
          "right-panel/team-roster-row",
          "right-panel/google-doc-source-meta"
        ]
      },
      {
        "surface": "ui",
        "component": "skeleton",
        "matrix": "UI.6",
        "title": "Skeleton",
        "composes": [],
        "states": [
          "pulse-at-rest",
          "frozen-reduced-motion",
          "sidebar-row-icon-and-text"
        ],
        "category": "Feedback & Status",
        "folder": "Status & feedback",
        "usedBy": []
      },
      {
        "surface": "ui",
        "component": "person-avatar",
        "matrix": "G.6",
        "title": "PersonAvatar",
        "composes": [],
        "states": [
          "photo",
          "initials-fallback",
          "corner-smooth",
          "large",
          "role-button"
        ],
        "category": "Content",
        "folder": "Identity",
        "usedBy": [
          "ui/drivers-cell",
          "ui/facepile",
          "ui/team-facepile",
          "ui/member-profile-card",
          "project-details/access-controls",
          "project-details/portfolio-row",
          "project-details/project-priorities-table",
          "project-details/artifact-meta",
          "right-panel/team-roster-row",
          "right-panel/people-list",
          "right-panel/version-history",
          "chat/chat-composer",
          "chat/mention-palette",
          "chat/answer-context-refs",
          "modals/settings-account-section"
        ]
      },
      {
        "surface": "ui",
        "component": "facepile",
        "matrix": "G.3",
        "title": "Facepile",
        "composes": [
          "ui/person-avatar",
          "ui/member-profile-card"
        ],
        "states": [
          "rest",
          "single",
          "overflow",
          "interactive",
          "face-hover",
          "face-focus-visible",
          "css-length-size",
          "no-overlap"
        ],
        "category": "Content",
        "folder": "Identity",
        "usedBy": [
          "project-details/task-checklist"
        ]
      },
      {
        "surface": "ui",
        "component": "team-facepile",
        "matrix": "G.4",
        "title": "TeamFacepile",
        "composes": [
          "ui/person-avatar",
          "ui/member-profile-card"
        ],
        "states": [
          "rest",
          "overflow-token",
          "size-scale",
          "face-hover",
          "overflow-token-focus-visible"
        ],
        "category": "Content",
        "folder": "Identity",
        "usedBy": [
          "project-details/space-header"
        ]
      },
      {
        "surface": "ui",
        "component": "member-profile-card",
        "matrix": "G.5",
        "title": "MemberProfileCard / OverflowMembersCard",
        "composes": [
          "ui/person-avatar"
        ],
        "states": [
          "trigger-rest",
          "trigger-hover",
          "overflow-trigger-rest"
        ],
        "category": "Overlay",
        "folder": "Identity",
        "usedBy": [
          "ui/drivers-cell",
          "ui/facepile",
          "ui/team-facepile",
          "project-details/access-controls",
          "project-details/portfolio-row",
          "project-details/project-priorities-table",
          "project-details/artifact-meta",
          "right-panel/people-list",
          "right-panel/version-history"
        ]
      },
      {
        "surface": "ui",
        "component": "source-mark",
        "matrix": "H.23",
        "title": "SourceMark",
        "composes": [],
        "states": [
          "google-doc",
          "google-sheet",
          "google-slides",
          "google-chat",
          "meeting-notes",
          "app-doc",
          "dashboard",
          "experiment",
          "diff",
          "app-artifact",
          "visualization",
          "wiki",
          "link",
          "mono-override-google-doc",
          "mono-override-app-doc",
          "mono-override-link"
        ],
        "category": "Content",
        "folder": "Source marks",
        "usedBy": [
          "ui/source-stamp",
          "ui/source-glyph-brand-tile",
          "ui/source-glyph-logo-mark"
        ]
      },
      {
        "surface": "ui",
        "component": "source-stamp",
        "matrix": "H.24",
        "title": "SourceStamp",
        "composes": [
          "ui/source-mark"
        ],
        "states": [
          "default",
          "kind-app-artifact",
          "kind-link",
          "size-css-var",
          "size-20",
          "size-44",
          "border-2px",
          "fill-0",
          "fill-24",
          "overlay"
        ],
        "category": "Content",
        "folder": "Source marks",
        "usedBy": []
      },
      {
        "surface": "ui",
        "component": "source-glyph-brand-tile",
        "matrix": "H.21",
        "title": "BrandTileGlyph",
        "composes": [
          "ui/source-mark"
        ],
        "states": [
          "google-doc",
          "google-sheet",
          "google-slides",
          "google-chat",
          "meeting-notes",
          "app-doc",
          "dashboard",
          "experiment",
          "diff",
          "app-artifact",
          "visualization",
          "wiki",
          "link",
          "size-14",
          "size-32"
        ],
        "category": "Content",
        "folder": "Source marks",
        "usedBy": [
          "project-details/d4-detail-row",
          "project-details/artifact-meta",
          "right-panel/key-context-tab"
        ]
      },
      {
        "surface": "ui",
        "component": "source-glyph-logo-mark",
        "matrix": "H.22",
        "title": "LogoMarkGlyph",
        "composes": [
          "ui/source-mark"
        ],
        "states": [
          "google-doc",
          "google-sheet",
          "google-slides",
          "google-chat",
          "meeting-notes",
          "app-doc",
          "dashboard",
          "experiment",
          "diff",
          "app-artifact",
          "visualization",
          "wiki",
          "link",
          "size-14",
          "size-32"
        ],
        "category": "Content",
        "folder": "Source marks",
        "usedBy": [
          "project-details/artifact-meta"
        ]
      },
      {
        "surface": "ui",
        "component": "animated-chevron",
        "matrix": "G.9",
        "title": "AnimatedChevron",
        "composes": [],
        "states": [
          "right-closed",
          "right-open",
          "down-closed",
          "down-open",
          "size-chrome",
          "right-open-reduced-motion"
        ],
        "category": "Utility",
        "folder": "Icons & text",
        "usedBy": [
          "project-details/c4-status-pill",
          "project-details/portfolio-row",
          "project-details/automations-overview"
        ]
      },
      {
        "surface": "ui",
        "component": "folder-icon",
        "matrix": "G.18",
        "title": "FolderIcon",
        "composes": [],
        "states": [
          "closed",
          "open",
          "size-marker",
          "size-inline",
          "size-chrome",
          "size-header",
          "size-feature",
          "open-chrome",
          "inherited-color",
          "open-reduced-motion",
          "closed-reduced-motion"
        ],
        "category": "Navigation",
        "folder": "Icons & text",
        "usedBy": [
          "project-details/space-folder-chips",
          "project-details/automations-overview",
          "modals/workspace-search-modal"
        ]
      },
      {
        "surface": "ui",
        "component": "truncated-title",
        "matrix": "G.8",
        "title": "TruncatedTitle",
        "composes": [
          "ui/tooltip"
        ],
        "states": [
          "inert",
          "clipped"
        ],
        "category": "Content",
        "folder": "Icons & text",
        "usedBy": [
          "left-panel/sidebar-session-meta"
        ]
      }
    ],
    "folders": [
      {
        "title": "Controls",
        "components": [
          "button",
          "input",
          "textarea",
          "tab-strip"
        ]
      },
      {
        "title": "Containers",
        "components": [
          "cell",
          "collapsible",
          "separator",
          "sheet"
        ]
      },
      {
        "title": "Rows & headings",
        "components": [
          "list-row",
          "drivers-cell",
          "section-heading"
        ]
      },
      {
        "title": "Overlays",
        "components": [
          "dropdown-menu",
          "tooltip",
          "action-modal",
          "external-link-hover"
        ]
      },
      {
        "title": "Status & feedback",
        "components": [
          "artifact-category-badge",
          "artifact-kind-badge",
          "artifact-lifecycle-badge",
          "meta-badge",
          "skeleton"
        ]
      },
      {
        "title": "Identity",
        "components": [
          "person-avatar",
          "facepile",
          "team-facepile",
          "member-profile-card"
        ]
      },
      {
        "title": "Source marks",
        "components": [
          "source-mark",
          "source-stamp",
          "source-glyph-brand-tile",
          "source-glyph-logo-mark"
        ]
      },
      {
        "title": "Icons & text",
        "components": [
          "animated-chevron",
          "folder-icon",
          "truncated-title"
        ]
      }
    ]
  },
  {
    "surface": "left-panel",
    "title": "Left panel",
    "sections": [
      {
        "surface": "left-panel",
        "component": "b1-panel-shell",
        "matrix": "B1",
        "title": "Panel shell",
        "composes": [
          "left-panel/global-nav",
          "left-panel/b15-resize-handle"
        ],
        "states": [
          "shell-expanded-full-height"
        ],
        "category": "Layout",
        "folder": "Panel shell",
        "usedBy": [
          "left-panel/a1-collapse-state"
        ]
      },
      {
        "surface": "left-panel",
        "component": "a1-collapse-state",
        "matrix": "A1",
        "title": "Collapse state (expanded / collapsed rail)",
        "composes": [
          "left-panel/b1-panel-shell",
          "left-panel/b3-quick-link-row",
          "left-panel/global-nav",
          "left-panel/b15-resize-handle"
        ],
        "states": [
          "expanded",
          "collapsed-rail"
        ],
        "category": "Navigation",
        "folder": "Panel shell",
        "usedBy": []
      },
      {
        "surface": "left-panel",
        "component": "a6-background",
        "matrix": "A6",
        "title": "Background / glass",
        "composes": [],
        "states": [
          "themed-sidebar-chrome"
        ],
        "category": "Layout",
        "folder": "Panel shell",
        "usedBy": []
      },
      {
        "surface": "left-panel",
        "component": "a7-scrollbar",
        "matrix": "A7",
        "title": "Scrollbar states",
        "composes": [],
        "states": [],
        "category": "Utility",
        "folder": "Panel shell",
        "usedBy": []
      },
      {
        "surface": "left-panel",
        "component": "a8-persistence",
        "matrix": "A8",
        "title": "Persistence",
        "composes": [],
        "states": [],
        "category": "Utility",
        "folder": "Panel shell",
        "usedBy": []
      },
      {
        "surface": "left-panel",
        "component": "b15-resize-handle",
        "matrix": "B15",
        "title": "Resize handle",
        "composes": [],
        "states": [
          "expanded-col-resize",
          "collapsed-e-resize",
          "focus-visible"
        ],
        "category": "Utility",
        "folder": "Panel shell",
        "usedBy": [
          "left-panel/b1-panel-shell",
          "left-panel/a1-collapse-state"
        ]
      },
      {
        "surface": "left-panel",
        "component": "b16-sidebar-trigger",
        "matrix": "B16",
        "title": "SidebarTrigger",
        "composes": [
          "ui/button"
        ],
        "states": [
          "rest",
          "hover",
          "focus-visible",
          "active",
          "collapsed-pane"
        ],
        "category": "Navigation",
        "folder": "Panel shell",
        "usedBy": []
      },
      {
        "surface": "left-panel",
        "component": "left-panel-toggle",
        "matrix": "NV.12",
        "title": "Left panel toggle",
        "composes": [
          "ui/button",
          "ui/tooltip"
        ],
        "states": [
          "mounted-hidden-on-web"
        ],
        "category": "Navigation",
        "folder": "Panel shell",
        "usedBy": []
      },
      {
        "surface": "left-panel",
        "component": "right-panel-toggle",
        "matrix": "NV.13",
        "title": "Right panel toggle",
        "composes": [
          "ui/button",
          "ui/tooltip"
        ],
        "states": [
          "closed",
          "open",
          "hover",
          "open-hover",
          "focus-visible",
          "open-focus-visible",
          "seat",
          "seat-empty",
          "seat-clearance"
        ],
        "category": "Navigation",
        "folder": "Panel shell",
        "usedBy": [
          "right-panel/card-reader",
          "chat/conversation-details"
        ]
      },
      {
        "surface": "left-panel",
        "component": "sidebar-search",
        "matrix": "G.11",
        "title": "SidebarSearch",
        "composes": [
          "left-panel/sidebar-shortcut",
          "left-panel/b3-quick-link-row"
        ],
        "states": [
          "bare-icon",
          "icon-box",
          "hover-shortcut-revealed"
        ],
        "category": "Data Input",
        "folder": "Header & search",
        "usedBy": [
          "left-panel/global-nav",
          "left-panel/b3-quick-link-row",
          "left-panel/a5-overlay-states"
        ]
      },
      {
        "surface": "left-panel",
        "component": "sidebar-shortcut",
        "matrix": "G.13",
        "title": "SidebarShortcutHint / TooltipShortcutHint",
        "composes": [],
        "states": [
          "sidebar-hint-rest",
          "sidebar-hint-hover",
          "sidebar-hint-focus-visible",
          "tooltip-hint-bare",
          "tooltip-hint-in-tooltip"
        ],
        "category": "Utility",
        "folder": "Header & search",
        "usedBy": [
          "left-panel/sidebar-search",
          "left-panel/global-nav-row",
          "left-panel/b3-quick-link-row"
        ]
      },
      {
        "surface": "left-panel",
        "component": "global-nav",
        "matrix": "NV.1",
        "title": "Workspace navigation",
        "composes": [
          "left-panel/global-nav-row",
          "left-panel/global-nav-icons",
          "left-panel/sidebar-search",
          "left-panel/b3-quick-link-row"
        ],
        "states": [
          "rest"
        ],
        "category": "Navigation",
        "folder": "Tree & rows",
        "usedBy": [
          "left-panel/b1-panel-shell",
          "left-panel/a1-collapse-state"
        ]
      },
      {
        "surface": "left-panel",
        "component": "global-nav-row",
        "matrix": "NV.2",
        "title": "Global nav row",
        "composes": [
          "ui/button",
          "left-panel/b3-quick-link-row",
          "left-panel/sidebar-shortcut"
        ],
        "states": [
          "rest",
          "selected",
          "hover",
          "selected-hover",
          "focus-visible",
          "with-shortcut",
          "after-label-overlay",
          "truncated-label",
          "dragging",
          "coarse-pointer"
        ],
        "category": "Navigation",
        "folder": "Tree & rows",
        "usedBy": [
          "left-panel/global-nav"
        ]
      },
      {
        "surface": "left-panel",
        "component": "global-nav-icons",
        "matrix": "NV.3",
        "title": "Global nav glyphs",
        "composes": [],
        "states": [
          "rest",
          "on-selected-row"
        ],
        "category": "Navigation",
        "folder": "Tree & rows",
        "usedBy": [
          "left-panel/global-nav"
        ]
      },
      {
        "surface": "left-panel",
        "component": "project-folder-menu",
        "matrix": "NV.6",
        "title": "Project folder menu",
        "composes": [
          "ui/dropdown-menu",
          "ui/tooltip"
        ],
        "states": [
          "trigger-rest",
          "trigger-hover",
          "trigger-focus-visible",
          "open-admin",
          "open-unwired",
          "gate-closed"
        ],
        "category": "Navigation",
        "folder": "Tree & rows",
        "usedBy": [
          "left-panel/a5-overlay-states"
        ]
      },
      {
        "surface": "left-panel",
        "component": "b2-sidebar-menu-button",
        "matrix": "B2",
        "title": "Sidebar menu row",
        "composes": [
          "ui/tooltip"
        ],
        "states": [
          "rest",
          "hover",
          "focus-visible",
          "active-pressed",
          "selected",
          "selected-hover",
          "disabled",
          "size-sm",
          "size-lg",
          "variant-outline"
        ],
        "category": "Navigation",
        "folder": "Tree & rows",
        "usedBy": []
      },
      {
        "surface": "left-panel",
        "component": "b3-quick-link-row",
        "matrix": "B3",
        "title": "Quick-link row",
        "composes": [
          "left-panel/sidebar-search",
          "left-panel/sidebar-shortcut"
        ],
        "states": [
          "labels-cluster-rest",
          "row-hover",
          "row-focus-visible"
        ],
        "category": "Navigation",
        "folder": "Tree & rows",
        "usedBy": [
          "left-panel/a1-collapse-state",
          "left-panel/sidebar-search",
          "left-panel/global-nav",
          "left-panel/global-nav-row"
        ]
      },
      {
        "surface": "left-panel",
        "component": "b12-trailing-cluster",
        "matrix": "B12",
        "title": "Trailing cluster (drag handle + overflow menu)",
        "composes": [
          "project-details/b15-trailing-action-overlay",
          "ui/tooltip"
        ],
        "states": [
          "handle-rest",
          "revealed-dragging",
          "foreground-selected",
          "mask-layout-two",
          "mask-layout-one",
          "revealed-coarse-pointer"
        ],
        "category": "Action",
        "folder": "Tree & rows",
        "usedBy": []
      },
      {
        "surface": "left-panel",
        "component": "sidebar-session-meta",
        "matrix": "G.12",
        "title": "SessionTitle / SessionMeta",
        "composes": [
          "ui/truncated-title"
        ],
        "states": [
          "title-inert",
          "title-clipped",
          "meta-running",
          "meta-unread",
          "meta-error",
          "meta-running-read",
          "meta-unread-read"
        ],
        "category": "Content",
        "folder": "Tree & rows",
        "usedBy": []
      },
      {
        "surface": "left-panel",
        "component": "rail-peek-card",
        "matrix": "NV.9",
        "title": "Rail peek card",
        "composes": [],
        "states": [
          "folder-peek",
          "chats-peek",
          "empty",
          "reduced-motion"
        ],
        "category": "Navigation",
        "folder": "Collapsed rail",
        "usedBy": [
          "left-panel/a5-overlay-states"
        ]
      },
      {
        "surface": "left-panel",
        "component": "b14-project-peek-card",
        "matrix": "B14",
        "title": "Pin glyph (the collapsed-rail card's pin indicator)",
        "composes": [],
        "states": [
          "pin-glyph-unpinned",
          "pin-glyph-pinned"
        ],
        "category": "Overlay",
        "folder": "Collapsed rail",
        "usedBy": []
      },
      {
        "surface": "left-panel",
        "component": "a5-overlay-states",
        "matrix": "A5",
        "title": "Overlay states",
        "composes": [
          "left-panel/sidebar-search",
          "ui/dropdown-menu",
          "left-panel/rail-peek-card",
          "left-panel/project-folder-menu",
          "modals/workspace-search-modal"
        ],
        "states": [],
        "category": "Navigation",
        "folder": "Overlays & transitions",
        "usedBy": []
      },
      {
        "surface": "left-panel",
        "component": "nav-swap-static",
        "matrix": "NV.14",
        "title": "Nav swap static",
        "composes": [],
        "states": [
          "settled"
        ],
        "category": "Navigation",
        "folder": "Overlays & transitions",
        "usedBy": []
      }
    ],
    "folders": [
      {
        "title": "Panel shell",
        "components": [
          "b1-panel-shell",
          "a1-collapse-state",
          "a6-background",
          "a7-scrollbar",
          "a8-persistence",
          "b15-resize-handle",
          "b16-sidebar-trigger",
          "left-panel-toggle",
          "right-panel-toggle"
        ]
      },
      {
        "title": "Header & search",
        "components": [
          "sidebar-search",
          "sidebar-shortcut"
        ]
      },
      {
        "title": "Tree & rows",
        "components": [
          "global-nav",
          "global-nav-row",
          "global-nav-icons",
          "project-folder-menu",
          "b2-sidebar-menu-button",
          "b3-quick-link-row",
          "b12-trailing-cluster",
          "sidebar-session-meta"
        ]
      },
      {
        "title": "Collapsed rail",
        "components": [
          "rail-peek-card",
          "b14-project-peek-card"
        ]
      },
      {
        "title": "Overlays & transitions",
        "components": [
          "a5-overlay-states",
          "nav-swap-static"
        ]
      }
    ]
  },
  {
    "surface": "project-details",
    "title": "Project details",
    "sections": [
      {
        "surface": "project-details",
        "component": "project-sections",
        "matrix": "PC.1",
        "title": "Project sections",
        "composes": [
          "project-details/section-content",
          "project-details/canvas-presets"
        ],
        "states": [
          "wide",
          "narrow",
          "pending"
        ],
        "category": "Container",
        "folder": "Header & canvas",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "section-content",
        "matrix": "PC.2",
        "title": "Section content",
        "composes": [],
        "states": [
          "text",
          "todo",
          "board",
          "notes",
          "notes-empty"
        ],
        "category": "Container",
        "folder": "Header & canvas",
        "usedBy": [
          "project-details/project-sections"
        ]
      },
      {
        "surface": "project-details",
        "component": "canvas-presets",
        "matrix": "PC.3",
        "title": "Tables and charts",
        "composes": [],
        "states": [
          "table-records",
          "table-people",
          "table-projects",
          "table-resources",
          "table-checklist",
          "chart-area",
          "chart-stacked-area",
          "chart-bar",
          "chart-stacked-bar",
          "chart-line",
          "chart-multi-line",
          "chart-composed",
          "chart-pie",
          "chart-radar",
          "chart-radial",
          "chart-histogram",
          "chart-stats",
          "chart-calendar"
        ],
        "category": "Container",
        "folder": "Header & canvas",
        "usedBy": [
          "project-details/project-sections"
        ]
      },
      {
        "surface": "project-details",
        "component": "c6-overview-title",
        "matrix": "C.6",
        "title": "OverviewTitleHeading",
        "composes": [],
        "states": [
          "shipped-54-600",
          "two-line"
        ],
        "category": "Content",
        "folder": "Header & canvas",
        "usedBy": [
          "project-details/sandbox-view",
          "project-details/automations-overview"
        ]
      },
      {
        "surface": "project-details",
        "component": "c4-status-pill",
        "matrix": "C.4",
        "title": "StatusPill (project health)",
        "composes": [
          "ui/dropdown-menu",
          "ui/animated-chevron"
        ],
        "states": [
          "on-track",
          "at-risk",
          "off-track",
          "paused",
          "hover",
          "focus-visible"
        ],
        "category": "Feedback & Status",
        "folder": "Header & canvas",
        "usedBy": [
          "project-details/project-summary-section"
        ]
      },
      {
        "surface": "project-details",
        "component": "details-header",
        "matrix": "H.26",
        "title": "DetailsHeader",
        "composes": [
          "ui/button",
          "ui/tooltip"
        ],
        "states": [
          "rest",
          "scrolled-under",
          "no-project",
          "right-panel-unavailable",
          "context-card-toggle-off",
          "context-card-toggle-on",
          "long-title",
          "back-hover",
          "back-focus-visible"
        ],
        "category": "Layout",
        "folder": "Header & canvas",
        "usedBy": [
          "right-panel/card-reader",
          "chat/conversation-details",
          "chat/chats-view",
          "chat/feedback-conversation"
        ]
      },
      {
        "surface": "project-details",
        "component": "action-bar",
        "matrix": "G.1",
        "title": "ActionBar",
        "composes": [
          "ui/button",
          "ui/tooltip"
        ],
        "states": [
          "rest",
          "help-hover",
          "help-focus-visible"
        ],
        "category": "Action",
        "folder": "Header & canvas",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "workspace-nav",
        "matrix": "G.14",
        "title": "DisclosureTriangle",
        "composes": [],
        "states": [
          "disclosure-triangle-closed",
          "disclosure-triangle-open"
        ],
        "category": "Navigation",
        "folder": "Header & canvas",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "content-container",
        "matrix": "H.27",
        "title": "ContentContainer",
        "composes": [],
        "states": [],
        "category": "Layout",
        "folder": "Header & canvas",
        "usedBy": [
          "project-details/space-view",
          "project-details/sandbox-view",
          "project-details/automations-overview",
          "right-panel/card-reader",
          "chat/conversation-details",
          "chat/chats-view",
          "chat/feedback-conversation"
        ]
      },
      {
        "surface": "project-details",
        "component": "canvas-view-fade",
        "matrix": "H.29",
        "title": "CanvasViewFade",
        "composes": [],
        "states": [],
        "category": "Layout",
        "folder": "Header & canvas",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "space-view",
        "matrix": "SP.1",
        "title": "Space view",
        "composes": [
          "project-details/space-header",
          "project-details/space-folder-chips",
          "project-details/space-empty-states",
          "project-details/content-container",
          "ui/section-heading"
        ],
        "states": [
          "workspace-root",
          "product-group",
          "area-pods",
          "pod-projects",
          "home-root",
          "level-empty",
          "right-panel-open"
        ],
        "category": "Container",
        "folder": "Folders",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "space-header",
        "matrix": "SP.2",
        "title": "Space header",
        "composes": [
          "ui/team-facepile",
          "ui/button",
          "ui/dropdown-menu",
          "ui/tooltip"
        ],
        "states": [
          "root",
          "area-member",
          "area-non-member",
          "pod-admin",
          "home-root",
          "right-panel-open",
          "crumb-hover"
        ],
        "category": "Container",
        "folder": "Folders",
        "usedBy": [
          "project-details/space-view"
        ]
      },
      {
        "surface": "project-details",
        "component": "space-folder-chips",
        "matrix": "SP.3",
        "title": "Space folder chips",
        "composes": [
          "ui/folder-icon",
          "project-details/b15-trailing-action-overlay",
          "project-details/space-empty-states"
        ],
        "states": [
          "folders",
          "leaf-projects",
          "hover",
          "focus-within",
          "coarse-pointer",
          "empty-actionable",
          "empty-read-only"
        ],
        "category": "Container",
        "folder": "Folders",
        "usedBy": [
          "project-details/space-view"
        ]
      },
      {
        "surface": "project-details",
        "component": "space-empty-states",
        "matrix": "SP.6",
        "title": "Space empty states",
        "composes": [
          "project-details/b7-dashed-frame",
          "ui/button"
        ],
        "states": [
          "first-run",
          "folders-empty-actionable",
          "folders-empty-read-only",
          "first-run-no-handler"
        ],
        "category": "Feedback & Status",
        "folder": "Folders",
        "usedBy": [
          "project-details/space-view",
          "project-details/space-folder-chips"
        ]
      },
      {
        "surface": "project-details",
        "component": "sandbox-view",
        "matrix": "VW.6",
        "title": "SandboxView",
        "composes": [
          "project-details/portfolio-row",
          "project-details/portfolio-column-header",
          "project-details/d7-resizable-table",
          "project-details/content-container",
          "project-details/c6-overview-title",
          "ui/section-heading"
        ],
        "states": [
          "default"
        ],
        "category": "Layout",
        "folder": "Folders",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "access-controls",
        "matrix": "G.2",
        "title": "Access controls (invite, roster, link, copy)",
        "composes": [
          "ui/button",
          "ui/cell",
          "ui/dropdown-menu",
          "ui/person-avatar",
          "ui/member-profile-card"
        ],
        "states": [
          "invite-composer-rest",
          "invite-composer-focus-within",
          "people-list",
          "people-row-hover",
          "link-restricted",
          "link-anyone",
          "copy-link-enable",
          "copy-link-copy",
          "role-menu-edit",
          "role-menu-view",
          "role-menu-removable",
          "copy-link-copied"
        ],
        "category": "Action",
        "folder": "Folders",
        "usedBy": [
          "modals/share-modal"
        ]
      },
      {
        "surface": "project-details",
        "component": "portfolio-column-header",
        "matrix": "H.11",
        "title": "PortfolioColumnHeader",
        "composes": [
          "project-details/d7-resizable-table"
        ],
        "states": [
          "rest"
        ],
        "category": "Table & List",
        "folder": "Tables",
        "usedBy": [
          "project-details/sandbox-view",
          "project-details/d7-resizable-table"
        ]
      },
      {
        "surface": "project-details",
        "component": "portfolio-row",
        "matrix": "H.13",
        "title": "PortfolioRow",
        "composes": [
          "project-details/portfolio-row-editor",
          "ui/member-profile-card",
          "ui/person-avatar",
          "ui/tooltip",
          "ui/action-modal",
          "ui/drivers-cell",
          "ui/dropdown-menu",
          "ui/animated-chevron"
        ],
        "states": [
          "on-track",
          "at-risk",
          "off-track",
          "editable-rest",
          "hover",
          "focus-visible",
          "focus-within-edit",
          "coarse-pointer",
          "drivers-overflow",
          "drivers-unresolved",
          "not-openable",
          "reduced-motion",
          "stacked-pair"
        ],
        "category": "Table & List",
        "folder": "Tables",
        "usedBy": [
          "project-details/sandbox-view",
          "project-details/d7-resizable-table"
        ]
      },
      {
        "surface": "project-details",
        "component": "portfolio-row-editor",
        "matrix": "H.14",
        "title": "PortfolioRowEditor",
        "composes": [
          "ui/button",
          "ui/textarea"
        ],
        "states": [
          "rest",
          "animated-entrance",
          "invalid-success-statement",
          "invalid-no-drivers",
          "focus-visible-success"
        ],
        "category": "Data Input",
        "folder": "Tables",
        "usedBy": [
          "project-details/portfolio-row"
        ]
      },
      {
        "surface": "project-details",
        "component": "portfolio-status-mark",
        "matrix": "H.12",
        "title": "PortfolioStatusMark",
        "composes": [],
        "states": [
          "on-track",
          "at-risk",
          "off-track",
          "paused"
        ],
        "category": "Feedback & Status",
        "folder": "Tables",
        "usedBy": [
          "project-details/project-priorities-table"
        ]
      },
      {
        "surface": "project-details",
        "component": "project-priorities-table",
        "matrix": "H.16",
        "title": "ProjectPrioritiesTable",
        "composes": [
          "project-details/project-priorities-filter-rail",
          "project-details/portfolio-status-mark",
          "ui/member-profile-card",
          "ui/person-avatar",
          "ui/tooltip",
          "project-details/d7-resizable-table",
          "ui/section-heading"
        ],
        "states": [
          "default-all",
          "hover-row"
        ],
        "category": "Table & List",
        "folder": "Tables",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "project-priorities-filter-rail",
        "matrix": "H.15",
        "title": "ProjectPrioritiesFilterRail",
        "composes": [],
        "states": [
          "active-all",
          "active-on-track",
          "active-at-risk",
          "active-off-track",
          "hover-inactive",
          "focus-visible"
        ],
        "category": "Data Input",
        "folder": "Tables",
        "usedBy": [
          "project-details/project-priorities-table"
        ]
      },
      {
        "surface": "project-details",
        "component": "d7-resizable-table",
        "matrix": "D.7",
        "title": "ResizableTableShell",
        "composes": [
          "project-details/portfolio-column-header",
          "project-details/portfolio-row"
        ],
        "states": [
          "rest",
          "guide-focus-visible",
          "coarse-pointer",
          "resizing-disabled"
        ],
        "category": "Table & List",
        "folder": "Tables",
        "usedBy": [
          "project-details/sandbox-view",
          "project-details/portfolio-column-header",
          "project-details/project-priorities-table"
        ]
      },
      {
        "surface": "project-details",
        "component": "chart-playground",
        "matrix": "VIZ.1",
        "title": "Chart playground",
        "composes": [
          "project-details/chart-card",
          "ui/button",
          "ui/dropdown-menu",
          "ui/tab-strip"
        ],
        "states": [
          "interactive"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "chart-kinds",
        "matrix": "VIZ.2",
        "title": "Chart kinds and styles",
        "composes": [],
        "states": [
          "area-default",
          "area-hatched",
          "area-dotted",
          "area-solid",
          "area-stacked",
          "area-bump",
          "area-dashed",
          "area-linear",
          "area-step",
          "area-percent",
          "bar-default",
          "bar-hatched",
          "bar-duotone",
          "bar-duotone-reverse",
          "bar-gradient",
          "bar-striped",
          "bar-stacked",
          "bar-percent",
          "bar-horizontal",
          "bar-glowing",
          "line-default",
          "line-dashed",
          "line-bump",
          "line-step",
          "line-linear",
          "line-gradient",
          "line-glowing",
          "composed-default",
          "composed-hatched",
          "composed-duotone",
          "composed-dashed",
          "composed-glowing",
          "pie-default",
          "pie-donut",
          "pie-padded",
          "pie-labels",
          "pie-glowing",
          "radar-default",
          "radar-lines",
          "radar-circle",
          "radar-glowing",
          "radial-default",
          "radial-semi",
          "radial-stacked",
          "radial-glowing",
          "histogram-default",
          "histogram-fold-tail",
          "stats",
          "calendar-heatmap",
          "indicator",
          "market"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "chart-options",
        "matrix": "VIZ.3",
        "title": "Chart options",
        "composes": [
          "project-details/chart-card"
        ],
        "states": [
          "labels-value",
          "labels-inside",
          "labels-name",
          "labels-line",
          "labels-pie",
          "labels-radial",
          "labels-radar",
          "tooltip-dot",
          "tooltip-line",
          "tooltip-dashed",
          "tooltip-none",
          "tooltip-heading",
          "tooltip-no-heading",
          "tooltip-total",
          "axes-default",
          "axes-no-category",
          "axes-no-value",
          "axes-no-grid",
          "axes-three-ticks",
          "axes-eight-ticks",
          "axes-short-plot",
          "axes-full-names",
          "format-currency",
          "format-percent",
          "format-compact",
          "format-unit",
          "format-dates",
          "color-by-measure",
          "color-by-category",
          "color-line-dots",
          "color-negative",
          "color-twelve",
          "points-auto",
          "points-hidden",
          "points-icon",
          "points-radar-icon",
          "grid-polygon",
          "grid-circle",
          "grid-filled",
          "grid-no-spokes",
          "grid-hidden",
          "grid-two-rings",
          "radius-axis",
          "radial-largest",
          "radial-rings",
          "radial-goal",
          "pie-rings",
          "highlight-bar",
          "highlight-donut",
          "range-picker",
          "measure-picker",
          "row-picker"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "chart-bar-corners",
        "matrix": "VIZ.4",
        "title": "Bar corners",
        "composes": [],
        "states": [
          "thin-bars",
          "six-bars",
          "two-wide-bars",
          "compact-card",
          "grouped",
          "stacked",
          "horizontal",
          "negative",
          "horizontal-negative",
          "histogram",
          "calendar-cells"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "chart-long-series",
        "matrix": "VIZ.5",
        "title": "Long series and edge states",
        "composes": [
          "project-details/chart-card"
        ],
        "states": [
          "long-line",
          "long-area",
          "long-bars",
          "long-range",
          "many-categories",
          "missing-values",
          "single-point",
          "no-rows",
          "filtered-out",
          "no-number-column",
          "negative-pie",
          "negative-percent"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "chart-card",
        "matrix": "VIZ.6",
        "title": "Chart card",
        "composes": [
          "ui/button",
          "ui/dropdown-menu",
          "project-details/chart-delta-chip"
        ],
        "states": [
          "plain",
          "range-picker",
          "measure-switcher",
          "row-picker",
          "range-and-measure",
          "no-title",
          "editable",
          "narrow",
          "summary-tiles"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": [
          "project-details/chart-playground",
          "project-details/chart-options",
          "project-details/chart-long-series",
          "chat/answer-chart"
        ]
      },
      {
        "surface": "project-details",
        "component": "analytics-hero",
        "matrix": "H.1",
        "title": "AnalyticsHero",
        "composes": [
          "project-details/chart-line-area",
          "project-details/chart-bars",
          "project-details/activity-rings",
          "project-details/chart-delta-chip"
        ],
        "states": [
          "compact",
          "reader",
          "composition-card",
          "composition-reader",
          "no-metrics"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": [
          "right-panel/artifact-view",
          "chat/artifact-object-card"
        ]
      },
      {
        "surface": "project-details",
        "component": "activity-rings",
        "matrix": "H.2",
        "title": "ActivityRings",
        "composes": [],
        "states": [
          "default",
          "compact",
          "goal-boundaries"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": [
          "project-details/analytics-hero"
        ]
      },
      {
        "surface": "project-details",
        "component": "chart-line-area",
        "matrix": "H.3",
        "title": "LineArea",
        "composes": [],
        "states": [
          "reader",
          "card",
          "line",
          "single-point",
          "empty"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": [
          "project-details/analytics-hero"
        ]
      },
      {
        "surface": "project-details",
        "component": "chart-sparkline",
        "matrix": "H.4",
        "title": "Sparkline",
        "composes": [],
        "states": [
          "positive",
          "negative",
          "empty"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": [
          "project-details/chart-metric-tile",
          "project-details/trend-panel",
          "project-details/metric-card"
        ]
      },
      {
        "surface": "project-details",
        "component": "chart-donut",
        "matrix": "H.5",
        "title": "Donut",
        "composes": [],
        "states": [
          "default",
          "center-label",
          "single-category"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "chart-stacked-bar",
        "matrix": "H.6",
        "title": "StackedBar",
        "composes": [],
        "states": [
          "default",
          "compact"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "chart-bars",
        "matrix": "H.7",
        "title": "Bars",
        "composes": [],
        "states": [
          "horizontal",
          "columns",
          "negative",
          "empty"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": [
          "project-details/analytics-hero"
        ]
      },
      {
        "surface": "project-details",
        "component": "chart-metric-tile",
        "matrix": "H.9",
        "title": "MetricTile",
        "composes": [
          "project-details/chart-delta-chip",
          "project-details/chart-sparkline",
          "project-details/chart-metric-number"
        ],
        "states": [
          "default",
          "compact",
          "no-delta",
          "lower-is-better",
          "metric-under",
          "focused",
          "long-label",
          "with-spark",
          "with-caption"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "chart-metric-value",
        "matrix": "H.7a",
        "title": "MetricValue",
        "composes": [],
        "states": [
          "higher",
          "lower",
          "flat",
          "label",
          "legend"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": [
          "project-details/chart-metric-number",
          "project-details/chart-delta-chip"
        ]
      },
      {
        "surface": "project-details",
        "component": "chart-metric-number",
        "matrix": "H.7b",
        "title": "MetricNumber",
        "composes": [
          "project-details/chart-metric-value",
          "project-details/chart-delta-chip"
        ],
        "states": [
          "default-inline",
          "large-inline",
          "default-under",
          "large-under",
          "no-value"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": [
          "project-details/chart-metric-tile"
        ]
      },
      {
        "surface": "project-details",
        "component": "chart-delta-chip",
        "matrix": "H.8",
        "title": "DeltaChip",
        "composes": [
          "project-details/chart-metric-value"
        ],
        "states": [
          "positive",
          "negative",
          "neutral",
          "zero",
          "lower-is-better-down",
          "lower-is-better-up"
        ],
        "category": "Feedback & Status",
        "folder": "Charts & metrics",
        "usedBy": [
          "project-details/chart-card",
          "project-details/analytics-hero",
          "project-details/chart-metric-tile",
          "project-details/chart-metric-number"
        ]
      },
      {
        "surface": "project-details",
        "component": "ranked-bars",
        "matrix": "VIZ.7",
        "title": "Ranked bars",
        "composes": [],
        "states": [
          "default",
          "linked",
          "one-row",
          "empty"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "ladder-columns",
        "matrix": "VIZ.8",
        "title": "Ladder columns",
        "composes": [],
        "states": [
          "default",
          "over-budget",
          "short"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "trend-panel",
        "matrix": "VIZ.9",
        "title": "Trend panel",
        "composes": [
          "project-details/chart-sparkline"
        ],
        "states": [
          "catalog"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "metric-card",
        "matrix": "VIZ.10",
        "title": "Metric card",
        "composes": [
          "project-details/chart-sparkline"
        ],
        "states": [
          "budget",
          "over-budget",
          "activity-trend",
          "no-reading"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "threshold-plot",
        "matrix": "VIZ.11",
        "title": "Threshold plot",
        "composes": [],
        "states": [
          "under-budget",
          "over-budget",
          "target-and-baseline",
          "higher-is-better"
        ],
        "category": "Data Visualization",
        "folder": "Charts & metrics",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "d4-detail-row",
        "matrix": "D.4",
        "title": "DetailRow",
        "composes": [
          "ui/source-glyph-brand-tile",
          "ui/cell",
          "ui/list-row"
        ],
        "states": [
          "source-mark-row",
          "type-glyph-row",
          "linked-row"
        ],
        "category": "Table & List",
        "folder": "Lifecycle sections",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "stage-detail",
        "matrix": "G.17",
        "title": "StageDetail",
        "composes": [
          "right-panel/reader-reveal",
          "ui/artifact-category-badge",
          "project-details/b6-empty-action-cell",
          "project-details/b14-stage-row-actions",
          "project-details/project-summary-section"
        ],
        "states": [
          "define-populated",
          "design-populated",
          "list-empty",
          "memory-configured",
          "memory-empty",
          "chat-inputs",
          "experiment-populated",
          "row-hover",
          "row-coarse-pointer"
        ],
        "category": "Container",
        "folder": "Lifecycle sections",
        "usedBy": [
          "right-panel/card-reader"
        ]
      },
      {
        "surface": "project-details",
        "component": "project-stage-name-editor",
        "matrix": "G.16",
        "title": "ProjectStageNameEditor",
        "composes": [
          "ui/button",
          "ui/input"
        ],
        "states": [
          "collapsed-defaults",
          "collapsed-customized",
          "collapsed-custom-stages",
          "expanded-defaults",
          "expanded-with-reset",
          "expanded-custom-stages",
          "expanded-empty-error",
          "expanded-duplicate-error",
          "expanded-input-focus-visible"
        ],
        "category": "Data Input",
        "folder": "Lifecycle sections",
        "usedBy": [
          "modals/edit-project-modal"
        ]
      },
      {
        "surface": "project-details",
        "component": "project-summary-section",
        "matrix": "H.20",
        "title": "ProjectSummarySection",
        "composes": [
          "project-details/c4-status-pill",
          "ui/tooltip",
          "right-panel/document-renderer"
        ],
        "states": [
          "compact",
          "compact-hover",
          "expanded",
          "expanded-with-edit",
          "null-render"
        ],
        "category": "Content",
        "folder": "Lifecycle sections",
        "usedBy": [
          "project-details/stage-detail"
        ]
      },
      {
        "surface": "project-details",
        "component": "b16-stage-definitions",
        "matrix": "B.16",
        "title": "Stage definitions (data axis)",
        "composes": [],
        "states": [],
        "category": "Utility",
        "folder": "Lifecycle sections",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "b6-empty-action-cell",
        "matrix": "B.6",
        "title": "EmptyActionCell",
        "composes": [
          "project-details/b7-dashed-frame"
        ],
        "states": [
          "cell-rest",
          "cell-hover",
          "cell-focus-visible"
        ],
        "category": "Feedback & Status",
        "folder": "Stage cards",
        "usedBy": [
          "project-details/stage-detail"
        ]
      },
      {
        "surface": "project-details",
        "component": "b7-dashed-frame",
        "matrix": "B.7",
        "title": "DashedFrame",
        "composes": [],
        "states": [
          "radius-md",
          "radius-6xl-stage-card",
          "hover-dash-color"
        ],
        "category": "Layout",
        "folder": "Stage cards",
        "usedBy": [
          "project-details/space-empty-states",
          "project-details/b6-empty-action-cell",
          "right-panel/invite-empty-state"
        ]
      },
      {
        "surface": "project-details",
        "component": "b14-stage-row-actions",
        "matrix": "B.14",
        "title": "StageRowActions",
        "composes": [
          "ui/dropdown-menu",
          "ui/tooltip"
        ],
        "states": [
          "sm-solo",
          "sm-with-drag-and-details",
          "md-reader-size",
          "with-move-submenu",
          "pinned",
          "unpinned",
          "button-hover",
          "button-focus-visible",
          "coarse-pointer"
        ],
        "category": "Action",
        "folder": "Stage cards",
        "usedBy": [
          "project-details/stage-detail"
        ]
      },
      {
        "surface": "project-details",
        "component": "b15-trailing-action-overlay",
        "matrix": "B.15",
        "title": "TrailingActionOverlay",
        "composes": [],
        "states": [
          "rest-opacity-0",
          "with-mask-span",
          "revealed-by-drag-attr"
        ],
        "category": "Action",
        "folder": "Stage cards",
        "usedBy": [
          "left-panel/b12-trailing-cluster",
          "project-details/space-folder-chips"
        ]
      },
      {
        "surface": "project-details",
        "component": "artifact-meta",
        "matrix": "AR.6",
        "title": "ArtifactMeta — the reader's provenance band",
        "composes": [
          "ui/artifact-lifecycle-badge",
          "ui/member-profile-card",
          "ui/person-avatar",
          "ui/source-glyph-brand-tile",
          "ui/source-glyph-logo-mark"
        ],
        "states": [
          "authored-two-stamps",
          "untouched-one-stamp",
          "source-link",
          "imported-attribution",
          "contract-handoff",
          "contract-review-packet",
          "contract-learning-edge",
          "contract-lineage-fork",
          "session-visibility"
        ],
        "category": "Content",
        "folder": "Artifacts on the canvas",
        "usedBy": [
          "right-panel/card-reader",
          "right-panel/artifact-view"
        ]
      },
      {
        "surface": "project-details",
        "component": "artifact-overflow-menu",
        "matrix": "AR.8",
        "title": "ArtifactOverflowMenu — the card's More-actions trigger",
        "composes": [
          "ui/button",
          "ui/dropdown-menu",
          "ui/tooltip"
        ],
        "states": [
          "rest",
          "hover",
          "focus-visible"
        ],
        "category": "Action",
        "folder": "Artifacts on the canvas",
        "usedBy": [
          "right-panel/card-reader"
        ]
      },
      {
        "surface": "project-details",
        "component": "artifact-placement-flight",
        "matrix": "AR.10",
        "title": "ArtifactPlacementFlight",
        "composes": [],
        "states": [],
        "category": "Utility",
        "folder": "Artifacts on the canvas",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "automation-card-preview",
        "matrix": "AR.11",
        "title": "AutomationCardPreview — the monitor body",
        "composes": [],
        "states": [
          "card-variant",
          "reader-variant",
          "with-cadence",
          "no-watches"
        ],
        "category": "Container",
        "folder": "Artifacts on the canvas",
        "usedBy": [
          "right-panel/card-reader"
        ]
      },
      {
        "surface": "project-details",
        "component": "automations-overview",
        "matrix": "AR.12",
        "title": "AutomationsOverview — the top-level destination",
        "composes": [
          "ui/button",
          "ui/input",
          "ui/tab-strip",
          "project-details/content-container",
          "project-details/c6-overview-title",
          "ui/animated-chevron",
          "ui/folder-icon",
          "ui/section-heading"
        ],
        "states": [
          "rest"
        ],
        "category": "Layout",
        "folder": "Artifacts on the canvas",
        "usedBy": []
      },
      {
        "surface": "project-details",
        "component": "task-hero",
        "matrix": "AR.15",
        "title": "TaskHero — the reader's checklist hero",
        "composes": [
          "right-panel/document-renderer"
        ],
        "states": [
          "rest",
          "empty"
        ],
        "category": "Content",
        "folder": "Artifacts on the canvas",
        "usedBy": [
          "right-panel/card-reader"
        ]
      },
      {
        "surface": "project-details",
        "component": "task-checklist",
        "matrix": "AR.14",
        "title": "TaskCheckMark and TaskFaces",
        "composes": [
          "ui/facepile"
        ],
        "states": [
          "checkmark-open",
          "checkmark-done",
          "checkmark-reader-size",
          "faces-one",
          "faces-three",
          "faces-overflow",
          "faces-interactive",
          "faces-none"
        ],
        "category": "Content",
        "folder": "Artifacts on the canvas",
        "usedBy": [
          "right-panel/document-renderer"
        ]
      },
      {
        "surface": "project-details",
        "component": "google-doc-object-card",
        "matrix": "AR.16",
        "title": "GoogleDocObjectCard — the imported source object",
        "composes": [
          "ui/button",
          "ui/dropdown-menu",
          "ui/tooltip",
          "ui/separator"
        ],
        "states": [
          "reader-variant",
          "reader-no-open-action",
          "panel-variant",
          "stale-source",
          "revoked-source",
          "compact-params",
          "no-source"
        ],
        "category": "Container",
        "folder": "Artifacts on the canvas",
        "usedBy": [
          "right-panel/artifact-view"
        ]
      },
      {
        "surface": "project-details",
        "component": "content-priority",
        "matrix": "G.19",
        "title": "Content priority",
        "composes": [],
        "states": [],
        "category": "Navigation",
        "folder": "Memory & context",
        "usedBy": []
      }
    ],
    "folders": [
      {
        "title": "Header & canvas",
        "components": [
          "project-sections",
          "section-content",
          "canvas-presets",
          "c6-overview-title",
          "c4-status-pill",
          "details-header",
          "action-bar",
          "workspace-nav",
          "content-container",
          "canvas-view-fade"
        ]
      },
      {
        "title": "Folders",
        "components": [
          "space-view",
          "space-header",
          "space-folder-chips",
          "space-empty-states",
          "sandbox-view",
          "access-controls"
        ]
      },
      {
        "title": "Tables",
        "components": [
          "portfolio-column-header",
          "portfolio-row",
          "portfolio-row-editor",
          "portfolio-status-mark",
          "project-priorities-table",
          "project-priorities-filter-rail",
          "d7-resizable-table"
        ]
      },
      {
        "title": "Charts & metrics",
        "components": [
          "chart-playground",
          "chart-kinds",
          "chart-options",
          "chart-bar-corners",
          "chart-long-series",
          "chart-card",
          "analytics-hero",
          "activity-rings",
          "chart-line-area",
          "chart-sparkline",
          "chart-donut",
          "chart-stacked-bar",
          "chart-bars",
          "chart-metric-tile",
          "chart-metric-value",
          "chart-metric-number",
          "chart-delta-chip",
          "ranked-bars",
          "ladder-columns",
          "trend-panel",
          "metric-card",
          "threshold-plot"
        ]
      },
      {
        "title": "Lifecycle sections",
        "components": [
          "d4-detail-row",
          "stage-detail",
          "project-stage-name-editor",
          "project-summary-section",
          "b16-stage-definitions"
        ]
      },
      {
        "title": "Stage cards",
        "components": [
          "b6-empty-action-cell",
          "b7-dashed-frame",
          "b14-stage-row-actions",
          "b15-trailing-action-overlay"
        ]
      },
      {
        "title": "Artifacts on the canvas",
        "components": [
          "artifact-meta",
          "artifact-overflow-menu",
          "artifact-placement-flight",
          "automation-card-preview",
          "automations-overview",
          "task-hero",
          "task-checklist",
          "google-doc-object-card"
        ]
      },
      {
        "title": "Memory & context",
        "components": [
          "content-priority"
        ]
      }
    ]
  },
  {
    "surface": "right-panel",
    "title": "Right panel",
    "sections": [
      {
        "surface": "right-panel",
        "component": "right-panel",
        "matrix": "RP.1",
        "title": "RightPanel — container",
        "composes": [
          "ui/tab-strip",
          "right-panel/panel-header",
          "right-panel/panel-reveal",
          "right-panel/panel-empty-state",
          "right-panel/version-history",
          "right-panel/artifact-view",
          "right-panel/reader-reveal",
          "right-panel/team-tab",
          "right-panel/key-context-tab",
          "right-panel/personal-memory-tab"
        ],
        "states": [
          "open-detail",
          "collapsed",
          "no-artifact",
          "resize-handle-hover",
          "resize-handle-focus-visible"
        ],
        "category": "Container",
        "folder": "Panel shell",
        "usedBy": [
          "right-panel/card-reader",
          "chat/conversation-details"
        ]
      },
      {
        "surface": "right-panel",
        "component": "panel-header",
        "matrix": "RP.2",
        "title": "Panel header — tab set + actions",
        "composes": [
          "ui/tab-strip",
          "ui/button",
          "ui/tooltip"
        ],
        "states": [
          "tabs-plain-document",
          "tabs-design-document",
          "tabs-document",
          "tabs-presentation",
          "tabs-spreadsheet",
          "tabs-history-active",
          "tabs-prototype-history"
        ],
        "category": "Navigation",
        "folder": "Panel shell",
        "usedBy": [
          "right-panel/right-panel"
        ]
      },
      {
        "surface": "right-panel",
        "component": "panel-empty-state",
        "matrix": "RP.3",
        "title": "RightPanelEmptyState — teaching state",
        "composes": [],
        "states": [
          "narrow",
          "wide"
        ],
        "category": "Feedback & Status",
        "folder": "Panel shell",
        "usedBy": [
          "right-panel/right-panel"
        ]
      },
      {
        "surface": "right-panel",
        "component": "artifact-empty-state",
        "matrix": "RP.4",
        "title": "RightPanelArtifactEmptyState — per-category copy",
        "composes": [],
        "states": [
          "doc",
          "design",
          "analytics",
          "task",
          "automation",
          "meeting",
          "session-visibility"
        ],
        "category": "Feedback & Status",
        "folder": "Panel shell",
        "usedBy": [
          "right-panel/artifact-view"
        ]
      },
      {
        "surface": "right-panel",
        "component": "panel-reveal",
        "matrix": "RP.16",
        "title": "PanelStage",
        "composes": [
          "right-panel/people-list"
        ],
        "states": [
          "staged-open",
          "staged-closed",
          "unstaged",
          "reduced-motion"
        ],
        "category": "Container",
        "folder": "Panel shell",
        "usedBy": [
          "right-panel/right-panel",
          "right-panel/team-tab",
          "right-panel/key-context-tab",
          "right-panel/personal-memory-tab",
          "right-panel/people-list",
          "right-panel/join-requests-section"
        ]
      },
      {
        "surface": "right-panel",
        "component": "personal-harness-menu",
        "matrix": "RP.10a",
        "title": "HarnessMenuSections: the three axes and the availability tiers",
        "composes": [
          "ui/dropdown-menu",
          "ui/button"
        ],
        "states": [
          "menu-three-axes",
          "transport-tier-unknown",
          "transport-tier-known-none",
          "transport-tier-known-local",
          "transport-no-entry",
          "transport-unavailable-entry",
          "transport-blocked-model",
          "transport-bridge",
          "transport-shell"
        ],
        "category": "Container",
        "folder": "Panel shell",
        "usedBy": [
          "right-panel/personal-memory-tab"
        ]
      },
      {
        "surface": "right-panel",
        "component": "team-tab",
        "matrix": "RP.11",
        "title": "TeamTab",
        "composes": [
          "right-panel/panel-reveal",
          "right-panel/team-roster-row",
          "right-panel/people-list",
          "right-panel/invite-empty-state",
          "right-panel/join-requests-section",
          "ui/button"
        ],
        "states": [
          "admin-populated",
          "member-populated",
          "with-join-requests",
          "requests-hidden-from-member",
          "members-empty",
          "solo-roster",
          "all-drivers",
          "drivers-empty",
          "nobody-admin",
          "nobody-read-only",
          "nobody-with-requests",
          "seeded-roster"
        ],
        "category": "Container",
        "folder": "Tabs",
        "usedBy": [
          "right-panel/right-panel"
        ]
      },
      {
        "surface": "right-panel",
        "component": "key-context-tab",
        "matrix": "RP.12",
        "title": "KeyContextTab",
        "composes": [
          "right-panel/panel-reveal",
          "right-panel/people-list",
          "ui/source-glyph-brand-tile"
        ],
        "states": [
          "admin",
          "member",
          "empty-section-admin",
          "all-sections-empty",
          "stranger-renders-nothing",
          "no-permissions-fails-closed",
          "non-member-invite-prompt"
        ],
        "category": "Container",
        "folder": "Tabs",
        "usedBy": [
          "right-panel/right-panel"
        ]
      },
      {
        "surface": "right-panel",
        "component": "personal-memory-tab",
        "matrix": "RP.13",
        "title": "PersonalMemoryTab",
        "composes": [
          "right-panel/panel-reveal",
          "right-panel/people-list",
          "right-panel/personal-harness-menu",
          "ui/textarea",
          "ui/button",
          "ui/dropdown-menu",
          "ui/tooltip",
          "modals/personal-tool-setup-modal"
        ],
        "states": [
          "default"
        ],
        "category": "Container",
        "folder": "Tabs",
        "usedBy": [
          "right-panel/right-panel"
        ]
      },
      {
        "surface": "right-panel",
        "component": "team-roster-row",
        "matrix": "RP.14",
        "title": "TeamRosterRow",
        "composes": [
          "right-panel/people-list",
          "ui/person-avatar",
          "ui/meta-badge",
          "ui/button",
          "ui/dropdown-menu",
          "ui/tooltip"
        ],
        "states": [
          "rest",
          "admin-tagged",
          "hover",
          "focus-within",
          "coarse-pointer",
          "self-member",
          "self-only-member",
          "self-owner",
          "seeded-person"
        ],
        "category": "Table & List",
        "folder": "Tabs",
        "usedBy": [
          "right-panel/team-tab"
        ]
      },
      {
        "surface": "right-panel",
        "component": "people-list",
        "matrix": "RP.15",
        "title": "Panel list primitives",
        "composes": [
          "ui/cell",
          "ui/person-avatar",
          "ui/member-profile-card",
          "ui/separator",
          "right-panel/panel-reveal"
        ],
        "states": [
          "person-row",
          "glyph-row",
          "section-with-action",
          "section-empty-actionable",
          "section-empty-read-only",
          "section-empty-hover",
          "panel-empty-state"
        ],
        "category": "Table & List",
        "folder": "Tabs",
        "usedBy": [
          "right-panel/panel-reveal",
          "right-panel/team-tab",
          "right-panel/key-context-tab",
          "right-panel/personal-memory-tab",
          "right-panel/team-roster-row",
          "right-panel/join-requests-section"
        ]
      },
      {
        "surface": "right-panel",
        "component": "invite-empty-state",
        "matrix": "RP.17",
        "title": "TeamMembersEmptyState",
        "composes": [
          "project-details/b7-dashed-frame",
          "ui/button"
        ],
        "states": [
          "can-invite",
          "read-only",
          "all-drivers",
          "cta-hover"
        ],
        "category": "Feedback & Status",
        "folder": "Tabs",
        "usedBy": [
          "right-panel/team-tab"
        ]
      },
      {
        "surface": "right-panel",
        "component": "join-requests-section",
        "matrix": "RP.18",
        "title": "JoinRequestsSection",
        "composes": [
          "right-panel/panel-reveal",
          "right-panel/people-list",
          "ui/button"
        ],
        "states": [
          "join-only",
          "mixed-access",
          "no-note",
          "no-handlers",
          "approve-hover"
        ],
        "category": "Container",
        "folder": "Tabs",
        "usedBy": [
          "right-panel/team-tab"
        ]
      },
      {
        "surface": "right-panel",
        "component": "version-history",
        "matrix": "RP.5",
        "title": "VersionHistoryView — the Version history tab",
        "composes": [
          "ui/person-avatar",
          "ui/member-profile-card"
        ],
        "states": [
          "rest",
          "historical-selected",
          "single-version",
          "record-only",
          "row-hover",
          "row-focus-visible"
        ],
        "category": "Table & List",
        "folder": "Tabs",
        "usedBy": [
          "right-panel/right-panel"
        ]
      },
      {
        "surface": "right-panel",
        "component": "card-reader",
        "matrix": "AR.2",
        "title": "CardReader — the artifact details view",
        "composes": [
          "right-panel/reader-reveal",
          "right-panel/document-renderer",
          "ui/artifact-category-badge",
          "project-details/artifact-overflow-menu",
          "project-details/artifact-meta",
          "right-panel/google-doc-source-meta",
          "project-details/task-hero",
          "project-details/automation-card-preview",
          "project-details/details-header",
          "project-details/stage-detail",
          "project-details/content-container",
          "right-panel/right-panel",
          "left-panel/right-panel-toggle",
          "chat/conversation-view",
          "ui/separator"
        ],
        "states": [
          "document",
          "task-checklist-hero",
          "automation-monitor-hero",
          "stage-detail",
          "blocked-import",
          "right-panel-open",
          "reduced-motion"
        ],
        "category": "Container",
        "folder": "Readers",
        "usedBy": []
      },
      {
        "surface": "right-panel",
        "component": "reader-reveal",
        "matrix": "AR.19",
        "title": "ReaderReveal — the fullscreen-only content gate",
        "composes": [],
        "states": [
          "ready",
          "not-ready",
          "reduced-motion"
        ],
        "category": "Utility",
        "folder": "Readers",
        "usedBy": [
          "project-details/stage-detail",
          "right-panel/right-panel",
          "right-panel/card-reader",
          "chat/artifact-object-card"
        ]
      },
      {
        "surface": "right-panel",
        "component": "artifact-view",
        "matrix": "RP.6",
        "title": "RightPanelArtifactView — the tab bodies",
        "composes": [
          "ui/button",
          "right-panel/artifact-empty-state",
          "project-details/artifact-meta",
          "right-panel/document-renderer",
          "project-details/google-doc-object-card",
          "right-panel/google-doc-source-meta",
          "project-details/analytics-hero"
        ],
        "states": [
          "details-teaching",
          "details-docking-body",
          "details-version-preview",
          "details-imported-doc",
          "details-source-blocked",
          "details-session-promote",
          "prototype-preview"
        ],
        "category": "Container",
        "folder": "Readers",
        "usedBy": [
          "right-panel/right-panel"
        ]
      },
      {
        "surface": "right-panel",
        "component": "document-preview",
        "matrix": "RP.7",
        "title": "DocumentPreview — card thumbnail of a doc body",
        "composes": [],
        "states": [
          "reference-doc",
          "short-doc"
        ],
        "category": "Container",
        "folder": "Readers",
        "usedBy": [
          "chat/artifact-object-card"
        ]
      },
      {
        "surface": "right-panel",
        "component": "document-renderer",
        "matrix": "AR.20",
        "title": "DocumentRenderer — the reading surface",
        "composes": [
          "project-details/task-checklist"
        ],
        "states": [
          "display",
          "headline",
          "subheader",
          "section-kicker",
          "lead",
          "paragraph",
          "paragraph-underline-strike",
          "paragraph-highlight-wash",
          "paragraph-align-center",
          "paragraph-align-right",
          "link-hover",
          "bullets",
          "bullets-level-cascade",
          "numbers",
          "numbers-level-cascade",
          "numbers-start",
          "tasks-static",
          "tasks-interactive",
          "tasks-interactive-row-hover",
          "tasks-unassigned",
          "quote",
          "quote-no-cite",
          "code",
          "table",
          "figure",
          "figure-no-caption",
          "image",
          "image-intrinsic",
          "image-align-center",
          "footnotes",
          "comments",
          "divider",
          "vertical-rhythm",
          "empty"
        ],
        "category": "Container",
        "folder": "Readers",
        "usedBy": [
          "project-details/project-summary-section",
          "project-details/task-hero",
          "right-panel/card-reader",
          "right-panel/artifact-view"
        ]
      },
      {
        "surface": "right-panel",
        "component": "google-doc-source-meta",
        "matrix": "AR.17",
        "title": "GoogleDocSourceMeta and GoogleDocAccessNotice",
        "composes": [
          "ui/button",
          "ui/tooltip",
          "ui/meta-badge"
        ],
        "states": [
          "ok",
          "stale",
          "error",
          "blocked",
          "revoked",
          "deleted",
          "notice-revoked",
          "notice-blocked",
          "notice-deleted",
          "notice-none"
        ],
        "category": "Content",
        "folder": "Readers",
        "usedBy": [
          "right-panel/card-reader",
          "right-panel/artifact-view"
        ]
      },
      {
        "surface": "right-panel",
        "component": "panel-doc-lifecycle",
        "matrix": "RP.20",
        "title": "Panel doc lifecycle",
        "composes": [],
        "states": [],
        "category": "Container",
        "folder": "Readers",
        "usedBy": []
      }
    ],
    "folders": [
      {
        "title": "Panel shell",
        "components": [
          "right-panel",
          "panel-header",
          "panel-empty-state",
          "artifact-empty-state",
          "panel-reveal",
          "personal-harness-menu"
        ]
      },
      {
        "title": "Tabs",
        "components": [
          "team-tab",
          "key-context-tab",
          "personal-memory-tab",
          "team-roster-row",
          "people-list",
          "invite-empty-state",
          "join-requests-section",
          "version-history"
        ]
      },
      {
        "title": "Readers",
        "components": [
          "card-reader",
          "reader-reveal",
          "artifact-view",
          "document-preview",
          "document-renderer",
          "google-doc-source-meta",
          "panel-doc-lifecycle"
        ]
      }
    ]
  },
  {
    "surface": "chat",
    "title": "Chat experience",
    "sections": [
      {
        "surface": "chat",
        "component": "chat-composer",
        "matrix": "CH.1",
        "title": "ChatComposer",
        "composes": [
          "chat/mention-palette",
          "chat/chat-suggestions-popover",
          "chat/voice-dictation-bar",
          "ui/person-avatar",
          "ui/tooltip"
        ],
        "states": [
          "rest",
          "with-text",
          "design-mode",
          "streaming",
          "disabled",
          "with-attachments"
        ],
        "category": "Chat",
        "folder": "Composer",
        "usedBy": [
          "chat/floating-chat",
          "chat/feedback-conversation"
        ]
      },
      {
        "surface": "chat",
        "component": "floating-chat",
        "matrix": "VW.9",
        "title": "FloatingChat",
        "composes": [
          "chat/chat-composer",
          "chat/chat-context-banner"
        ],
        "states": [
          "no-scope",
          "controlled-dock",
          "controlled-busy",
          "controlled-disabled",
          "inset-right",
          "glow"
        ],
        "category": "Layout",
        "folder": "Composer",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "chat-context-banner",
        "matrix": "CH.6",
        "title": "ChatContextBanner",
        "composes": [
          "chat/project-picker",
          "ui/dropdown-menu",
          "ui/tooltip"
        ],
        "states": [
          "no-project",
          "project-selected",
          "project-and-stage",
          "remove-project-hover"
        ],
        "category": "Chat",
        "folder": "Composer",
        "usedBy": [
          "chat/floating-chat"
        ]
      },
      {
        "surface": "chat",
        "component": "voice-dictation-bar",
        "matrix": "CH.10",
        "title": "VoiceDictationBar",
        "composes": [
          "ui/tooltip"
        ],
        "states": [
          "starting",
          "listening",
          "listening-short-history",
          "listening-narrow",
          "transcribing",
          "error-retryable",
          "error-terminal",
          "commit-hover",
          "commit-focus",
          "reduced-motion"
        ],
        "category": "Chat",
        "folder": "Composer",
        "usedBy": [
          "chat/chat-composer"
        ]
      },
      {
        "surface": "chat",
        "component": "chat-suggestions-popover",
        "matrix": "CH.2",
        "title": "ChatSuggestionsPopover",
        "composes": [
          "ui/cell"
        ],
        "states": [
          "default",
          "single-starter",
          "row-hover"
        ],
        "category": "Overlay",
        "folder": "Composer",
        "usedBy": [
          "chat/chat-composer"
        ]
      },
      {
        "surface": "chat",
        "component": "mention-palette",
        "matrix": "CH.3",
        "title": "MentionPalette",
        "composes": [
          "ui/cell",
          "ui/person-avatar"
        ],
        "states": [
          "people",
          "skills",
          "filtered",
          "no-results"
        ],
        "category": "Overlay",
        "folder": "Composer",
        "usedBy": [
          "chat/chat-composer"
        ]
      },
      {
        "surface": "chat",
        "component": "composer-harness-pill",
        "matrix": "VW.23",
        "title": "ComposerHarnessPill",
        "composes": [
          "ui/dropdown-menu",
          "ui/tooltip"
        ],
        "states": [
          "rest",
          "disabled"
        ],
        "category": "Chat",
        "folder": "Composer",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "harness-local-setup",
        "matrix": "VW.21",
        "title": "HarnessLocalSetupRow",
        "composes": [
          "ui/dropdown-menu"
        ],
        "states": [],
        "category": "Chat",
        "folder": "Composer",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "project-picker",
        "matrix": "VW.10",
        "title": "ProjectPickerPopover",
        "composes": [],
        "states": [
          "empty-composer",
          "selected",
          "no-projects"
        ],
        "category": "Layout",
        "folder": "Composer",
        "usedBy": [
          "chat/chat-context-banner"
        ]
      },
      {
        "surface": "chat",
        "component": "conversation-view",
        "matrix": "VW.2",
        "title": "ConversationView",
        "composes": [
          "chat/answer-blocks",
          "chat/artifact-object-card"
        ],
        "states": [
          "user-turn",
          "user-turn-with-chips",
          "assistant-answer",
          "assistant-working",
          "streaming",
          "assistant-stopped",
          "assistant-error",
          "artifact-entry",
          "user-attached-artifact"
        ],
        "category": "Layout",
        "folder": "Conversation",
        "usedBy": [
          "right-panel/card-reader",
          "chat/conversation-details",
          "chat/feedback-conversation",
          "chat/answer-chart"
        ]
      },
      {
        "surface": "chat",
        "component": "assistant-kit",
        "matrix": "CHAT-KIT",
        "title": "Assistant components",
        "composes": [],
        "states": [
          "assistant-identity",
          "drive-loading",
          "drive-reduced-motion",
          "reasoning-steps",
          "agent-steps-compact",
          "approval-pending",
          "approval-options",
          "approval-unresolved",
          "approval-submitting",
          "approval-restored",
          "approval-reduced-motion",
          "standalone-form-wide",
          "standalone-form-narrow",
          "chat-form",
          "integration-draft",
          "integration-draft-long",
          "integration-draft-narrow",
          "integration-draft-sent-unbroken",
          "integration-draft-sent",
          "choice-default",
          "choice-default-mobile",
          "choice-hover-row",
          "choice-hover-row-mobile",
          "choice-pressed-row",
          "choice-pressed-row-mobile",
          "choice-focus-visible-row",
          "choice-focus-visible-row-mobile",
          "choice-selected-single",
          "choice-selected-single-mobile",
          "choice-selected-multi",
          "choice-selected-multi-mobile",
          "choice-recommended",
          "choice-recommended-mobile",
          "choice-with-description-and-rationale",
          "choice-with-description-and-rationale-mobile",
          "choice-long-label-wrap",
          "choice-long-label-wrap-mobile",
          "choice-twelve-options",
          "choice-twelve-options-mobile",
          "choice-disabled-earlier",
          "choice-disabled-earlier-mobile",
          "choice-submitting",
          "choice-submitting-mobile",
          "choice-settled-approved",
          "choice-settled-approved-mobile",
          "choice-settled-failed",
          "choice-settled-failed-mobile",
          "choice-unresolved",
          "choice-unresolved-mobile",
          "choice-coarse-pointer",
          "choice-coarse-pointer-mobile",
          "choice-edge-data",
          "choice-edge-data-mobile",
          "usage-meter",
          "usage-unknown-limit",
          "inline-edit",
          "task-rows",
          "agent-plan-compact",
          "web-search-compact",
          "web-search-pending",
          "insight-grid",
          "error-state",
          "quota-banner",
          "status-tracker"
        ],
        "category": "Chat",
        "folder": "Conversation",
        "usedBy": [
          "chat/answer-option-cards"
        ]
      },
      {
        "surface": "chat",
        "component": "conversation-status",
        "matrix": "VW.19",
        "title": "Conversation status",
        "composes": [
          "ui/button"
        ],
        "states": [
          "refusal-busy",
          "refusal-elsewhere",
          "refusal-at-capacity",
          "retry-stopped",
          "retry-failed",
          "retry-disabled"
        ],
        "category": "Chat",
        "folder": "Conversation",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "approval-card",
        "matrix": "VW.20",
        "title": "ApprovalCard",
        "composes": [
          "ui/button"
        ],
        "states": [
          "pending",
          "busy",
          "succeeded",
          "rejected",
          "failed",
          "walkthrough"
        ],
        "category": "Chat",
        "folder": "Conversation",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "turn-activity",
        "matrix": "CA.1",
        "title": "TurnActivity",
        "composes": [],
        "states": [
          "loading",
          "elapsed",
          "thinking",
          "reduced-motion"
        ],
        "category": "Chat",
        "folder": "Conversation",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "selection-actions",
        "matrix": "CA.4",
        "title": "SelectionActions",
        "composes": [
          "ui/button"
        ],
        "states": [
          "both-actions"
        ],
        "category": "Chat",
        "folder": "Conversation",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "conversation-details",
        "matrix": "VW.3",
        "title": "ConversationDetails",
        "composes": [
          "chat/conversation-view",
          "chat/artifact-object-card",
          "chat/new-chat-empty-state",
          "chat/conversation-context-stack",
          "project-details/details-header",
          "project-details/content-container",
          "left-panel/right-panel-toggle",
          "right-panel/right-panel"
        ],
        "states": [
          "empty-thread",
          "artifact-thread-title",
          "artifact-thread-title-unresolved"
        ],
        "category": "Layout",
        "folder": "Conversation",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "chats-view",
        "matrix": "VW.1",
        "title": "ChatsView",
        "composes": [
          "project-details/details-header",
          "project-details/content-container",
          "ui/button",
          "ui/list-row",
          "ui/section-heading"
        ],
        "states": [
          "default",
          "row-hover"
        ],
        "category": "Layout",
        "folder": "Conversation",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "new-chat-empty-state",
        "matrix": "CV.5",
        "title": "NewChatEmptyState",
        "composes": [
          "chat/product-glyph"
        ],
        "states": [
          "default",
          "design-mode",
          "docked-design",
          "projectless",
          "glyph-resized",
          "disabled",
          "blocked-with-stop",
          "blocked-no-stop",
          "row-hover",
          "row-focus-visible",
          "reduced-motion"
        ],
        "category": "Feedback & Status",
        "folder": "Conversation",
        "usedBy": [
          "chat/conversation-details"
        ]
      },
      {
        "surface": "chat",
        "component": "feedback-conversation",
        "matrix": "VW.4",
        "title": "FeedbackConversation",
        "composes": [
          "chat/chat-composer",
          "chat/conversation-view",
          "chat/feedback-controls",
          "project-details/details-header",
          "project-details/content-container",
          "ui/button"
        ],
        "states": [],
        "category": "Layout",
        "folder": "Conversation",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "feedback-controls",
        "matrix": "VW.5",
        "title": "FeedbackControls",
        "composes": [
          "ui/button"
        ],
        "states": [
          "optional-step-skip",
          "help-topics",
          "help-resolution",
          "bug-consent",
          "feature-impact",
          "bug-review",
          "bug-review-skipped",
          "feature-review"
        ],
        "category": "Action",
        "folder": "Conversation",
        "usedBy": [
          "chat/feedback-conversation"
        ]
      },
      {
        "surface": "chat",
        "component": "answer-blocks",
        "matrix": "CH.4",
        "title": "AnswerBlocks",
        "composes": [
          "chat/answer-option-cards",
          "chat/answer-ref-pill",
          "chat/answer-insights"
        ],
        "states": [
          "prose",
          "lists-quote-code",
          "table"
        ],
        "category": "Chat",
        "folder": "Messages & answers",
        "usedBy": [
          "chat/conversation-view",
          "chat/answer-ref-pill",
          "chat/answer-insights",
          "chat/answer-chart"
        ]
      },
      {
        "surface": "chat",
        "component": "answer-context-refs",
        "matrix": "CA.2",
        "title": "AnswerContextRefs",
        "composes": [
          "ui/person-avatar"
        ],
        "states": [
          "single-document",
          "people",
          "mixed",
          "long-labels"
        ],
        "category": "Chat",
        "folder": "Messages & answers",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "answer-ref-pill",
        "matrix": "CA.3",
        "title": "AnswerRefPill",
        "composes": [
          "chat/answer-blocks",
          "ui/tooltip"
        ],
        "states": [
          "in-prose",
          "mixed-kinds",
          "in-list",
          "unresolvable",
          "long-label",
          "office-file-kind"
        ],
        "category": "Content",
        "folder": "Messages & answers",
        "usedBy": [
          "chat/answer-blocks"
        ]
      },
      {
        "surface": "chat",
        "component": "answer-option-cards",
        "matrix": "CH.5",
        "title": "AnswerOptionCards",
        "composes": [
          "chat/assistant-kit",
          "ui/button"
        ],
        "states": [
          "interactive",
          "inert",
          "minimal",
          "card-hover"
        ],
        "category": "Chat",
        "folder": "Messages & answers",
        "usedBy": [
          "chat/answer-blocks"
        ]
      },
      {
        "surface": "chat",
        "component": "answer-insights",
        "matrix": "CA.5",
        "title": "AnswerInsights",
        "composes": [
          "chat/answer-blocks",
          "ui/button",
          "ui/tooltip"
        ],
        "states": [
          "single",
          "multiple",
          "constrained"
        ],
        "category": "Chat",
        "folder": "Messages & answers",
        "usedBy": [
          "chat/answer-blocks"
        ]
      },
      {
        "surface": "chat",
        "component": "answer-chart",
        "matrix": "CA.6",
        "title": "AnswerChart",
        "composes": [
          "chat/answer-blocks",
          "chat/conversation-view",
          "project-details/chart-card"
        ],
        "states": [
          "bar",
          "line",
          "pie",
          "long-labels"
        ],
        "category": "Chat",
        "folder": "Messages & answers",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "artifact-object-card",
        "matrix": "CV.4",
        "title": "ArtifactObjectCard",
        "composes": [
          "ui/artifact-category-badge",
          "project-details/analytics-hero",
          "right-panel/document-preview",
          "right-panel/reader-reveal"
        ],
        "states": [
          "small-document",
          "small-analytics",
          "small-add-to-project",
          "small-added-to-project",
          "small-chat-card-layout",
          "medium-document",
          "medium-analytics",
          "medium-bare",
          "details-hover"
        ],
        "category": "Chat",
        "folder": "Messages & answers",
        "usedBy": [
          "chat/conversation-view",
          "chat/conversation-details"
        ]
      },
      {
        "surface": "chat",
        "component": "product-glyph",
        "matrix": "CV.6",
        "title": "ProductGlyph",
        "composes": [],
        "states": [
          "rest",
          "min-20",
          "empty-state-34",
          "max-64",
          "muted",
          "animated-reduced-motion"
        ],
        "category": "Content",
        "folder": "Messages & answers",
        "usedBy": [
          "chat/new-chat-empty-state"
        ]
      },
      {
        "surface": "chat",
        "component": "context-card",
        "matrix": "CV.1",
        "title": "ContextCard",
        "composes": [
          "chat/floating-card",
          "ui/button",
          "ui/tooltip"
        ],
        "states": [
          "artifact-single-source",
          "no-sources",
          "two-sources",
          "source-with-description",
          "memory-connectors",
          "memory-connectors-read-only",
          "with-history",
          "static-no-expand",
          "long-title",
          "anchored-top-right",
          "source-row-hover",
          "source-link-hover",
          "edit-source-hover",
          "open-panel-focus",
          "add-source-focus",
          "coarse-pointer"
        ],
        "category": "Chat",
        "folder": "Context cards",
        "usedBy": []
      },
      {
        "surface": "chat",
        "component": "floating-card",
        "matrix": "CV.2",
        "title": "FloatingCardSection / FloatingCardRow",
        "composes": [
          "ui/tooltip"
        ],
        "states": [
          "section-first",
          "section-divided",
          "section-with-add",
          "section-unlabeled",
          "row-tone-row",
          "row-tone-action",
          "row-tone-strong",
          "row-with-description",
          "row-with-trailing",
          "row-with-badge-icon",
          "row-link",
          "row-static",
          "row-truncated",
          "row-hover",
          "row-focus-visible",
          "add-button-hover",
          "add-button-focus"
        ],
        "category": "Chat",
        "folder": "Context cards",
        "usedBy": [
          "chat/context-card",
          "chat/conversation-context-stack"
        ]
      },
      {
        "surface": "chat",
        "component": "conversation-context-stack",
        "matrix": "CV.3",
        "title": "ConversationContextStack",
        "composes": [
          "chat/floating-card",
          "ui/artifact-kind-badge"
        ],
        "states": [
          "input-and-output",
          "input-only",
          "output-only",
          "single-selected-input",
          "multi-input",
          "attachments-only",
          "no-context",
          "row-hover",
          "row-focus-visible",
          "coarse-pointer"
        ],
        "category": "Chat",
        "folder": "Context cards",
        "usedBy": [
          "chat/conversation-details"
        ]
      }
    ],
    "folders": [
      {
        "title": "Composer",
        "components": [
          "chat-composer",
          "floating-chat",
          "chat-context-banner",
          "voice-dictation-bar",
          "chat-suggestions-popover",
          "mention-palette",
          "composer-harness-pill",
          "harness-local-setup",
          "project-picker"
        ]
      },
      {
        "title": "Conversation",
        "components": [
          "conversation-view",
          "assistant-kit",
          "conversation-status",
          "approval-card",
          "turn-activity",
          "selection-actions",
          "conversation-details",
          "chats-view",
          "new-chat-empty-state",
          "feedback-conversation",
          "feedback-controls"
        ]
      },
      {
        "title": "Messages & answers",
        "components": [
          "answer-blocks",
          "answer-context-refs",
          "answer-ref-pill",
          "answer-option-cards",
          "answer-insights",
          "answer-chart",
          "artifact-object-card",
          "product-glyph"
        ]
      },
      {
        "title": "Context cards",
        "components": [
          "context-card",
          "floating-card",
          "conversation-context-stack"
        ]
      }
    ]
  },
  {
    "surface": "modals",
    "title": "Modals",
    "sections": [
      {
        "surface": "modals",
        "component": "new-project-modal",
        "matrix": "MD.6",
        "title": "New project",
        "composes": [
          "ui/action-modal",
          "ui/button",
          "ui/input",
          "ui/textarea"
        ],
        "states": [
          "workspace-root"
        ],
        "category": "Overlay",
        "folder": "Project & workspace",
        "usedBy": []
      },
      {
        "surface": "modals",
        "component": "edit-project-modal",
        "matrix": "MD.4",
        "title": "Edit project",
        "composes": [
          "ui/action-modal",
          "ui/button",
          "ui/input",
          "ui/textarea",
          "project-details/project-stage-name-editor"
        ],
        "states": [
          "status-on-track",
          "status-at-risk",
          "status-off-track",
          "members-empty",
          "members-many"
        ],
        "category": "Overlay",
        "folder": "Project & workspace",
        "usedBy": []
      },
      {
        "surface": "modals",
        "component": "archive-project-modal",
        "matrix": "MD.2",
        "title": "Archive confirmation",
        "composes": [
          "ui/action-modal",
          "ui/button"
        ],
        "states": [
          "default",
          "long-project-name"
        ],
        "category": "Overlay",
        "folder": "Project & workspace",
        "usedBy": []
      },
      {
        "surface": "modals",
        "component": "move-project-modal",
        "matrix": "NV.7",
        "title": "Move project modal",
        "composes": [
          "ui/action-modal",
          "ui/button",
          "ui/input"
        ],
        "states": [
          "open",
          "closed"
        ],
        "category": "Overlay",
        "folder": "Project & workspace",
        "usedBy": []
      },
      {
        "surface": "modals",
        "component": "workspace-search-modal",
        "matrix": "MD.13",
        "title": "Workspace search",
        "composes": [
          "ui/cell",
          "ui/folder-icon"
        ],
        "states": [
          "rest-default-box",
          "rest-compact-box",
          "appearance-dark",
          "canvas-insets-expanded",
          "canvas-insets-collapsed-right-panel"
        ],
        "category": "Overlay",
        "folder": "Project & workspace",
        "usedBy": [
          "left-panel/a5-overlay-states"
        ]
      },
      {
        "surface": "modals",
        "component": "create-modal",
        "matrix": "MD.3",
        "title": "Add artifact — link-first import",
        "composes": [
          "ui/action-modal",
          "ui/button",
          "ui/input"
        ],
        "states": [
          "rest",
          "rest-with-custom-stages"
        ],
        "category": "Overlay",
        "folder": "Create & share",
        "usedBy": []
      },
      {
        "surface": "modals",
        "component": "share-modal",
        "matrix": "MD.8",
        "title": "Share project",
        "composes": [
          "ui/action-modal",
          "ui/button",
          "project-details/access-controls"
        ],
        "states": [
          "owner-only",
          "small-team",
          "full-roster"
        ],
        "category": "Overlay",
        "folder": "Create & share",
        "usedBy": []
      },
      {
        "surface": "modals",
        "component": "source-connect-modal",
        "matrix": "MD.9",
        "title": "Core-memory source reference",
        "composes": [
          "ui/action-modal",
          "ui/button",
          "ui/input"
        ],
        "states": [
          "add-canonical-doc",
          "add-google-chat",
          "edit-google-chat",
          "add-meeting-notes",
          "edit-referenced"
        ],
        "category": "Overlay",
        "folder": "Create & share",
        "usedBy": []
      },
      {
        "surface": "modals",
        "component": "rename-session-modal",
        "matrix": "MD.7",
        "title": "Rename chat session",
        "composes": [
          "ui/action-modal",
          "ui/button",
          "ui/input"
        ],
        "states": [
          "seeded",
          "long-title",
          "input-focus-visible"
        ],
        "category": "Overlay",
        "folder": "Create & share",
        "usedBy": []
      },
      {
        "surface": "modals",
        "component": "edit-summary-modal",
        "matrix": "MD.15",
        "title": "Edit summary",
        "composes": [
          "ui/action-modal",
          "ui/button",
          "ui/textarea"
        ],
        "states": [
          "authored-summary",
          "generated-summary",
          "off-spine-phase"
        ],
        "category": "Overlay",
        "folder": "Create & share",
        "usedBy": []
      },
      {
        "surface": "modals",
        "component": "manager-review-modal",
        "matrix": "MD.5",
        "title": "Manager review — start and record",
        "composes": [
          "ui/action-modal",
          "ui/button",
          "ui/textarea"
        ],
        "states": [
          "start-review",
          "start-review-submit-disabled",
          "record-outcome"
        ],
        "category": "Overlay",
        "folder": "Review & setup",
        "usedBy": []
      },
      {
        "surface": "modals",
        "component": "personal-tool-setup-modal",
        "matrix": "RP.19",
        "title": "PersonalToolSetupModal",
        "composes": [
          "ui/action-modal",
          "ui/input",
          "ui/button"
        ],
        "states": [
          "add",
          "editing",
          "closed"
        ],
        "category": "Overlay",
        "folder": "Review & setup",
        "usedBy": [
          "right-panel/personal-memory-tab"
        ]
      },
      {
        "surface": "modals",
        "component": "theme-settings-modal",
        "matrix": "MD.11",
        "title": "Settings — Theme",
        "composes": [
          "ui/action-modal",
          "ui/button",
          "modals/workspace-theme-picker",
          "modals/settings-account-section",
          "modals/settings-mac-app-section",
          "modals/settings-help-section",
          "modals/settings-feedback-forms"
        ],
        "states": [
          "presets"
        ],
        "category": "Overlay",
        "folder": "Settings",
        "usedBy": []
      },
      {
        "surface": "modals",
        "component": "workspace-theme-picker",
        "matrix": "MD.12",
        "title": "Workspace theme picker",
        "composes": [
          "ui/button",
          "ui/input"
        ],
        "states": [
          "solid-applied",
          "solid-changed",
          "gradient"
        ],
        "category": "Data Input",
        "folder": "Settings",
        "usedBy": [
          "modals/theme-settings-modal"
        ]
      },
      {
        "surface": "modals",
        "component": "settings-account-section",
        "matrix": "MD.19",
        "title": "Settings — Account",
        "composes": [
          "ui/button",
          "ui/person-avatar"
        ],
        "states": [
          "auth-not-configured",
          "signed-in",
          "signed-in-provider-photo",
          "signed-out"
        ],
        "category": "Overlay",
        "folder": "Settings",
        "usedBy": [
          "modals/theme-settings-modal"
        ]
      },
      {
        "surface": "modals",
        "component": "settings-mac-app-section",
        "matrix": "MD.16",
        "title": "Settings — Mac app",
        "composes": [
          "ui/button"
        ],
        "states": [
          "default",
          "download-glyph"
        ],
        "category": "Overlay",
        "folder": "Settings",
        "usedBy": [
          "modals/theme-settings-modal"
        ]
      },
      {
        "surface": "modals",
        "component": "settings-help-section",
        "matrix": "MD.17",
        "title": "Settings — Help & getting started",
        "composes": [],
        "states": [
          "default"
        ],
        "category": "Overlay",
        "folder": "Settings",
        "usedBy": [
          "modals/theme-settings-modal"
        ]
      },
      {
        "surface": "modals",
        "component": "settings-feedback-forms",
        "matrix": "MD.18",
        "title": "Settings — report a bug / request a feature",
        "composes": [
          "ui/button",
          "ui/input",
          "ui/textarea",
          "ui/action-modal"
        ],
        "states": [
          "bug-report-empty",
          "feature-request-empty"
        ],
        "category": "Overlay",
        "folder": "Settings",
        "usedBy": [
          "modals/theme-settings-modal"
        ]
      }
    ],
    "folders": [
      {
        "title": "Project & workspace",
        "components": [
          "new-project-modal",
          "edit-project-modal",
          "archive-project-modal",
          "move-project-modal",
          "workspace-search-modal"
        ]
      },
      {
        "title": "Create & share",
        "components": [
          "create-modal",
          "share-modal",
          "source-connect-modal",
          "rename-session-modal",
          "edit-summary-modal"
        ]
      },
      {
        "title": "Review & setup",
        "components": [
          "manager-review-modal",
          "personal-tool-setup-modal"
        ]
      },
      {
        "title": "Settings",
        "components": [
          "theme-settings-modal",
          "workspace-theme-picker",
          "settings-account-section",
          "settings-mac-app-section",
          "settings-help-section",
          "settings-feedback-forms"
        ]
      }
    ]
  }
]

/** `surface/component` → its nav entry. What <DsSection> reads to label itself. */
export const DS_SECTION_BY_KEY: Record<string, DsNavSection> = Object.fromEntries(
  DS_NAV.flatMap((surface) =>
    surface.sections.map((section) => [`${section.surface}/${section.component}`, section])
  )
)
