# Verification

Run from the repository root with Node 24. Use a virtual environment for Python. Apple builds require Xcode and XcodeGen. See [setup instructions](../README.md) for additional prerequisites.

```sh
npm ci
npm run typecheck
node --test test/hover-motion.test.mjs
npm test
npm run build:react
npm run build:css
npm run build:swift
swiftc -typecheck tokens/DesignTokens.swift
```

## Acceptance scenario

A keyboard or pointer user moves between neighboring controls. Nearby tooltips travel once and reduced-motion users see no animation.

Test scoped hover timing, focus restoration, system appearance and deterministic token generation. Confirm CSS and font loading in a clean consumer.

## Distribution check

Run `npm pack --dry-run`, inspect the file list, then install the actual archive outside this checkout. Check `mountWarmHover(node, scope, family, reduced, motion)` through the public export. Verify the example without parent dependencies. Record skips separately from successful checks. For repositories with tracked dist output compare a fresh build to the checked-in files.
