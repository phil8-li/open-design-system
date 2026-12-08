# Maintenance

The asset repositories release independently. When this repository adopts an asset release, update its immutable commit URL in `package.json` and refresh `package-lock.json` with `npm install`. The preview reads these assets from installed packages and creates only ignored local files.

The React entry and portable primitive subpaths ship generated declarations in `dist/types`. Run `npm run build:react` to update the entries, shared chunks and declarations together. Commit the generated files in `dist/react` with `dist/react.js`. Keep explicit relative `.js` specifiers in TypeScript so the emitted declarations resolve in NodeNext projects.

The UI source exports Button, Cell, Collapsible, DropdownMenu, Input, Separator, Sheet, Sidebar, Skeleton, TabStrip, Textarea and Tooltip. The sidebar's appearance follows the host's root class. Product routes, tenant data and app-specific composites live in the consuming application.

The raw Tailwind entry imports the shadcn stylesheet shipped at `src/app/shadcn-tailwind.css`. When you update the locked shadcn development package, copy its `dist/tailwind.css` and `LICENSE.md` into the corresponding source and notice files. Update the checksum in `test/public-package.test.mjs` after you review the CSS changes. Run the public package test to compare both files with the locked upstream package.

The React CSS entry uses the extracted Command Space stylesheet and CSS modules. The portable CSS kit supports framework-independent adoption. Keep the CSS roles, numeric tokens and Figma export aligned when editing foundations. Preview light and dark appearances and reduced motion when editing interactions.

To adopt these libraries in Command Space, pin a release of each package in the application. Route the local illustration catalog and icon façade to those packages before removing their vendored counterparts. Map the application theme and motion controls to the exported tokens through their existing adapters. Keep application-specific placements, tenant branding and navigation in the application. Verify appearance, keyboard interactions, loading handoff and motion before removing a local owner.
