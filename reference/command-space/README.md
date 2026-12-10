# Command Space design-system source

This folder preserves the original Next.js `src/app/ds` route tree from Command Space revision `60602100dfa68a1fe4c0f39be82ade87052098e1`. The source includes page and layout files, the navigation registry, specimen declarations, study code and component guidance.

Product-only imports are references to their original owners. The portable catalog reads the exported declarations and uses the public package, asset libraries and local fixtures for the live pages. Workflows that depend on the Command Space application retain their source and state references here.

The [snapshot manifest](snapshot.json) records the SHA-256 of each of the 139 source files and 40 fixture captures under `public/ds-studies`. `npm test` checks these files against the source snapshot and checks each generated catalog route and asset link.
