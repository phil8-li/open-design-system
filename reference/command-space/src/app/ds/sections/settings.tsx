"use client"

// Settings modal — the section bodies, captured apart from the modal.
//
// This file exists because MD.11 says it should. The theme-settings modal
// documents the shell and then hands off: `section` is component-local state
// that both starts and resets at `"appearance"`, so the Mac app section is one
// click away in every capture and MD.11 ends with "Capture `MacAppSection`
// directly if it needs a cell." It does. These are the settings the app's
// footer modal actually owns — Mac app, Help, report-a-bug, feature request —
// and they are large, prop-free, and self-contained enough to read on their
// own rather than through a modal that will not open onto them.
//
// Three mechanics specific to this surface:
//
//   1. NONE OF THESE TAKE PROPS. `MacAppSection`, `HelpSection`,
//      `BugReportSection` and `FeatureRequestSection` are all `()` — every
//      variant they have is `React.useState` inside the component. That makes
//      the resting state the only prop-driven cell any of them can have, and
//      it is why the drive on every real cell below is `prop` in the trivial
//      sense of "no prop changes anything".
//
//   2. THE TWO FORMS POST FOR REAL. `useFeedbackSubmit`
//      (settings-support-sections.tsx:51) drives `saving` / `error` /
//      `submitted` from an actual network call. Reaching the success state
//      means filing a real bug report, so those three states are enumerated as
//      unreachable rather than mocked. `ModalSuccess` — the thing they resolve
//      to — is already documented on the overlays surface as part of
//      `action-modal`.
//
//   3. THE MAC APP SECTION CARRIES NO BUILD MANIFEST, ON PURPOSE.
//      settings-mac-app-section.tsx:10 says so, and it is a security boundary
//      rather than a layout choice: the manifest carries the credentialed Blob
//      URL that must never reach a client chunk, which `verify:desktop-trust-
//      token` enforces. Version, architecture and checksum stay on the
//      server-rendered `/download`, and this section links out to it.
//
//   4. THE ACCOUNT SECTION IS THE ONE THAT TAKES CONTEXT, NOT PROPS.
//      `AccountSection` is `()` like the rest, but every state it has comes
//      from `useSession()`. So its cells are driven by wrapping each one in a
//      `SessionProvider` with the props that produce that state — which is
//      also the honest way to photograph it, since the provider is the client
//      owner of "who is signed in" and this section only draws that answer.

import { SessionProvider } from "@/components/auth/session-provider"
import { AccountSection } from "@/components/workspace/settings-account-section"
import {
  MacAppIcon,
  MacAppSection,
} from "@/components/workspace/settings-mac-app-section"
import {
  BugReportSection,
  FeatureRequestSection,
  HelpSection,
} from "@/components/workspace/settings-support-sections"

import { DsSection, DsState, DsUnreachable } from "../ds-primitives"

const S = "modals"

export function SettingsSectionsSection() {
  return (
    <>
      <DsSection
        surface={S}
        component="settings-mac-app-section"
        matrix="MD.16"
        title="Settings — Mac app"
        note="One of the settings modal's nav destinations, captured directly because the modal cannot be opened onto it. Three blocks: the app card that downloads `/api/desktop/archive`, the Gatekeeper 'Open Anyway' explainer with its cropped screenshot, and a link out to `/download`. It deliberately carries no build manifest — that is a security boundary, not a layout choice, and the reason is in the anatomy below."
        importPath="@/components/workspace/settings-mac-app-section"
        composes={["ui/button"]}
        anatomy={[
          {
            name: "Download card",
            required: true,
            description:
              "The app-icon PNG, name and 'macOS testing build' label, then a primary Button whose anchor carries `download href=\"/api/desktop/archive\"`. The archive is served by the route, so the click is a download rather than a navigation to a release page.",
          },
          {
            name: "MacAppIcon",
            required: true,
            description:
              "The app mark is the PNG beside the button. This separate MacAppIcon is a local 20×20 download glyph that accepts className.",
          },
          {
            name: "Gatekeeper explainer",
            required: true,
            description:
              "The four numbered `APPROVAL_STEPS` (settings-mac-app-section.tsx:18) over a screenshot of the macOS Security pane. The build is not Developer ID signed, so this is the one place the app tells a user why their OS is about to refuse it. The shot is cropped to the Security block on purpose: at modal width the rest of the window adds nothing, and every row above it pushes Open Anyway below the pane's fold.",
          },
          {
            name: "Download page link",
            description:
              "An `ArrowUpRight` link to `/download`, labelled 'Version, size and checksum' — the manifest that cannot live here.",
          },
        ]}
      >
        <DsState state="default" drive="prop" width={620}>
          <MacAppSection />
        </DsState>
        <DsState
          state="download-glyph"
          drive="prop"
          note="The mark inside the Download button, enlarged — not the app icon beside it"
        >
          <MacAppIcon className="size-12" />
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="settings-help-section"
        matrix="MD.17"
        title="Settings — Help & getting started"
        note="A definition list over `HELP_ARTICLES`, each article a bordered card of question and answer. Fully static: no state, no props, no network. It remains a design-system specimen even though Help is no longer a Settings-modal destination."
        importPath="@/components/workspace/settings-support-sections"
        anatomy={[
          {
            name: "SupportSection",
            required: true,
            description:
              "The shared wrapper owns the heading and description rhythm used by support bodies.",
          },
          {
            name: "Article card",
            required: true,
            description:
              "A bordered question-and-answer card, one per HELP_ARTICLES entry.",
          },
        ]}
      >
        <DsState state="default" drive="prop" width={620}>
          <HelpSection />
        </DsState>
      </DsSection>

      <DsSection
        surface={S}
        component="settings-feedback-forms"
        matrix="MD.18"
        title="Settings — report a bug / request a feature"
        note="The two intake forms behind the footer modal's Help entry. Both are prop-free and hold their whole state internally, and both submit through `useFeedbackSubmit`, which makes a real request — so the empty form is the only state that can honestly be photographed. Saving, error and submitted are enumerated below rather than mocked, because the success state resolves to `ModalSuccess`, which the overlays surface already documents as part of `action-modal`."
        importPath="@/components/workspace/settings-support-sections"
        composes={["ui/button", "ui/input", "ui/textarea", "ui/action-modal"]}
        anatomy={[
          {
            name: "ModalField",
            required: true,
            description:
              "Every labelled control in both forms is one, borrowed from `action-modal` rather than restyled here — which is why the settings forms and the create/edit modals share a field rhythm.",
          },
          {
            name: "SubmitRow",
            required: true,
            description:
              "settings-support-sections.tsx:113. Holds the submit Button and the inline error slot. Disabled until the title is non-empty — and, for the bug form, until `consent` is true.",
          },
          {
            name: "Consent checkbox",
            description:
              "Bug form only, on a `bg-muted/55` panel, and it defaults to CHECKED. It gates submission alongside the title, so clearing it disables the form rather than filing a quieter report.",
          },
          {
            name: "Impact radios",
            description:
              'Feature form only, and a `<fieldset>` of visually-hidden radios behind label cards — not a select. One card per `FEATURE_IMPACTS`, selected through `has-checked:`, defaulting to "Would help". Below 420px they stack to one column.',
          },
        ]}
      >
        <DsState state="bug-report-empty" drive="prop" width={620}>
          <BugReportSection />
        </DsState>
        <DsState state="feature-request-empty" drive="prop" width={620}>
          <FeatureRequestSection />
        </DsState>
        <DsUnreachable
          state="saving"
          reason="Nothing holds the form in flight — it lasts as long as a real request does. The visible change is the submit button reading “Sending…” and going disabled."
        />
        <DsUnreachable
          state="submitted"
          reason="Reaching it means actually filing the report. The form is then replaced wholesale by the shared success panel under the same heading, which `ui/action-modal` documents."
        />
        <DsUnreachable
          state="error"
          reason="Requires the request to fail. The message sits to the left of the submit button in the destructive colour, and nothing reserves space for it, so an errored form is one line taller than the cells above."
        />
      </DsSection>

      <DsSection
        surface={S}
        component="settings-account-section"
        matrix="MD.19"
        title="Settings — Account"
        note="The modal's identity destination, second on the nav rail. Name, email and username are read-only; the profile photo has a complete authenticated upload/remove flow, and Sign out remains the one door out. Google can seed the first photo, Apple/no-photo accounts use initials, and a person's later choice wins over provider data. Every state below comes from `useSession()` rather than from a prop, so each cell is wrapped in a `SessionProvider` carrying the props that produce it."
        importPath="@/components/workspace/settings-account-section"
        composes={["ui/button", "ui/person-avatar"]}
        anatomy={[
          {
            name: "Identity card",
            required: true,
            description:
              "The same `rounded-lg border border-border bg-background p-4` row the Mac app card uses, so the two destinations share one card rhythm. Holds the avatar, the name and email column, and the trailing action. Its height is constant across all four states, so resolving the session does not move the section under the reader.",
          },
          {
            name: "PersonAvatar",
            description:
              "The app's one person avatar, not a local `<img>`. A photo that 404s or redirects to a login page degrades to initials on the accent rather than to the browser's broken-image glyph. Signed-in state only.",
          },
          {
            name: "SignOutButton",
            description:
              "A form POST to the one sign-out route, imported rather than rebuilt. The route owns which cookies die, including the legacy `workspaces_session` one that `authClient.signOut()` leaves behind. Signed-in state only.",
          },
          {
            name: "Profile photo controls",
            description:
              "Change photo accepts JPEG, PNG or WebP and shows an in-place uploading state. Remove returns the avatar to initials. Both persist through the authenticated profile-photo route and refresh the shared session owner.",
          },
        ]}
      >
        <DsState
          state="auth-not-configured"
          drive="prop"
          width={620}
          note="What a visitor sees today: authEnabled false, so no session and no door"
        >
          <SessionProvider authEnabled={false} initialUser={null}>
            <AccountSection />
          </SessionProvider>
        </DsState>
        <DsState
          state="signed-in"
          drive="prop"
          width={620}
          note="Auth on, session resolved on the server"
        >
          <SessionProvider
            authEnabled
            initialUser={{
              id: "ds-specimen",
              name: "Avery Chen",
              email: "avery@example.com",
            }}
          >
            <AccountSection />
          </SessionProvider>
        </DsState>
        <DsState
          state="signed-in-provider-photo"
          drive="prop"
          width={620}
          note="A synthetic provider-image fixture; Change photo replaces it and Remove returns to initials"
        >
          <SessionProvider
            authEnabled
            initialUser={{
              id: "ds-specimen-photo",
              name: "Avery Chen",
              email: "avery@example.com",
              photoUrl: "data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 80 80%27%3E%3Crect width=%2780%27 height=%2780%27 fill=%27%23e7edf2%27/%3E%3Ccircle cx=%2740%27 cy=%2728%27 r=%2714%27 fill=%27%235c7385%27/%3E%3Cpath d=%27M12 80V68a28 28 0 0 1 56 0v12%27 fill=%27%235c7385%27/%3E%3C/svg%3E",
            }}
          >
            <AccountSection />
          </SessionProvider>
        </DsState>
        <DsState
          state="signed-out"
          drive="prop"
          width={620}
          note="Auth on, server resolved nobody"
        >
          <SessionProvider authEnabled initialUser={null}>
            <AccountSection />
          </SessionProvider>
        </DsState>
        <DsUnreachable
          state="loading"
          reason="Only reachable when the server did NOT resolve a session and the client is still asking /api/auth/session. Driving it from here would fire that request against the running deployment and then settle out of the state mid-capture. It is the identity card at the same height, with the avatar and the two text lines replaced by pulsing muted blocks."
        />
      </DsSection>
    </>
  )
}
