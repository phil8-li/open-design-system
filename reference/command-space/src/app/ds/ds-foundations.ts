/** Foundation names and descriptions shared by navigation and page metadata. */
export const DS_FOUNDATION_PAGES = [
  { id: "tokens-color", title: "Color", description: "The app’s shared colors." },
  { id: "tokens-theme", title: "Theme", description: "Try the app’s theme configurator." },
  { id: "tokens-spacing", title: "Spacing", description: "The space within and between elements." },
  { id: "tokens-radius", title: "Radius", description: "Corner shapes for controls and surfaces." },
  { id: "tokens-typography", title: "Typography", description: "Text sizes and styles." },
  { id: "tokens-icons", title: "Icons", description: "The app’s icons and their sizes." },
  { id: "illustrations", title: "Illustrations", description: "The app’s current ink drawings." },
  { id: "tokens-motion", title: "Motion", description: "How elements move and settle." },
  { id: "layout-responsive", title: "Layout & responsive", description: "How the layout adapts to available space." },
] as const

export function dsFoundationPage(id: string) {
  return DS_FOUNDATION_PAGES.find((page) => page.id === id)
}
