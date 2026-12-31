# Layout, panels and overlays

Components follow the space they get. This page says which box each component reads, where its overlays mount, and what a host decides.

## Panels: `LayoutScope`

Wrap a side pane, a split view or an embedded screen. Overlays inside it stay with it.

```tsx
import { LayoutScope, Sheet, SheetContent, SheetTitle, SheetTrigger } from "@phil8-li/open-design-system/react"

<LayoutScope role="region" aria-label="Details" style={{ width: 360, height: 600 }}>
  <Sheet modal={false}>
    <SheetTrigger>Open history</SheetTrigger>
    <SheetContent><SheetTitle>History</SheetTitle></SheetContent>
  </Sheet>
</LayoutScope>
```

`LayoutScope` is one `div`. It takes every `div` prop and a `ref`. It sets four things:

- `position: relative` and `contain: layout`. Children with `position: fixed`, such as `Sheet` and `FloatingTabBar`, then fill the panel and not the window.
- `container-type: inline-size`. Container queries inside it read the panel width. The panel needs a width from its parent, because its content no longer gives it one.
- `min-width: 0`, so that it can shrink in a flex or grid row.
- A portal container. `DropdownMenu`, `Tooltip` and `Sheet` mount in the panel.

Rules:

- Give the panel a height when it holds a `Sheet` or a `FloatingTabBar`. Both fill or sit at the bottom of that height.
- Put the scrolling element inside the scope, not on it. A scope that scrolls moves its overlays with the content.
- There is no overflow clip. A menu near the edge may leave the panel. Radix keeps it in the window.
- A modal `Sheet` in a panel still makes the whole page inert. Use `modal={false}` when the rest of the window stays in use. A non-modal sheet closes when the focus leaves it.
- Scopes nest. The nearest one wins.

`PortalContainerProvider` sets only the portal container. Use it when your own element already has the right position. `container={undefined}` gives overlays back to `document.body`. `usePortalContainer()` returns the current element, for your own portals. Import both from the same place as `LayoutScope`.

## Where overlays mount

| Around the trigger | Menu, tooltip, sheet mount in | They position against |
| --- | --- | --- |
| Nothing | `document.body` | The window |
| `LayoutScope` | The panel | Menu and tooltip: the trigger, kept in the window. Sheet: the panel |
| `MobileSheet` | Its `<dialog>` | Menu and tooltip: the trigger, kept in the window |
| `PortalContainerProvider` | The element you pass | That element's nearest containing block |

`MobileSheet` uses the browser's top layer. It covers the window also when it is inside a `LayoutScope`.

Escape closes one layer at a time: the submenu or menu first, then the sheet. The focus goes back to the trigger.

While a modal menu is open, the page behind it is `inert`. Inside a dialog, sheet or `LayoutScope`, only that container becomes `inert` and the rest of the page stays unchanged. It answers again when the menu starts to close. An item that keeps the menu open (`event.preventDefault()` in `onSelect`) keeps that container inert, except while the focus is in a dialog that the item opened. A menu with `modal={false}` leaves the page as it is.

## Sidebar

`SidebarProvider` becomes compact when the window is under 768 px, or when its own width is under `compactBelow`. In that form the sidebar is an overlay, at most 18rem or 78% wide.

```tsx
import { Sidebar, SidebarContent, SidebarInset, SidebarProvider, SidebarTrigger } from "@phil8-li/open-design-system/react"

<SidebarProvider compactBelow={600} persistState={false}>
  <Sidebar><SidebarContent>Pages</SidebarContent></Sidebar>
  <SidebarInset><SidebarTrigger /></SidebarInset>
</SidebarProvider>
```

In `SidebarInset` the trigger takes the text color of the page. If your own element holds it, and not `SidebarInset`, pass `iconTone="primary"`: the default is the light ink of the sidebar, which nobody can see on a light page. The focus ring has the tone that you pass.

| Prop | Default | Effect |
| --- | --- | --- |
| `compactBelow` | `600` | Width in CSS px. `0` leaves only the window rule. |
| `persistState` | `true` | Writes the `sidebar_state` cookie for 7 days on each change. |

The server and the first client render use the window rule. The provider measures itself before the first paint. A provider with `display: none` keeps its last form.

Outside a `LayoutScope` the overlay fills the window. Put the provider in a `LayoutScope` to keep the overlay in the panel.

With two providers on a page, the one that mounted last (or the inner one when nested) answers the shortcut (Option+Command+B, or Alt+Ctrl+B) once. When it leaves, the other one answers. The shortcut calls `preventDefault()` only when a sidebar answers. Pass `registerShortcut` to connect the toggle to your own shortcut registry, or `registerShortcut={false}` to turn off the built-in key.

## Tab strips

`TabStrip` scrolls sideways when its tabs do not fit, and keeps the selected tab in view. The page never gets wider.

| Key | Action |
| --- | --- |
| Tab | Enter or leave the strip. One tab is in the tab order. The selected tab's close button follows it. |
| Left, Right | Select the tab on that side. The ends wrap. The keys follow the reading direction. |
| Home, End | Select the first or last tab. |
| Delete | Close the tab, when it has `onClose`. |
| F2 | Rename the tab, when it has `onRename`. Enter saves, Escape cancels. |

- Give each item an `id`. Tabs with an id keep their element when others go.
- `panelId` sets `aria-controls`. Give your panel that id and `role="tabpanel"`.
- A blank title is never saved. A key that an input method uses to confirm text does not end the rename.
- When the focused tab goes away, the focus moves to the selected tab, or to the first one when `activeIndex` matches no tab.
- `labels` translates the words the strip adds. Pass the ones you need; the rest stay English.

## Narrow windows and large text

- Menu items wrap. Pass `nowrap` on an item (or `className="whitespace-nowrap"`) to keep one line.
- A submenu opens beside its menu when its minimum width (9rem by default, or `minWidth`) fits there. With less room on both sides it overlaps its menu, up to the width of the window.
- A tooltip is never wider than the space beside its trigger.
- `MobileList` keeps its rows while `loading` or `error` is set. Errors follow the rows. Without rows, loading shows [matching placeholders](MICRO-INTERACTIONS.md#11-loading-states).

## Text that you can translate

`SheetContent closeLabel`, `SidebarTrigger label`, `SidebarRail label`, `Sidebar mobileTitle` and `mobileDescription`, `TabStrip labels`. The defaults are English.

## High contrast

In forced colors, focus uses an outline, the selected tab and sidebar row use the system highlight color, and `Separator` and `Skeleton` draw with a system color.

## What is checked

`test/components.test.mjs` checks these rules in headless Chromium. What ran where, and what did not: [Compatibility](COMPATIBILITY.md#browsers).
