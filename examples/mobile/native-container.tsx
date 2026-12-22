import { StrictMode, useState } from "react"
import { createRoot } from "react-dom/client"
import "@phil8-li/open-design-system/css/palette.css"
import "@phil8-li/open-design-system/css/tokens.css"
import "@phil8-li/open-design-system/css/base.css"
import { MobileHostProvider } from "@phil8-li/open-design-system/react/mobile"
import {
  BACK_ICON,
  MIC_ICON,
  MOBILE_TABS,
  SharedMobileScreen,
  type DemoTab,
} from "./shared-screen.tsx"

const HOST_SAFE_AREA = { top: 0, bottom: 0, left: 0, right: 0 } as const
const SIMULATED_KEYBOARD_PX = 300

const NATIVE_SHELL_CSS = `
html, body, #root {
  height: 100%;
  margin: 0;
  padding: 0;
  background: var(--recessed, var(--background, Canvas));
  color: var(--foreground, CanvasText);
}
.ods-native-shell {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  min-width: 0;
  background: var(--recessed, var(--background, Canvas));
  color: var(--foreground, CanvasText);
  font-family: var(--font-sans, system-ui, -apple-system, sans-serif);
}
.ods-native-shell * {
  box-sizing: border-box;
}
.ods-native-topbar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 4px 12px;
  background: var(--card, Canvas);
  color: var(--foreground, CanvasText);
  border-bottom: 1px solid var(--border, color-mix(in srgb, currentColor 14%, transparent));
  min-width: 0;
}
.ods-native-title {
  flex: 1;
  min-width: 0;
  font-weight: 700;
  font-size: 1rem;
  overflow-wrap: anywhere;
}
.ods-native-webview {
  flex: 1;
  min-height: 0;
  min-width: 0;
  position: relative;
  overflow: hidden;
}
.ods-native-tabbar {
  flex: none;
  display: flex;
  align-items: stretch;
  gap: 4px;
  padding: 4px 8px;
  background: var(--card, Canvas);
  color: var(--foreground, CanvasText);
  border-top: 1px solid var(--border, color-mix(in srgb, currentColor 14%, transparent));
  min-width: 0;
  overflow-x: auto;
}
.ods-native-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 44px;
  min-height: 44px;
  padding: 4px 10px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--foreground, CanvasText);
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  overflow-wrap: anywhere;
  touch-action: manipulation;
}
.ods-native-tabbar .ods-native-btn {
  flex: 1 0 0;
}
.ods-native-btn[aria-current="page"],
.ods-native-btn[aria-pressed="true"] {
  background: var(--secondary, color-mix(in srgb, currentColor 10%, transparent));
  border-color: var(--border, color-mix(in srgb, currentColor 20%, transparent));
  font-weight: 750;
}
.ods-native-btn:focus-visible {
  outline: 2px solid var(--ring, currentColor);
  outline-offset: -2px;
}
`

export function NativeContainerMobileExample() {
  const [hostTitle, setHostTitle] = useState("Notes")
  const [tab, setTab] = useState<DemoTab>("notes")
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null)
  const [keyboardOpen, setKeyboardOpen] = useState(false)

  return (
    <>
      <style>{NATIVE_SHELL_CSS}</style>
      <div className="ods-native-shell" data-keyboard-open={keyboardOpen}>
        <div className="ods-native-topbar" data-native-host-bar="top">
          {selectedNoteId && (
            <button
              type="button"
              className="ods-native-btn"
              aria-label="Host back"
              onClick={() => setSelectedNoteId(null)}
            >
              {BACK_ICON}
            </button>
          )}
          <span className="ods-native-title" data-native-host-title="">{hostTitle}</span>
          <button
            type="button"
            className="ods-native-btn"
            aria-pressed={keyboardOpen}
            onPointerDown={(event) => {
              // Keep focus inside the webview input when simulating a native OS keyboard toggle.
              event.preventDefault()
            }}
            onMouseDown={(event) => {
              event.preventDefault()
            }}
            onClick={() => setKeyboardOpen((open) => !open)}
          >
            {keyboardOpen ? "Hide KB" : "Keyboard"}
          </button>
        </div>

        <div className="ods-native-webview" data-native-webview="">
          <MobileHostProvider
            mode="native-container"
            onTitleChange={setHostTitle}
            onBackAction={() => setSelectedNoteId(null)}
            keyboardInset={keyboardOpen ? SIMULATED_KEYBOARD_PX : undefined}
            safeAreaInsets={HOST_SAFE_AREA}
          >
            <SharedMobileScreen
              tab={tab}
              onTabChange={setTab}
              voiceOpen={voiceOpen}
              onVoiceOpenChange={setVoiceOpen}
              selectedNoteId={selectedNoteId}
              onSelectedNoteIdChange={setSelectedNoteId}
            />
          </MobileHostProvider>
        </div>

        {!keyboardOpen && (
          <nav className="ods-native-tabbar" data-native-host-bar="bottom" aria-label="Host navigation">
            {MOBILE_TABS.map((item) => (
              <button
                key={item.value}
                type="button"
                className="ods-native-btn"
                aria-current={tab === item.value ? "page" : undefined}
                onClick={() => {
                  setSelectedNoteId(null)
                  setTab(item.value as DemoTab)
                }}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              className="ods-native-btn"
              aria-label="Host voice note"
              onClick={() => setVoiceOpen(true)}
            >
              {MIC_ICON}
            </button>
          </nav>
        )}
      </div>
    </>
  )
}

export default NativeContainerMobileExample

if (typeof document !== "undefined") {
  const root = document.getElementById("root")
  if (root) {
    createRoot(root).render(
      <StrictMode>
        <NativeContainerMobileExample />
      </StrictMode>,
    )
  }
}
