import { useCallback, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { Ellipsis } from "@phil8-li/open-icon-library/react"
import {
  Button,
  Cell,
  CellText,
  CellTrailing,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@phil8-li/open-design-system/react"
import { ListState, type ListStateText } from "../shared/list-state.tsx"
import { count } from "../shared/synthetic.ts"
import { useActiveRow, useKeptFocus, useListWindow, type HostState } from "../shared/use-list-window.ts"
import "../shared/list.css"

export type CatalogItem = Readonly<{ id: string; label: string; detail: string; favorite: boolean }>
export type CatalogAction = "favorite" | "top" | "delete"

const STATE_TEXT: ListStateText = {
  loading: { title: "Loading the catalog", next: "The items appear here when they arrive" },
  empty: { title: "No items yet", next: "Add an item and it will appear here" },
  inaccessible: { title: "This catalog is private", next: "Ask its owner to share it with you" },
}

const SORTS = { host: "As added", label: "By name" }
type Sort = keyof typeof SORTS

type LongCatalogProps = {
  /** Every item, in the order of the host. */
  items: readonly CatalogItem[]
  status: HostState
  query: string
  onQueryChange: (query: string) => void
  onAction: (action: CatalogAction, id: string) => void
  windowed?: boolean
  children?: ReactNode
}

export function LongCatalog({ items, status, query, onQueryChange, onAction, windowed, children }: LongCatalogProps) {
  const [sort, setSort] = useState<Sort>("host")
  const [active, setActive] = useState<string | null>(null)
  const [menu, setMenu] = useState<{ item: CatalogItem; open: boolean; x: number; y: number } | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const view = useRef<HTMLDivElement | null>(null)

  const byId = useMemo(() => new Map(items.map(item => [item.id, item])), [items])
  const ids = useMemo(() => {
    const words = query.trim().toLowerCase()
    const shown = words ? items.filter(({ label, detail }) => `${label} ${detail}`.toLowerCase().includes(words)) : [...items]
    if (sort === "label") shown.sort((a, b) => a.label.localeCompare(b.label))
    return shown.map(item => item.id)
  }, [items, query, sort])

  const ready = status === "ready"
  // One menu for the list, and it knows its item by id. A filter that hides the row leaves the
  // menu open. It closes only when the item is really gone.
  const target = menu ? byId.get(menu.item.id) : undefined
  if (menu?.open && !(target && ready)) setMenu({ ...menu, open: false })
  const menuItem = target ?? menu?.item

  const current = useActiveRow(active, ids)
  const keep = [current, menu?.open ? menu.item.id : null].filter(id => id !== null)
  const { rows, total, first, viewRef, rowRef, node, reveal, page } = useListWindow({ ids, estimate: 64, keep, prefer: active, windowed })
  // One tab stop for the list: the active row, or the first one in view.
  const seat = current ?? first

  const focusTarget = () => (ready ? (node(current) ?? view.current) : panel.current)
  // The menu calls this after it left the page, when the list can already be another one.
  const returnFocus = useRef(() => {})
  returnFocus.current = () => {
    focusTarget()?.focus({ preventScroll: true })
    if (current) reveal(current)
  }
  const keptFocus = useKeptFocus(focusTarget)
  const setView = useCallback((element: HTMLDivElement | null) => {
    view.current = element
    return viewRef(element)
  }, [viewRef])

  const go = (id: string) => {
    setActive(id)
    reveal(id)
  }
  const openMenu = (id: string, x: number, y: number) => {
    setActive(id)
    setMenu({ item: byId.get(id)!, open: true, x, y })
  }
  const openAtButton = (id: string) => {
    const button = node(id)?.querySelector("button")
    if (!button) return
    const box = button.getBoundingClientRect()
    openMenu(id, getComputedStyle(button).direction === "rtl" ? box.left : box.right, box.bottom)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !seat) return
    const place = ids.indexOf(seat)
    const next = {
      ArrowDown: () => ids[place + 1],
      ArrowUp: () => ids[place - 1],
      Home: () => ids[0],
      End: () => ids.at(-1),
      PageDown: () => page(seat, 1),
      PageUp: () => page(seat, -1),
    }[event.key]
    if (next) {
      event.preventDefault()
      const id = next()
      if (id) go(id)
    } else if (event.key === "Enter" && event.target === node(seat)) {
      event.preventDefault()
      openAtButton(seat)
    }
  }
  const onContextMenu = (event: MouseEvent<HTMLElement>, id: string) => {
    event.preventDefault()
    openMenu(id, event.clientX, event.clientY)
  }

  return (
    <div className="list-app">
      <h1 id="catalog-title">Catalog</h1>
      <div className="list-tools">
        <Input aria-label="Filter items" placeholder="Name or detail" value={query} onChange={event => onQueryChange(event.target.value)} style={{ flex: "1 1 10rem", width: "auto" }} />
        <Sheet>
          <SheetTrigger asChild><Button variant="outline">Display options</Button></SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Display options</SheetTitle>
              <SheetDescription>They change this view only</SheetDescription>
            </SheetHeader>
            <div style={{ paddingInline: "1.5rem" }}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="outline">Order: {SORTS[sort]}</Button></DropdownMenuTrigger>
                <DropdownMenuContent aria-label="Order">
                  <DropdownMenuRadioGroup value={sort} onValueChange={value => setSort(value as Sort)}>
                    {Object.entries(SORTS).map(([value, label]) => <DropdownMenuRadioItem key={value} value={value}>{label}</DropdownMenuRadioItem>)}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </SheetContent>
        </Sheet>
      </div>
      {children}
      <p className="list-summary" role="status">{ready ? `${count(ids.length)} of ${count(items.length)} items` : STATE_TEXT[status].title}</p>
      <div className="list-frame" {...keptFocus}>
        {!ready ? <ListState ref={panel} status={status} text={STATE_TEXT} /> : (
          <div ref={setView} className="list-view" tabIndex={-1} onKeyDown={onKeyDown}>
            {ids.length ? null : <p className="list-none">No item has these words. Change the filter to see more</p>}
            <div className="list-rows" role="list" aria-labelledby="catalog-title" style={{ height: total }}>
              {rows.map(({ id, index, start }) => {
                const item = byId.get(id)!
                return (
                  <div
                    key={id}
                    ref={rowRef}
                    data-row={id}
                    className="list-row"
                    role="listitem"
                    aria-setsize={ids.length}
                    aria-posinset={index + 1}
                    tabIndex={id === seat ? 0 : -1}
                    style={{ top: start }}
                    onPointerDown={() => setActive(id)}
                    // The neighbor that stands in for a missing row gets the focus too. That is not a move.
                    onFocus={() => { if (id !== current) setActive(id) }}
                    onContextMenu={event => onContextMenu(event, id)}
                  >
                    <Cell cellSize="52" className="list-cell">
                      <CellText as="div">
                        <p className="list-title">{item.label}{item.favorite ? " · Favorite" : ""}</p>
                        {item.detail ? <p className="list-detail">{item.detail}</p> : null}
                      </CellText>
                      <CellTrailing>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Actions for ${item.label}`}
                          aria-haspopup="menu"
                          aria-expanded={Boolean(menu?.open && menu.item.id === id)}
                          tabIndex={id === seat ? 0 : -1}
                          onClick={() => openAtButton(id)}
                        >
                          <Ellipsis aria-hidden="true" />
                        </Button>
                      </CellTrailing>
                    </Cell>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
      {/* Outside of the rows, so that it outlives the row that opened it. */}
      {menu && menuItem ? (
        <DropdownMenu open={menu.open} onOpenChange={open => setMenu({ ...menu, open })}>
          {createPortal(
            <DropdownMenuTrigger asChild>
              <span aria-hidden="true" tabIndex={-1} style={{ position: "fixed", left: menu.x, top: menu.y, width: 0, height: 0, pointerEvents: "none" }} />
            </DropdownMenuTrigger>,
            document.body,
          )}
          <DropdownMenuContent
            aria-label={`Actions for ${menuItem.label}`}
            data-menu-row={menuItem.id}
            align="end"
            onCloseAutoFocus={event => {
              event.preventDefault()
              returnFocus.current()
            }}
          >
            <DropdownMenuLabel>{menuItem.label}</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => onAction("favorite", menuItem.id)}>{menuItem.favorite ? "Remove from favorites" : "Add to favorites"}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onAction("top", menuItem.id)}>Move to top</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => onAction("delete", menuItem.id)}>Delete item</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  )
}
