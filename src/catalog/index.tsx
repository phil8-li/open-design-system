import type { CSSProperties, ReactNode } from "react"

export * from "./search.js"

export function CatalogPageTitle({
  id = "ds-top",
  eyebrow,
  title,
  lede,
  children,
  className = "catalog-page-title",
  titleClassName = "catalog-title",
  titleStyle,
  ledeClassName = "catalog-lede",
}: {
  id?: string
  eyebrow?: ReactNode
  title: ReactNode
  lede?: ReactNode
  children?: ReactNode
  className?: string
  titleClassName?: string
  titleStyle?: CSSProperties
  ledeClassName?: string
}) {
  return (
    <header id={id} className={className}>
      {eyebrow}
      <h1 className={titleClassName} style={titleStyle}>{title}</h1>
      {lede ? <p className={ledeClassName}>{lede}</p> : null}
      {children}
    </header>
  )
}
