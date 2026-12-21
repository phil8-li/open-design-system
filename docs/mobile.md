# Mobile controls and folding layouts

Use the dedicated entries below. Existing desktop React and CSS imports do not load the mobile controls. Enable `viewport-fit=cover` in the viewport meta tag so the browser exposes hardware safe areas.

```tsx
import { useRef, useState } from "react"
import "@phil8-li/open-design-system/css/liquid-glass.css"
import "@phil8-li/open-design-system/css/mobile-first.css"
import {
  DuoSplitView, FloatingTabBar, MobileNavHeader, MobileSegmentedControl, MobileSheet,
} from "@phil8-li/open-design-system/react/mobile"

const pages = [
  { value: "home", label: "Home", icon: "⌂" },
  { value: "saved", label: "Saved", icon: "☆" },
]

export function Library() {
  const port = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState("home")
  const [search, setSearch] = useState(false)
  const choices = { label: "Pages", items: pages, value: page, onValueChange: setPage }
  return <>
    <DuoSplitView detailRef={port} master={<MobileSegmentedControl {...choices} />}>
      <MobileNavHeader scrollRef={port} title={page === "saved" ? "Saved" : "Library"} />
      <main style={{ padding: "0 16px 110px" }}>Reading content goes here.</main>
    </DuoSplitView>
    <FloatingTabBar {...choices} scrollRef={port}
      companion={{ label: "Search", icon: "⌕", onClick: () => setSearch(true) }} />
    <MobileSheet open={search} onOpenChange={setSearch} title="Search">
      <input type="search" aria-label="Search library" />
    </MobileSheet>
  </>
}
```

- **Layout:** Put the header at the start of its scrollport, and the fixed dock outside `DuoSplitView`. Omit `scrollRef` for document scrolling. The dock and sheet target the right pane when unfolded; choose `pane="left"` for master controls. Leave space at the end of content for the dock. The two panes stay mounted in both postures; `compactPane` selects which one to show when folded (default `"detail"`). Do not key a document by posture.
- **Detection:** `useDevicePosture()` subscribes to the root `data-device-posture` override, viewport changes and folding media queries. It returns `"desktop"` during SSR. The `"iphone-18-pro"` value denotes compact phones, `"duo-closed"` the short cover, and `"duo-open"` two horizontal viewport segments or a coarse-pointer display 820–1020 CSS pixels wide and 560–700 CSS pixels tall. Other coarse-pointer displays up to 1020 CSS pixels wide and 559 CSS pixels tall use `"iphone-18-pro"` so landscape phones retain side safe areas and touch targets. Use `getDevicePosture()` outside React. `useIsMobile()` remains a width-only check. Override `--duo-hinge-width`, `--mobile-safe-area-top`, `--mobile-safe-area-bottom` and `--mobile-keyboard-inset` on the root for hardware previews.
- **Sheets:** Control `open` with `onOpenChange`. The native modal dialog manages background inertness and focus return. Swipe on the header or use Expand/Shrink; `defaultDetent="large"` starts taller. Cover and unfolded layouts use one tall detent. Escape, Close, the scrim and a downward swipe dismiss.
- **Optics:** `@phil8-li/open-design-system/react/liquid-glass` also exports `LiquidGlassBar`, `LiquidGlassPill` and `LiquidGlassActionButton` individually. Add an accessible label to icon buttons. Use plain buttons inside a bar, not another glass surface. Reserve `<LiquidGlassBar refraction>` for a single primary control: it lazy-loads the displacement renderer instead of stacking two filters. Keep reading surfaces opaque. Use the root `dark` class for the dark material.
