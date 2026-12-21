"use client"

import * as React from "react"
import { useDevicePosture } from "../../hooks/use-device-posture.js"
import { LiquidGlassActionButton, LiquidGlassBar, LiquidGlassPill } from "./liquid-glass.js"

type ScrollRef = React.RefObject<HTMLElement | null>

// Compare against the most recent turning point, not the last scroll event.
// With 120 Hz trackpads many consecutive deltas are well below one pixel.
function useScrollState(scrollRef?: ScrollRef, dock?: ScrollRef) {
  const [active, setActive] = React.useState(false)
  const anchor = React.useRef(0)
  const expand = () => {
    anchor.current = scrollRef?.current?.scrollTop ?? window.scrollY
    setActive(false)
  }
  React.useEffect(() => {
    const port = scrollRef?.current
    const target = port ?? window
    function update() {
      const y = Math.max(0, port?.scrollTop ?? window.scrollY)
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
    target.addEventListener("scroll", update, { passive: true })
    return () => target.removeEventListener("scroll", update)
  }, [active, dock, scrollRef])
  return { active, expand }
}

export type MobileChoice = { value: string; label: string; icon?: React.ReactNode }
export type MobileSegmentedControlProps = {
  label: string
  items: readonly MobileChoice[]
  value: string
  onValueChange: (value: string) => void
}

// The lens and buttons share a containing block, so percentages work from
// first paint through a fold, without reading layout or scaling the corners.
function Choices({ items, value, onValueChange, navigation = false }: Omit<MobileSegmentedControlProps, "label"> & {
  navigation?: boolean
}) {
  const index = items.findIndex(item => item.value === value)
  return (
    <div className="ods-mobile-choice">
      {index >= 0 && (
        <span aria-hidden="true" className="lg-lens" style={{
          width: `${100 / items.length}%`,
          transform: `translate3d(calc(${100 * index}% * var(--ods-direction, 1)), 0, 0)`,
        }} />
      )}
      {items.map(({ value, label, icon }, i) => (
        <button key={value} type="button" onClick={() => onValueChange(value)}
          aria-current={navigation && index === i ? "page" : undefined}
          aria-pressed={navigation ? undefined : index === i}>
          {icon && <span aria-hidden="true">{icon}</span>}
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}

export function MobileSegmentedControl({ label, ...choices }: MobileSegmentedControlProps) {
  return (
    <LiquidGlassBar role="group" aria-label={label} className="lg-segmented ods-mobile-segmented">
      <Choices {...choices} />
    </LiquidGlassBar>
  )
}

type Action = { label: string; icon: React.ReactNode; onClick: () => void }
function ActionButton({ label, icon, onClick }: Action) {
  return <LiquidGlassActionButton aria-label={label} onClick={onClick}>{icon}</LiquidGlassActionButton>
}

export type FloatingTabBarProps = MobileSegmentedControlProps & {
  companion?: Action
  scrollRef?: ScrollRef
  pane?: "left" | "right"
}

export function FloatingTabBar({ label, companion, scrollRef, pane = "right", ...choices }: FloatingTabBarProps) {
  const dock = React.useRef<HTMLElement>(null)
  const { active, expand } = useScrollState(scrollRef, dock)
  const current = choices.items.find(item => item.value === choices.value)
  const minimized = active && !!current
  const posture = useDevicePosture()
  return (
    <nav ref={dock} aria-label={label} className="ods-mobile-dock" data-minimized={minimized}
      data-pane={posture === "duo-open" ? pane : undefined} data-cover={posture === "duo-closed"}>
      <LiquidGlassBar>
        {minimized ? (
          <button type="button" aria-label={`Expand ${label}: ${current.label}`} onClick={expand}>
            {current.icon}{current.label}
          </button>
        ) : <Choices {...choices} navigation />}
      </LiquidGlassBar>
      {companion && <ActionButton {...companion} />}
    </nav>
  )
}

export type MobileNavHeaderProps = {
  title: string
  back?: Action
  trailing?: Action
  scrollRef?: ScrollRef
}

export function MobileNavHeader({ title, back, trailing, scrollRef }: MobileNavHeaderProps) {
  const { active } = useScrollState(scrollRef)
  const cover = useDevicePosture() === "duo-closed"
  return (
    <>
      <header className="ods-mobile-header" data-compact={active}>
        {back && <ActionButton {...back} />}
        <LiquidGlassPill aria-hidden="true">{title}</LiquidGlassPill>
        {trailing && <ActionButton {...trailing} />}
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
