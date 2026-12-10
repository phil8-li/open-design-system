import { createElement } from "react"
import { hydrateRoot } from "react-dom/client"
import { Specimen } from "./specimens.mjs"

const mount = document.querySelector("[data-react-specimen]")
if (mount) hydrateRoot(mount, createElement(Specimen, { name: mount.dataset.reactSpecimen }))
