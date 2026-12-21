// Tiny React-free dispatcher. Static specimens never load this file; each interactive specimen is
// one standalone bundle (React + ReactDOM + only its own components) that hydrates itself.
//
// Why not esbuild code splitting: splitting cannot tree-shake through re-export barrels
// (dist/react.js, motion/react, radix-ui), so every specimen would share one chunk holding every
// component. scripts/build-ds.mjs bundles each loader target separately and rewrites these
// specifiers to the hashed `/catalog/chunks/<slug>-<hash>.js` files.
const loaders = {
  "ui/collapsible": () => import("./specimens/ui-collapsible.mjs"),
  "ui/sheet": () => import("./specimens/ui-sheet.mjs"),
  "ui/tooltip": () => import("./specimens/ui-tooltip.mjs"),
  "ui/dropdown-menu": () => import("./specimens/ui-dropdown-menu.mjs"),
  "ui/tab-strip": () => import("./specimens/ui-tab-strip.mjs"),
  "left-panel/a1-collapse-state": () => import("./specimens/left-panel-a1-collapse-state.mjs"),
}

const mount = document.querySelector("[data-react-specimen]")
const name = mount?.dataset.reactSpecimen
if (name && Object.hasOwn(loaders, name)) (await loaders[name]()).hydrate(mount)
