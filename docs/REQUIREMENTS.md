# Requirements

What this package must do for the people who use it. How each point is checked is in [Tests](TESTING.md), and what is still open in [Roadmap](ROADMAP.md).

1. **A person with a keyboard, a pointer or touch can finish the same work.** Focus never gets lost, and nothing is reachable by hover alone.
2. **People can read on while something loads, fails or stops.** Content on screen stays there, and nothing jumps.
3. **An app can take one part.** One Button loads neither the other components nor their styles. CSS and tokens work without React.
4. **All formats say the same.** CSS, Tailwind, TypeScript, Swift, Figma and DTCG come from one file.
5. **Components fit the space they get.** From 320 to 1,920 px, in a panel, with 200% text and in both reading directions.
6. **The app stays in charge** of layout, words, content, requests, storage and permissions.
7. **A tool can check a screen before it draws it.** An unknown component, prop or action is refused.
8. **An upgrade is safe, and so is the way back.** No saved data is lost.

Left out on purpose: data tables, date pickers, forms, charts, a chat runtime, storage adapters, an offline queue, a second theme, and an Android output. DTCG files give other tools the token data.
