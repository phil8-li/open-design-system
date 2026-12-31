# Roadmap

Wishes, in order. No dates, and no promise.

1. **Real assistive technology and real devices.** See the first point in [Handoff](HANDOFF.md#open-work).
2. **A smaller first load for all components.** `motion/react` is a large part of the desktop JavaScript (imported by `sidebar`, `tab-strip-core`, `tab-opening-motion`, `motion-preferences`, `panel-glyph`, and `use-press-drag-controls`; `BrowserTabStrip` drag no longer imports `motion`). Loading `BrowserTabStrip` lazily still requires changing its synchronous server render, which a test fixes today.
3. **Polymorphic item shapes in the registry.** `validateTree` already checks declared `fields` inside `items` for `FloatingTabBar`, `MobileSegmentedControl`, `MobileTabDock`, and `TabStrip`; only polymorphic or host-typed list props (such as `ProposalBlock` mixed-shape parts and `LargeList` host items) remain.
4. **A package on the npm registry**, so that an install gets only the package files.

An idea needs two real uses before it becomes work. See [AGENTS.md](../AGENTS.md#add-a-feature).
