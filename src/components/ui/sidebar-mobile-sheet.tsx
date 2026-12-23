"use client"

import * as React from "react"
import { cn } from "../../lib/utils.js"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "./sheet.js"

export type SidebarMobileSheetProps = Omit<React.ComponentProps<"div">, "children"> & {
  open: boolean
  onOpenChange: (open: boolean) => void
  dir?: string
  side: "left" | "right"
  variant: "sidebar" | "floating" | "inset" | "panel"
  width: string
  sheetTitle: string
  sheetDescription: string
  children: React.ReactNode
  renderFloating: (children: React.ReactNode) => React.ReactNode
}

const MOBILE_SHEET_BASE =
  "data-[side=left]:w-[min(var(--sidebar-width),78%)] data-[side=right]:w-[min(var(--sidebar-width),78%)] p-0 text-sidebar-foreground [&>button]:hidden"

export default function SidebarMobileSheet({
  open,
  onOpenChange,
  dir,
  side,
  variant,
  width,
  sheetTitle,
  sheetDescription,
  className,
  style,
  children,
  renderFloating,
  ...props
}: SidebarMobileSheetProps) {
  const baseClass = `${MOBILE_SHEET_BASE} ${
    variant === "floating" ? "bg-transparent" : "bg-sidebar"
  }`
  return (
    <Sheet open={open} onOpenChange={onOpenChange} {...(props as Record<string, unknown>)}>
      <SheetContent
        dir={dir as "ltr" | "rtl" | undefined}
        data-sidebar="sidebar"
        data-slot="sidebar"
        data-mobile="true"
        className={className ? cn(baseClass, className) : baseClass}
        style={
          {
            "--sidebar-width": width,
            ...style,
          } as React.CSSProperties
        }
        side={side}
      >
        <SheetHeader className="sr-only">
          <SheetTitle>{sheetTitle}</SheetTitle>
          <SheetDescription>{sheetDescription}</SheetDescription>
        </SheetHeader>
        {variant === "floating" ? (
          renderFloating(children)
        ) : (
          <div className="flex h-full w-full flex-col">{children}</div>
        )}
      </SheetContent>
    </Sheet>
  )
}
