import { createElement as h, useState } from "react"
import { InvitePersonIcon } from "@phil8-li/open-icon-library/react"
import { hydrateRoot } from "react-dom/client"
import { AppMotionProvider, Button, ChoiceCard } from "../../dist/react.js"

const lunch = {
  question: "What should we order?",
  options: [
    { label: "Rice bowls", reason: "Everyone can choose their own toppings." },
    { label: "Sandwiches", reason: "Easy to take to the park." },
    { label: "Soup and bread" },
  ],
  recommended: 0,
}
const moving = {
  variant: "review", question: "Packing list",
  review: "Wrap the dishes in towels. Label the box “Kitchen” and keep it upright.",
}

function Task({ title, card, initial, tool }) {
  const [open, setOpen] = useState(true)
  const [state, setState] = useState(initial)
  const [message, setMessage] = useState()
  async function respond(action) {
    if (action.type === "copy") {
      try {
        await navigator.clipboard.writeText(card.review)
        setMessage("Copied")
      } catch {
        setMessage("Couldn’t copy. Select the text and copy it manually.")
      }
      return
    }
    setState("submitting")
    await new Promise(resolve => setTimeout(resolve, 800))
    setMessage(action.type === "choose" ? card.options[action.index].label :
      action.type === "other" ? action.text : action.type === "accept" ? "Accepted" : "Sent back")
    setState("settled")
  }
  return h("div", { className: "ui-task text-body" },
    h("label", null, h("input", { type: "checkbox" }), title),
    tool && h(Button, { type: "button", size: "icon-xl", variant: "ghost", "aria-label": card.question,
      "aria-expanded": open, onClick: () => setOpen(!open) }, h(InvitePersonIcon, { "aria-hidden": true })),
    open && h("div", { className: "ui-task-card" }, h(ChoiceCard, { ...card, state, message, onAction: respond })))
}

export function Choices() {
  const [initial, setInitial] = useState("asking")
  const [reset, setReset] = useState(0)
  return h("div", { className: "w-full min-w-0" },
    h("div", { className: "flex flex-wrap items-center gap-2" },
      h("label", null, "Starting state ", h("select", {
        value: initial, onChange: event => setInitial(event.target.value),
        className: "rounded-lg border border-border bg-background p-2",
      }, ["asking", "submitting", "settled", "failed"].map(name =>
        h("option", { key: name, value: name }, name[0].toUpperCase() + name.slice(1))))),
      h(Button, { type: "button", variant: "quiet", onClick: () => setReset(reset + 1) }, "Reset")),
    h("div", { key: initial + reset },
      h(Task, { title: "Order team lunch", card: lunch, initial, tool: true }),
      h(Task, { title: "Pack the kitchen", card: moving, initial })))
}

export default function ChoiceSpecimen() {
  return h(AppMotionProvider, null, h(Choices))
}

export function hydrate(mount) {
  return hydrateRoot(mount, h(ChoiceSpecimen))
}
