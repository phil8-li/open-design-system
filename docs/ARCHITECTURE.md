# Architecture

## Source of truth

Start in tokens/tokens.json, src/components/ui, js/warm-hover.js.

The typed JS hover helper accepts windowMs, duration and easing. Its state is scoped to a document or portal. Release on unmount to capture the last displayed position.

## Consumer boundary

Callers choose the portal and user motion preference. Product layout and navigation stay in the consuming app.

## Composition

[Open Icon Library](https://github.com/phil8-li/open-icon-library) — The icon library owns paths. This package owns sizing roles and interaction timing.

Treat the exported contract as the integration point. Keep optional adapters separate from the core. A breaking change needs a migration example and a way to read existing data.
