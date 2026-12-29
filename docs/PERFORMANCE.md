# Performance

All numbers are **development-machine numbers**: Apple M5 Pro, 15 cores, 48 GB, macOS 27.2.1, Node 24.24.0, headless Chromium 153.0.8010.12, esbuild 0.28.1. None comes from a phone or from real users.

- Before: commit `6f2f6f1`, version 0.1.0. After: version 0.2.0. Times are from `1d03acf`. Sizes are from a later build with Open Icon Library 0.2.0, which adds 628 B to all desktop components.
- Other work ran on the machine during the timing, with a load average of 15 to 88 on 15 cores. Compare the two sides, and do not read a time as the speed of an idle machine.
- A size is exact, so one run is enough (n = 1). It depends on the zlib of the Node.js version, so both sides use 24.24.0. With 26.8.2 one Button is 29,317 and 13,105 B.

## What a page loads

JavaScript is bundled and minified with React left out. CSS is bundled and minified. Both are `gzip -9`.

| A page with | Before | After | Goal |
| --- | --- | --- | --- |
| One Button, with `react/button.css` | 29,373 B | 13,138 B (8,111 JS, 5,027 CSS) | 13,192 B, met |
| Button, Input, Textarea, Separator, Skeleton, with `react/primitives.css` | 30,978 B | 16,209 B (9,734 JS, 6,475 CSS) | 16,900 B, met |
| All desktop components, with `react/desktop.css` | 131,683 B | 128,576 B (113,885 JS, 14,691 CSS) | 126,000 B, **missed** |
| All desktop and mobile components, with `react/desktop.css` and the two mobile sheets | 144,483 B | 141,328 B (123,758 JS, 17,570 CSS) | 139,500 B, **missed** |

**The saving needs the new stylesheet.** Before, every page loaded the complete pair. A page with one Button that keeps the pair loads 30,715 B with 0.2.0, which is 1,342 B more than before: 50 B of JavaScript and 1,292 B of CSS.

The JavaScript of all desktop components grew by 3,514 B: keyboard tabs, overlays in panels, the inert page behind a menu, input-method guards, labels and the new icons.

| Optional part | JavaScript | Goal |
| --- | --- | --- |
| `task-store` | 3,206 B | 2,500 B, **missed** |
| `react/task` | 13,001 B, of which Button is about 8,100 B | 12,000 B, **missed** |
| `list-window` | 1,900 B | none |
| `react/large-list` | 6,721 B (100,000 rows: 17–25 DOM rows, scroll frame p95 16.7 ms) | 8,000 B, met |
| `react/button-styles` (server) | 2,024 B (0 client references under `react-server`) | none |
| `react/layout-scope` | 5,782 B | none |
| `tokens`, all / only `spacing` | 3,329 B / 113 B | none |
| `registry/validate` with `registry`, which it needs | 21,542 B, of which the function is 5,139 B | none |

Check a tree on your server, and the page loads neither the function nor the registry.

The save and restore checks of the task store cost about 800 B. A test fails when `task-store`, `react/task` or all desktop JavaScript grows by more than about 3%.

Repeat a size in a checkout. With the `gzip` of macOS it prints 8075 and 5090. The table used the zlib of Node.js, which gives 36 B more for the first one. The second is the file as shipped; the table has it minified once more:

```sh
echo 'export { Button } from "./dist/react/button.js"' | npx esbuild --bundle --minify --format=esm --define:process.env.NODE_ENV='"production"' --external:react --external:react-dom --external:react/jsx-runtime | gzip -9 | wc -c
gzip -9 -c dist/react/button.css | wc -c
```

`npm run test:performance` checks all limits.

## Times

Median in ms, before and after in alternating rounds, n = 100 per cell. Every sample is in `benchmarks/lists.json`.

| Component | 100 items: mount | update | 1,000 items: mount | update |
| --- | --- | --- | --- | --- |
| `TabStrip` | 6.3 to 6.6 | 1.2 to 1.3 | 71.8 to 74.6 | 8.0 to 8.3 |
| `BrowserTabStrip` | 23.1 to 23.5 | 11.7 to 11.8 | 302.2 to 302.6 | 150.6 to 151.8 |
| `MobileList` | 2.2 to 2.3 | 0.6 to 0.6 | 14.9 to 14.9 | 2.8 to 2.9 |
| `DropdownMenu` | 8.8 to 8.7 | 3.4 to 3.4 | 58.6 to 58.1 | 25.5 to 26.8 |

`TabStrip` mounts 4 to 5% slower, because each tab now has a tab stop, an id and a panel link.

**`BrowserTabStrip` update rewrite** (`npm run bench:react -- --only lists --rounds 15`, Linux x64 64-core AMD EPYC 7B13, Node 24.23.0, headless Chromium, median and max, n = 15 per cell; paired baseline `ee0f5a3` vs merged `main` on the same host):

| Metric | Before (median / max) | After (median / max) |
| --- | --- | --- |
| `browser-tab-strip-mount-100` | 39.0 ms / 50.0 ms | 17.0 ms / 24.9 ms |
| `browser-tab-strip-update-100` | 15.6 ms / 24.6 ms | 1.7 ms / 2.4 ms |
| `browser-tab-strip-mount-1000` | 436.8 ms / 487.3 ms | 144.2 ms / 177.9 ms |
| `browser-tab-strip-update-1000` | 194.4 ms / 223.9 ms | 9.0 ms / 12.2 ms |

The next table is from `benchmarks/tasks-interactions-memory.json`, except the token build.

| Other work | Before | After | n |
| --- | --- | --- | --- |
| One update among 100 tasks on screen, median | 0.333 ms with text fields under one parent | 0.016 ms with `TaskSurface` rows, p95 0.022 | 30 samples of 50 updates |
| 100 streaming tasks, 25,000 events in 5 s: draws per task and frame, maximum | none | 1 | 1 run |
| The same: time between frames, p95 | none | 16.8 ms at 60 Hz | 300 frames |
| Main-thread time for one sidebar toggle, median | 44.8 ms | 47.0 ms | 30 pairs |
| for one tab switch | 11.0 ms | 10.9 ms | 30 pairs |
| for one menu that opens | 7.9 ms | 8.9 ms | 30 pairs |
| `npm run build:tokens`, in one process, median and p95 | none | 96 and 193 ms, from an older run without a public command | 30 |

A menu costs about 1 ms more, because the page behind it becomes inert.

**Late frames.** The goal is none. A frame is late when it comes more than 25 ms after the one before.

| | Before | After |
| --- | --- | --- |
| Sidebar toggle, 720 frames | 1 | 0 |
| Tab switch, 360 frames | 0 | 0 |
| Menu open, 360 frames | 2 | 1 |

One frame was late, so the goal counts as **missed**. Three older runs on a busier machine had up to 11.7% late frames after and 8.3% before.

## Memory

| | Before | After |
| --- | --- | --- |
| Rectangles kept after 10,000 view changes | 9,999 | 0 |
| Heap growth from change 100 to 10,000 | 1,199,012 B | 394,012 B. The goal of 200,000 B is **missed** |
| Heap growth from change 1,000 to 10,000 | 805,356 B | 57,808 B |

A page with one plain `<input>` and none of our components grows by 312,108 B and 40,944 B in the same two spans, because the browser compiles code. This was a fast loop, not hours of use.

`npm run test:soak` starts, streams, stops and removes tasks for 60 s of real time. In the recorded run it made 1,396,500 cycles, and the heap grew by 3,056 B after garbage collection. The limit is 200,000 B.

## How to read this

`npm run bench:react` repeats the times and the memory values, except the token build, and [Tests](TESTING.md#benchmarks) has the exact commands. `npm run bench:mobile` measures the mobile controls. For your own app, measure a production build on the slowest device that you support.
