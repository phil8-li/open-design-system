# Roadmap

Wishes, in order. No dates, and no promise.

1. **Real assistive technology and real devices.** See the first point in [Handoff](HANDOFF.md#open-work).
2. **A smaller first load for all components.** Motion is a large part of the JavaScript, mostly for drag in `BrowserTabStrip`. To load that strip late, its server render must change, and a test fixes that today.
3. **Item shapes in the registry**, so that `validateTree` can check what is inside `items`.
4. **Long lists.** No list draws only the rows in view.
5. **A package on the npm registry**, so that an install gets only the package files.

An idea needs two real uses before it becomes work. See [AGENTS.md](../AGENTS.md#add-a-feature).
