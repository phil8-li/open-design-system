"use client"

import * as React from "react"
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui"

import { CONTEXT_SURFACE_RADIUS_CLASS, CONTEXT_SURFACE_RADIUS, CONTEXT_SURFACE_INNER_RADIUS } from "../../lib/surface-radius.js"

import { surfaceMotionStyle } from "../../lib/motion-tokens.js"
import surfaceMotion from "./surface-motion.module.css"

import { cn } from "../../lib/utils.js"
import { SUBMENU_SIDE_OFFSET } from "../../lib/overlay-gap.js"
import { BOUNDARY, useInertBackground, type InertScope } from "../../lib/inert-background.js"
import { usePortalContainer } from "../../lib/portal-container.js"
import { useSharedRef } from "../../lib/shared-ref.js"
import { iconSize } from "../../lib/icon-tokens.js"
import { CheckIcon, ChevronRightIcon } from "@phil8-li/open-icon-library/react"

// Menus share the canvas fill. Dark uses only the soft contact/ambient shadow;
// the elevation ladder's inset rim and hero ring would double the menu border.
const MENU_SURFACE_CLASS = "bg-[var(--content-canvas-bg,var(--background))] dark:border-border dark:shadow-[0_1px_2px_oklch(var(--sem-elevation-ink)/0.35),0_8px_20px_-4px_oklch(var(--sem-elevation-ink)/0.55)]"

const DROPDOWN_MENU_SURFACE_PREFIX =
  "z-[150] max-h-(--radix-dropdown-menu-content-available-height) w-max min-w-[min(12rem,var(--radix-dropdown-menu-content-available-width))] max-w-(--radix-dropdown-menu-content-available-width) origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto border border-border/55 p-1.5 text-popover-foreground shadow-[0_14px_44px_rgb(0_0_0_/_0.12)] data-[state=closed]:overflow-hidden"
const DROPDOWN_MENU_ITEM_CLASS =
  "group/dropdown-menu-item relative flex cursor-default items-center gap-3 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] px-3 py-2 text-sm font-medium whitespace-normal wrap-anywhere outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-9.5 [--destructive-ink:color-mix(in_oklch,var(--destructive)_82%,black)] dark:[--destructive-ink:var(--destructive)] data-[variant=destructive]:text-(color:--destructive-ink) data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-(color:--destructive-ink) dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-(color:--destructive-ink)"
const DROPDOWN_MENU_CHOICE_ITEM_CLASS =
  "relative flex cursor-default items-center gap-3 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] py-2 pr-8 pl-3 text-sm font-medium whitespace-normal wrap-anywhere outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-9.5 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
const DROPDOWN_MENU_LABEL_CLASS =
  "px-3 py-3 text-xs text-muted-foreground data-inset:pl-9.5"
const DROPDOWN_MENU_SEPARATOR_CLASS = "-mx-1.5 my-1.5 h-px bg-border/50"
const DROPDOWN_MENU_SHORTCUT_CLASS =
  "ml-auto shrink-0 text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground"
const DROPDOWN_MENU_SUB_TRIGGER_CLASS =
  "flex cursor-default items-center gap-2 rounded-[var(--dropdown-menu-inner-radius,var(--radius-2xl))] px-3 py-2 text-sm font-medium whitespace-normal wrap-anywhere outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-9.5 data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
const DROPDOWN_MENU_SUB_CONTENT_PREFIX = DROPDOWN_MENU_SURFACE_PREFIX.replace(
  "min-w-[min(12rem,var(--radix-dropdown-menu-content-available-width))]",
  "min-w-[min(9rem,var(--radix-dropdown-menu-content-available-width))]"
)
const DROPDOWN_MENU_SUB_TRIGGER_CHEVRON_CLASS = `ml-auto ${iconSize.inline.class}`

const MenuContext = React.createContext<InertScope | null>(null)

const rowClass = (base: string, nowrap?: boolean, className?: string) =>
  nowrap || className ? cn(base, nowrap && "whitespace-nowrap", className) : base

const surfaceClass = (prefix: string, className?: string) =>
  className
    ? cn(prefix, className, surfaceMotion.menu, MENU_SURFACE_CLASS, CONTEXT_SURFACE_RADIUS_CLASS)
    : `${prefix}${surfaceMotion.menu ? ` ${surfaceMotion.menu}` : ""} ${MENU_SURFACE_CLASS} ${CONTEXT_SURFACE_RADIUS_CLASS}`

function menuStyle(style?: React.CSSProperties, minWidth?: number | string): React.CSSProperties {
  return {
    ...surfaceMotionStyle,
    ...(minWidth !== undefined && {
      minWidth: `min(${typeof minWidth === "number" ? `${minWidth}px` : minWidth}, var(${AVAILABLE_WIDTH}))`,
    }),
    ...style,
    borderRadius: CONTEXT_SURFACE_RADIUS,
    "--dropdown-menu-inner-radius": CONTEXT_SURFACE_INNER_RADIUS,
  } as React.CSSProperties
}

function useAssignRef<T extends HTMLElement>(
  ctx: React.Context<{ current: T | null } | null>,
  forwarded: React.Ref<T> | undefined
) {
  const box = React.useContext(ctx)
  return useSharedRef<T>(React.useCallback(node => { if (box) box.current = node }, [box]), forwarded)
}

function choiceIndicator(slot: string) {
  return (
    <span
      className="pointer-events-none absolute right-2 flex items-center justify-center"
      data-slot={slot}
    >
      <DropdownMenuPrimitive.ItemIndicator>
        <CheckIcon />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
  )
}

function DropdownMenu({
  modal = true,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) {
  const scope = React.useRef<InertScope>({ current: null, modal }).current
  scope.modal = modal
  // Radix hides the whole document for modal roots. Local menus own only their boundary.
  const [local, setLocal] = React.useState(false)
  React.useLayoutEffect(() => {
    setLocal(Boolean(scope.current?.closest(BOUNDARY)))
  })
  return (
    <MenuContext.Provider value={scope}>
      <DropdownMenuPrimitive.Root data-slot="dropdown-menu" modal={modal && !local} {...props} />
    </MenuContext.Provider>
  )
}

function DropdownMenuPortal({
  container,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Portal>) {
  // `usePortalContainer` is undefined everywhere in the app, so this stays
  // document.body; /ds overrides it per specimen. See lib/portal-container.
  const scoped = usePortalContainer()
  return (
    <DropdownMenuPrimitive.Portal
      data-slot="dropdown-menu-portal"
      container={container ?? scoped}
      {...props}
    />
  )
}

function DropdownMenuTrigger({
  ref: forwardedRef,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>) {
  const ref = useAssignRef<HTMLButtonElement>(MenuContext as React.Context<{ current: HTMLButtonElement | null } | null>, forwardedRef)
  // A trigger nested inside `<TooltipTrigger asChild>` arrives here already
  // carrying the TOOLTIP's `data-state`: Slot merges the outer element's props
  // onto this one, and Radix's Trigger spreads incoming props AFTER writing its
  // own `data-state`. So the button reports `closed` for the entire time its
  // menu is open. It is silent — `aria-expanded` is not a name Tooltip writes,
  // so it stays correct and the menu works — but every `data-[state=open]:`
  // class on such a trigger is dead, and so is the shared trailing-action
  // reveal, which keeps a row's cluster up via
  // `:has([data-trailing-actions] [data-state="open"])`. The visible cost: open
  // the "…" menu on a list row, move the pointer onto the menu, and the row
  // loses `:hover` with nothing to hold it — the control you just clicked, its
  // grip and the row's wash all fade out from under the open menu.
  //
  // Eleven call sites nest it that way, so the fix belongs here rather than in
  // the nesting order at each of them. Dropping the inherited value lets
  // Radix's own stand; nothing in the app styles a tooltip's state from its
  // trigger (`data-[state=delayed-open]` is only ever read on TooltipContent).
  const { "data-state": _tooltipState, ...rest } = props as typeof props & {
    "data-state"?: string
  }
  return (
    <DropdownMenuPrimitive.Trigger ref={ref} data-slot="dropdown-menu-trigger" {...rest} />
  )
}

function DropdownMenuSurface({
  className,
  style,
  align = "start",
  sideOffset = 4,
  warmHover = false,
  minWidth,
  ref: forwardedRef,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content> & {
  warmHover?: boolean
  minWidth?: number | string
}) {
  // Hover menus appear at their own Radix anchor. Inheriting a rail preview's
  // rectangle makes bottom-aligned Profile and top-aligned Workspace fly up.
  // warmHover preserves immediate dismissal only; travel belongs to tooltips
  // and destination previews, never interactive dropdown menus.
  const ref = useSharedRef<HTMLDivElement>(useInertBackground(React.useContext(MenuContext)), forwardedRef)
  return (
    <DropdownMenuPrimitive.Content
      ref={ref}
      data-slot="dropdown-menu-content"
      data-warm-hover={warmHover ? "" : undefined}
      data-squircle=""
      sideOffset={sideOffset}
      align={align}
      className={surfaceClass(DROPDOWN_MENU_SURFACE_PREFIX, className)}
      style={menuStyle(style, minWidth)}
      {...props}
    />
  )
}

function DropdownMenuContent(props: React.ComponentProps<typeof DropdownMenuSurface>) {
  return <DropdownMenuPortal><DropdownMenuSurface {...props} /></DropdownMenuPortal>
}

function DropdownMenuGroup({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Group>) {
  return (
    <DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
  )
}

function DropdownMenuItem({
  className,
  inset,
  nowrap = false,
  variant = "default",
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & {
  inset?: boolean
  nowrap?: boolean
  variant?: "default" | "destructive"
}) {
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={rowClass(DROPDOWN_MENU_ITEM_CLASS, nowrap, className)}
      {...props}
    />
  )
}

function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  nowrap = false,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem> & {
  inset?: boolean
  nowrap?: boolean
}) {
  return (
    <DropdownMenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset={inset}
      className={rowClass(DROPDOWN_MENU_CHOICE_ITEM_CLASS, nowrap, className)}
      checked={checked}
      {...props}
    >
      {choiceIndicator("dropdown-menu-checkbox-item-indicator")}
      {children}
    </DropdownMenuPrimitive.CheckboxItem>
  )
}

function DropdownMenuRadioGroup({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>) {
  return (
    <DropdownMenuPrimitive.RadioGroup
      data-slot="dropdown-menu-radio-group"
      {...props}
    />
  )
}

function DropdownMenuRadioItem({
  className,
  children,
  inset,
  nowrap = false,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioItem> & {
  inset?: boolean
  nowrap?: boolean
}) {
  return (
    <DropdownMenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset={inset}
      className={rowClass(DROPDOWN_MENU_CHOICE_ITEM_CLASS, nowrap, className)}
      {...props}
    >
      {choiceIndicator("dropdown-menu-radio-item-indicator")}
      {children}
    </DropdownMenuPrimitive.RadioItem>
  )
}

function DropdownMenuLabel({
  className,
  inset,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Label> & {
  inset?: boolean
}) {
  return (
    <DropdownMenuPrimitive.Label
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={rowClass(DROPDOWN_MENU_LABEL_CLASS, false, className)}
      {...props}
    />
  )
}

function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={rowClass(DROPDOWN_MENU_SEPARATOR_CLASS, false, className)}
      {...props}
    />
  )
}

function DropdownMenuShortcut({
  className,
  shrinkable = false,
  ...props
}: React.ComponentProps<"span"> & {
  shrinkable?: boolean
}) {
  const base = shrinkable ? DROPDOWN_MENU_SHORTCUT_CLASS.replace("shrink-0", "min-w-0 truncate") : DROPDOWN_MENU_SHORTCUT_CLASS
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={rowClass(base, false, className)}
      {...props}
    />
  )
}

// The row a submenu opens from. Radix knows it only by an id that a caller can
// replace, so the submenu gets the element itself.
const SubTriggerContext = React.createContext<React.RefObject<HTMLDivElement | null> | null>(null)

function DropdownMenuSub({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>) {
  const trigger = React.useRef<HTMLDivElement>(null)
  return (
    <SubTriggerContext.Provider value={trigger}>
      <DropdownMenuPrimitive.Sub data-slot="dropdown-menu-sub" {...props} />
    </SubTriggerContext.Provider>
  )
}

function DropdownMenuSubTrigger({
  className,
  inset,
  nowrap = false,
  children,
  ref: forwardedRef,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubTrigger> & {
  inset?: boolean
  nowrap?: boolean
}) {
  const ref = useAssignRef<HTMLDivElement>(SubTriggerContext, forwardedRef)
  return (
    <DropdownMenuPrimitive.SubTrigger
      ref={ref}
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      className={rowClass(DROPDOWN_MENU_SUB_TRIGGER_CLASS, nowrap, className)}
      {...props}
    >
      {children}
      {/* Optically matched, not box-matched. The house chevron spans 18 of the
          24-unit grid (`M8 3 17.004 12 8 21`) where Lucide's stock one spans 12,
          so at the row's 16px action box its single unbroken stroke reads a size
          larger than the enclosed leading glyphs beside it. The inline tier is
          what a trailing affordance is: secondary chrome, not a second action.
          The row's `:not([class*='size-'])` fallback yields to this class. */}
      <ChevronRightIcon className={DROPDOWN_MENU_SUB_TRIGGER_CHEVRON_CLASS} />
    </DropdownMenuPrimitive.SubTrigger>
  )
}

const AVAILABLE_WIDTH = "--radix-dropdown-menu-content-available-width"

function DropdownMenuSubContent({
  className,
  style,
  sideOffset = SUBMENU_SIDE_OFFSET,
  minWidth,
  ref: forwardedRef,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubContent> & {
  minWidth?: number | string
}) {
  // On a phone, or with large text, neither side of the menu has room for a
  // readable submenu. It then overlaps its menu by the missing width.
  const [panel, setPanel] = React.useState<HTMLDivElement | null>(null)
  const [room, setRoom] = React.useState(Infinity)
  const triggerRef = React.useContext(SubTriggerContext)
  React.useLayoutEffect(() => {
    if (!panel) return
    const measure = () => {
      const trigger = triggerRef?.current
      if (!trigger) return
      const { left, right } = trigger.getBoundingClientRect()
      const windowWidth = document.documentElement.clientWidth
      const spaceRight = windowWidth - right
      const limit = panel.style.getPropertyValue(AVAILABLE_WIDTH)
      panel.style.setProperty(AVAILABLE_WIDTH, `${windowWidth}px`)
      const width = Math.min(panel.offsetWidth + 1, windowWidth)
      const min = parseFloat(getComputedStyle(panel).minWidth)
      panel.style.setProperty(AVAILABLE_WIDTH, limit)
      const readable = Math.min(width, min || (minWidth === undefined ? 144 : 0))
      // Radix opens to the reading side, and to the other one when that has room.
      // An overlap counts from the reading side, where the panel then always fits.
      const reading = panel.dir === "rtl" ? left : spaceRight
      setRoom(Math.max(left, spaceRight) - sideOffset >= readable ? Infinity : reading - width)
    }
    measure()
    window.addEventListener("resize", measure)
    // A menu that opens together with its submenu gets its position later, and only then has its row a place.
    const menu = triggerRef?.current?.closest("[data-radix-popper-content-wrapper]")
    const moved = new MutationObserver(measure)
    if (menu) moved.observe(menu, { attributeFilter: ["style"] })
    return () => {
      window.removeEventListener("resize", measure)
      moved.disconnect()
    }
  }, [panel, sideOffset, triggerRef, minWidth])
  const ref = useSharedRef<HTMLDivElement>(setPanel, forwardedRef)
  return (
    <DropdownMenuPrimitive.SubContent
      ref={ref}
      data-slot="dropdown-menu-sub-content"
      sideOffset={Math.min(sideOffset, room)}
      className={surfaceClass(DROPDOWN_MENU_SUB_CONTENT_PREFIX, className)}
      style={menuStyle(style, minWidth)}
      {...props}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}
