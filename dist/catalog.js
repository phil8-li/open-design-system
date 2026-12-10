// src/catalog/index.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var catalogLayout = { navigationWidth: 264, railWidth: 56, readingWidth: 1440 };
var catalogComponentPanes = [
  { pane: "design", label: "Design" },
  { pane: "code", label: "Code" },
  { pane: "a11y", label: "Accessibility" }
];
var catalogHome = {
  title: "Components & tokens",
  library: { id: "ds-components", title: "Component library", description: "Find a component, compare its states, then check its usage and implementation." },
  updates: { id: "ds-updates", title: "Updates" },
  start: { id: "ds-start-here", title: "Start here" },
  reading: { id: "ds-how-to-read-a-component-page", title: "How to read a component page" },
  foundations: { id: "ds-foundations-index", title: "Foundations" }
};
function catalogIntroduction(components, groups) {
  return `Explore ${components} components across ${groups} groups. Compare their styles and states, and see where each is used. Some states need a check in the app.`;
}
function searchCatalog(catalog, query) {
  const normalized = query.toLowerCase().trim();
  if (!normalized) return [];
  const words = normalized.split(/\s+/);
  const isExact = (entry) => Number(entry.label.toLowerCase() === normalized);
  return catalog.filter((entry) => words.every((word) => entry.search.includes(word))).sort((a, b) => isExact(b) - isExact(a));
}
function CatalogPageTitle({
  id = "ds-top",
  eyebrow,
  title,
  lede,
  children,
  className = "catalog-page-title",
  titleClassName = "catalog-title",
  titleStyle,
  ledeClassName = "catalog-lede"
}) {
  return /* @__PURE__ */ jsxs("header", { id, className, children: [
    eyebrow,
    /* @__PURE__ */ jsx("h1", { className: titleClassName, style: titleStyle, children: title }),
    lede ? /* @__PURE__ */ jsx("p", { className: ledeClassName, children: lede }) : null,
    children
  ] });
}
export {
  CatalogPageTitle,
  catalogComponentPanes,
  catalogHome,
  catalogIntroduction,
  catalogLayout,
  searchCatalog
};
