"use client"

import * as React from "react"
import { useDevicePosture } from "../../hooks/use-device-posture.js"
import { LiquidGlassActionButton, GlassBar, LiquidGlassPill } from "./liquid-glass-base.js"
import { useMobileHost } from "./host.js"
import { useMobileViewport } from "./viewport.js"

type ScrollRef = React.RefObject<HTMLElement | null>

// Compare against the most recent turning point, not the last scroll event.
// With 120 Hz trackpads many consecutive deltas are well below one pixel.
function useScrollState(scrollRef?: ScrollRef, dock?: ScrollRef) {
  const [active, setActive] = React.useState(false)
  const anchor = React.useRef(0)
  const scrollTop = () => scrollRef?.current?.scrollTop ?? window.scrollY
  const expand = () => {
    anchor.current = scrollTop()
    setActive(false)
  }
  React.useEffect(() => {
    const target = scrollRef?.current ?? window
    function update() {
      const y = Math.max(0, scrollTop())
      if (!dock) {
        setActive(y >= 36)
        return
      }
      const delta = y - anchor.current
      if (y <= 0 || delta <= -16 || delta > 40) {
        // Don't unmount a keyboard user's focused tab or expand button.
        if (dock.current?.querySelector(":focus-visible")) return
        setActive(y > 0 && delta > 40)
        anchor.current = y
      } else {
        anchor.current = active ? Math.max(anchor.current, y) : Math.min(anchor.current, y)
      }
    }
    update()
    target.addEventListener("scroll", update)
    return () => target.removeEventListener("scroll", update)
  }, [active, dock, scrollRef])
  return { active, expand }
}

export type MobileChoice = { value: string; label: string; icon?: React.ReactNode; disabled?: boolean }
export type MobileSegmentedControlProps = {
  label: string
  items: readonly MobileChoice[]
  value: string
  onValueChange: (value: string) => void
  error?: string
  status?: string
}

// The lens and buttons share a containing block, so percentages work from
// first paint through a fold, without reading layout or scaling the corners.
function Choices({ items, value, onValueChange, error, status, navigation }: Omit<MobileSegmentedControlProps, "label" | "items"> & {
  items: readonly (Omit<MobileChoice, "label"> & { label: React.ReactNode })[]
  navigation?: boolean
}) {
  items = items.filter(({ label }) => typeof label !== "string" || label.trim())
  const index = items.findIndex(item => item.value === value)
  const seen = new Set<string>()
  function navigate(event: React.KeyboardEvent<HTMLButtonElement>) {
    const { currentTarget, key } = event
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return
    event.preventDefault()
    const buttons = [...currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>("button:enabled")]
    const step = (key === "ArrowRight") !== (getComputedStyle(currentTarget.parentElement!).direction === "rtl") ? 1 : -1
    const next = key === "Home" ? 0 : key === "End" ? buttons.length - 1
      : (buttons.indexOf(currentTarget) + step + buttons.length) % buttons.length
    buttons[next].focus()
    if (buttons[next] !== currentTarget) buttons[next].click()
  }
  return (
    <div className="ods-mobile-choice">
      {index >= 0 && (
        <span aria-hidden="true" className="lg-lens" style={{
          width: `${100 / items.length}%`,
          transform: `translate3d(calc(${100 * index}% * var(--ods-direction, 1)), 0, 0)`,
        }} />
      )}
      {items.map(({ value, label, icon, disabled }, i) => {
        // Keep focus on the first occurrence across reorder. A repeated key can leave orphan buttons.
        const key = seen.has(value) ? i : `v:${value}`
        seen.add(value)
        return <button key={key} type="button" disabled={disabled} onKeyDown={navigate} onClick={() => onValueChange(value)}
          aria-current={navigation && index === i ? "page" : undefined}
          aria-pressed={navigation ? undefined : index === i}>
          {icon && <span aria-hidden="true">{icon}</span>}
          <span>{label}</span>
        </button>
      })}
      <span className="ods-sr-only" aria-live="polite">{status && <span role="status">{status}</span>}</span>
      <span className="ods-sr-only" aria-live="assertive">{error && <span role="alert">{error}</span>}</span>
    </div>
  )
}

export function MobileSegmentedControl({ label, ...choices }: MobileSegmentedControlProps) {
  return (
    <GlassBar role="group" aria-label={label} className="lg-segmented ods-mobile-segmented">
      <Choices {...choices} />
    </GlassBar>
  )
}

type Action = { label: string; icon: React.ReactNode; onClick: () => void }
function actionButton(action?: Action) {
  return action?.label?.trim() && <LiquidGlassActionButton aria-label={action.label} onClick={action.onClick}>{action.icon}</LiquidGlassActionButton>
}

export type FloatingTabBarProps = MobileSegmentedControlProps & {
  companion?: Action
  hideOnKeyboard?: boolean
  scrollRef?: ScrollRef
  pane?: "left" | "right"
}

export function FloatingTabBar(props: FloatingTabBarProps) {
  return useMobileHost().tabBar === "native" ? <></> : <WebTabBar {...props} />
}

function WebTabBar({ label, companion, scrollRef, pane = "right", hideOnKeyboard = true, ...choices }: FloatingTabBarProps) {
  const { isKeyboardOpen } = useMobileViewport()
  const dock = React.useRef<HTMLElement>(null)
  const restoreExpandFocus = React.useRef(false)
  const { active, expand } = useScrollState(scrollRef, dock)
  const current = choices.items.find(item => item.value === choices.value)
  const minimized = active && !!current && choices.items.some(item => !item.disabled)
  const posture = useDevicePosture()
  React.useLayoutEffect(() => {
    if (active && !minimized) expand()
    if (minimized || !restoreExpandFocus.current) return
    restoreExpandFocus.current = false
    const target = dock.current?.querySelector<HTMLButtonElement>('[aria-current]:enabled')
      ?? dock.current?.querySelector<HTMLButtonElement>("button:enabled")
    target?.focus({ preventScroll: true })
  }, [active, minimized])
  return (
    <nav ref={dock} aria-label={label} className="ods-mobile-dock" data-minimized={minimized}
      data-keyboard-open={isKeyboardOpen} hidden={hideOnKeyboard && isKeyboardOpen}
      data-pane={posture === "duo-open" ? pane : undefined} data-cover={posture === "duo-closed"}>
      <GlassBar>
        {minimized ? (
          <button type="button" aria-label={`Expand ${label}: ${current.label}`} onClick={event => {
            restoreExpandFocus.current = event.currentTarget.matches(":focus")
            expand()
          }}>
            <span aria-hidden="true">{current.icon}</span><span>{current.label}</span>
          </button>
        ) : <Choices {...choices} navigation />}
      </GlassBar>
      {actionButton(companion)}
    </nav>
  )
}

export type MobileDockItem = Omit<MobileChoice, "icon"> & {
  icon: NonNullable<React.ReactNode>
  /** Omit for a stationary custom mark. */
  motion?: "home" | "bell" | "chat" | "board"
  /** Localized description for the unread dot. */
  unread?: string
}

export type MobileTabDockProps = Omit<FloatingTabBarProps, "companion" | "items"> & {
  items: readonly MobileDockItem[]
  inputBar?: React.ReactNode
  detail?: boolean
}

// This variant keeps the entire row mounted on scroll. Keep it tree-shakable
// for screens that only need the single-button collapse of FloatingTabBar.
export function MobileTabDock(props: MobileTabDockProps) {
  if (useMobileHost().tabBar === "native") return <></>
  const items = props.items.filter(item => item.label?.trim())
  const icons = items.length >= 3 && items.length <= 5 && items.every(item => item.icon != null)
  if (!icons && !props.inputBar) {
    const { inputBar, detail, ...tabs } = props
    return detail ? <></> : <FloatingTabBar {...tabs} items={items} />
  }
  return <WebDock {...props} items={items} icons={icons} />
}

function WebDock({ label, items, icons, scrollRef, inputBar, detail, hideOnKeyboard = !inputBar,
  pane = "right", ...choices }: MobileTabDockProps & { icons: boolean }) {
  const { isKeyboardOpen } = useMobileViewport()
  const dock = React.useRef<HTMLDivElement>(null)
  const { active, expand } = useScrollState(scrollRef, dock)
  const posture = useDevicePosture()
  const previous = React.useRef(choices.value)
  const [animated, setAnimated] = React.useState<string>()
  React.useLayoutEffect(() => {
    setAnimated(!detail && previous.current !== choices.value ? choices.value : undefined)
    previous.current = choices.value
  }, [choices.value, detail])
  React.useLayoutEffect(() => {
    if (detail && active) expand()
  }, [detail, active])

  const destinations = !icons ? items : items.map(({ motion, icon, unread, label, ...item }) => ({
    ...item,
    icon: <span className="ods-dock-icon" data-unread={unread || undefined}>
      <span data-motion={animated === item.value ? motion : undefined}>{icon}</span>
    </span>,
    label: <span className="ods-sr-only">{label}{unread && `, ${unread}`}</span>,
  }))
  return (
    <div ref={dock} className={icons ? "ods-mobile-dock ods-icon-dock" : "ods-mobile-dock ods-labeled-dock"} data-scaled={icons && !detail && active}
      data-pane={posture === "duo-open" ? pane : undefined} hidden={(detail && !inputBar) || (hideOnKeyboard && isKeyboardOpen)}>
      {inputBar && <div className="ods-input-bar">{inputBar}</div>}
      {!detail && items.length > 0 && <GlassBar role="navigation" aria-label={label}>
        <Choices {...choices} items={destinations} navigation />
      </GlassBar>}
    </div>
  )
}

export type MobileNavHeaderProps = {
  title: string
  back?: Action
  trailing?: Action
  inlineHeading?: boolean
  scrollRef?: ScrollRef
}

export function MobileNavHeader(props: MobileNavHeaderProps) {
  const { header, back, onTitleChange, onBackAction } = useMobileHost()
  const { title, inlineHeading } = props
  const notify = React.useRef(onTitleChange)
  React.useEffect(() => { notify.current = onTitleChange })
  React.useEffect(() => { notify.current?.(title) }, [title, header])
  const action = back === "web" && props.back
    ? { ...props.back, onClick: onBackAction ?? props.back.onClick } : undefined
  if (header === "native") {
    return <>
      {actionButton(action)}
      <h1 className={inlineHeading ? "ods-mobile-title" : "ods-sr-only"}>{title}</h1>
    </>
  }
  return <WebHeader {...props} back={action} />
}

function WebHeader({ title, back, trailing, scrollRef }: MobileNavHeaderProps) {
  const { active } = useScrollState(scrollRef)
  const cover = useDevicePosture() === "duo-closed"
  return (
    <>
      <header className="ods-mobile-header" data-compact={active}>
        {actionButton(back)}
        <LiquidGlassPill aria-hidden="true">{title}</LiquidGlassPill>
        {actionButton(trailing)}
      </header>
      <h1 className="ods-mobile-title" data-cover={cover}>{title}</h1>
    </>
  )
}

export type DuoSplitViewProps = {
  master: React.ReactNode
  children: React.ReactNode
  compactPane?: "master" | "detail"
  masterRef?: React.Ref<HTMLDivElement>
  detailRef?: React.Ref<HTMLDivElement>
}

export function DuoSplitView({ master, children, compactPane = "detail", masterRef, detailRef }: DuoSplitViewProps) {
  const open = useDevicePosture() === "duo-open"
  return (
    <div className="duo-split ods-duo" data-open={open}>
      <div ref={masterRef} hidden={!open && compactPane !== "master"}>{master}</div>
      <div ref={detailRef} hidden={!open && compactPane !== "detail"}>{children}</div>
    </div>
  )
}
