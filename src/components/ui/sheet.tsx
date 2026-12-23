"use client"

import * as React from "react"
import { Dialog as SheetPrimitive } from "radix-ui"

import { cn } from "../../lib/utils.js"
import { usePortalContainer } from "../../lib/portal-container.js"
import { Button } from "./button.js"
import { XIcon } from "@phil8-li/open-icon-library/react"

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  container,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  // Undefined in the app, so this stays document.body; /ds overrides it per
  // specimen. See lib/portal-container.
  const scoped = usePortalContainer()
  return (
    <SheetPrimitive.Portal data-slot="sheet-portal" container={container ?? scoped} {...props} />
  )
}

const SHEET_OVERLAY_CLASS =
  "fixed inset-0 z-[120] bg-[var(--workspace-overlay-scrim)] duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:duration-0"
const SHEET_CONTENT_DRAWER_CLASS =
  "group/sheet fixed z-[130] flex flex-col overflow-hidden border-border/55 bg-popover bg-clip-padding text-sm text-popover-foreground shadow-[var(--elev-modal)] transition duration-200 ease-[var(--ease-emphasized)] data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:rounded-t-[var(--radius-xl)] data-[side=bottom]:border-t data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:rounded-r-[var(--radius-xl)] data-[side=left]:border-r data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:rounded-l-[var(--radius-xl)] data-[side=right]:border-l data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:rounded-b-[var(--radius-xl)] data-[side=top]:border-b data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[side=bottom]:data-[state=open]:slide-in-from-bottom-8 data-[side=left]:data-[state=open]:slide-in-from-left-8 data-[side=right]:data-[state=open]:slide-in-from-right-8 data-[side=top]:data-[state=open]:slide-in-from-top-8 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[side=bottom]:data-[state=closed]:slide-out-to-bottom-8 data-[side=left]:data-[state=closed]:slide-out-to-left-8 data-[side=right]:data-[state=closed]:slide-out-to-right-8 data-[side=top]:data-[state=closed]:slide-out-to-top-8 motion-reduce:duration-0"
const SHEET_CONTENT_PAGE_OVERRIDE =
  "data-[side=right]:rounded-none data-[side=right]:border-0"
let sheetContentPageClass: string | undefined
const SHEET_HEADER_CLASS =
  "flex flex-col gap-1.5 p-6 group-data-[presentation=page]/sheet:pl-16"
const SHEET_FOOTER_CLASS = "mt-auto flex flex-col gap-2 p-6"
const SHEET_TITLE_CLASS = "font-heading text-base font-medium text-foreground"
const SHEET_DESCRIPTION_CLASS = "text-sm text-muted-foreground"

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      data-native-scrim=""
      className={className ? cn(SHEET_OVERLAY_CLASS, className) : SHEET_OVERLAY_CLASS}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  closeLabel = "Close",
  presentation = "drawer",
  style,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
  /** Accessible name of the close button. */
  closeLabel?: string
  /** Full-page detail navigation on compact screens; default preserves drawer geometry. */
  presentation?: "drawer" | "page"
}) {
  const baseClass =
    presentation === "page"
      ? (sheetContentPageClass ??= cn(SHEET_CONTENT_DRAWER_CLASS, SHEET_CONTENT_PAGE_OVERRIDE))
      : SHEET_CONTENT_DRAWER_CLASS
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        data-presentation={presentation}
        data-squircle=""
        className={className ? cn(baseClass, className) : baseClass}
        style={{ ...style, ...(presentation === "page" ? {
          top: "var(--mobile-native-content-top, var(--mobile-viewport-top, 0px))",
          left: "var(--mobile-viewport-left, 0px)",
          width: "var(--mobile-viewport-width, 100%)",
          maxWidth: "none",
          height: "var(--mobile-native-content-height, var(--mobile-viewport-height, 100dvh))",
          paddingTop: "var(--mobile-safe-area-top, env(safe-area-inset-top))",
          paddingBottom: "var(--mobile-safe-area-bottom, env(safe-area-inset-bottom))",
        } : {}) }}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close data-slot="sheet-close" asChild>
            <Button
              variant="ghost"
              className="absolute top-4 right-4"
              size="icon-sm"
            >
              <XIcon />
              <span className="sr-only">{closeLabel}</span>
            </Button>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={className ? cn(SHEET_HEADER_CLASS, className) : SHEET_HEADER_CLASS}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={className ? cn(SHEET_FOOTER_CLASS, className) : SHEET_FOOTER_CLASS}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={className ? cn(SHEET_TITLE_CLASS, className) : SHEET_TITLE_CLASS}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={className ? cn(SHEET_DESCRIPTION_CLASS, className) : SHEET_DESCRIPTION_CLASS}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
