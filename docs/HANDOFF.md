# Open Design System handoff

The typed JS hover helper accepts windowMs, duration and easing. Its state is scoped to a document or portal. Release on unmount to capture the last displayed position.

## Start here

Read [requirements](REQUIREMENTS.md) and [architecture](ARCHITECTURE.md). Exercise `mountWarmHover(node, scope, family, reduced, motion)` before changing the implementation.

A keyboard or pointer user moves between neighboring controls. Nearby tooltips travel once and reduced-motion users see no animation.

## Next change

Test scoped hover timing, focus restoration, system appearance and deterministic token generation. Confirm CSS and font loading in a clean consumer.

See [the roadmap](ROADMAP.md) and [verification steps](TESTING.md). Record the commit, operating system, exact command and any unverified case when handing work to the next maintainer. Pass only public, reproducible examples between projects.

## Related library

[Open Icon Library](https://github.com/phil8-li/open-icon-library) — The icon library owns paths. This package owns sizing roles and interaction timing.

### Swift foundations

Run `npm run build:swift` after editing `tokens/tokens.json`. Add the shipped `tokens/DesignTokens.swift` to a Swift target. Use `DesignTokens.motion.durationS.reveal` for seconds or `DesignTokens.spacing.scale.x2xl` for a source dimension. Hyphenated keys become camel case and numeric keys gain an x prefix. Color roles such as `DesignTokens.color.textIconPrimary.dark` retain CSS expressions. The host supplies color conversion, platform scaling and accessibility preferences.
