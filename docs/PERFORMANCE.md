# Performance

All numbers are **development-machine numbers**: Apple M5 Pro, 15 cores, 48 GB, macOS 27.2.1, Node 24.24.0, headless Chromium 153.0.8010.12, esbuild 0.28.1. None comes from a phone or from real users.

- Before: commit `6f2f6f1`, version 0.1.0. After: version 0.2.0. Sizes at `a4aede2`, times at `debbbde`. The only difference in `dist/` between them is one color variable in `react/desktop.css`, 5 B after gzip.
- Other work ran on the machine during the timing, with a load average of 90 to 225 on 15 cores. Compare the two sides, and do not read a time as the speed of an idle machine.
- A size is exact, so one run is enough (n = 1). It depends on the zlib of the Node.js version, so both sides use 24.24.0. With 26.8.2 one Button is 29,317 and 13,105 B.

## What a page loads

JavaScript is bundled and minified with React left out. CSS is bundled and minified. Both are `gzip -9`.

| A page with | Before | After | Goal |
| --- | --- | --- | --- |
| One Button, with `react/button.css` | 29,373 B | 13,138 B (8,111 JS, 5,027 CSS) | 13,192 B, met |
| Button, Input, Textarea, Separator, Skeleton, with `react/primitives.css` | 30,978 B | 16,209 B (9,734 JS, 6,475 CSS) | 16,900 B, met |
| All desktop components, with `react/desktop.css` | 131,683 B | 127,822 B (113,177 JS, 14,645 CSS) | 126,000 B, **missed** |
| All desktop and mobile components, with `react/desktop.css` and the two mobile sheets | 144,483 B | 140,564 B (123,036 JS, 17,528 CSS) | 139,500 B, **missed** |

**The saving needs the new stylesheet.** Before, every page loaded the complete pair. A page with one Button that keeps the pair loads 30,670 B with 0.2.0, which is 1,297 B more than before: 50 B of JavaScript and 1,247 B of CSS.

The JavaScript of all desktop components grew by 2,806 B: keyboard tabs, overlays in panels, the inert page behind a menu, input-method guards and labels.

| Optional part | JavaScript | Goal |
| --- | --- | --- |
| `task-store` | 3,174 B | 2,500 B, **missed** |
| `react/task` | 12,917 B, of which Button is about 8,100 B | 12,000 B, **missed** |
| `react/layout-scope` | 5,792 B | none |
| `tokens`, all / only `spacing` | 3,329 B / 113 B | none |
| `registry/validate` | 4,527 B | none |

The save and restore checks of the task store cost 812 B. A test fails when `task-store`, `react/task` or all desktop JavaScript grows by more than about 3%.

Repeat a size in a checkout. With the `gzip` of macOS it prints 8075 and 5090. The table used the zlib of Node.js, which gives 36 B more for the first one. The second is the file as shipped; the table has it minified once more:

```sh
echo 'export { Button } from "./dist/react/button.js"' | npx esbuild --bundle --minify --format=esm --define:process.env.NODE_ENV='"production"' --external:react --external:react-dom --external:react/jsx-runtime | gzip -9 | wc -c
gzip -9 -c dist/react/button.css | wc -c
```

`npm run test:performance` checks all limits.

## Times

Median in ms, before and after in alternating rounds, n = 100 per cell.

| Component | 100 items: mount | update | 1,000 items: mount | update |
| --- | --- | --- | --- | --- |
| `TabStrip` | 6.0 to 6.5 | 1.1 to 1.1 | 48.0 to 51.7 | 5.1 to 5.5 |
| `BrowserTabStrip` | 16.7 to 17.5 | 8.6 to 9.1 | 296.9 to 296.1 | 158.0 to 148.1 |
| `MobileList` | 1.5 to 1.5 | 0.4 to 0.4 | 12.4 to 12.6 | 2.3 to 2.3 |
| `DropdownMenu` | 7.0 to 7.1 | 2.8 to 3.0 | 53.1 to 54.1 | 24.5 to 24.0 |

`TabStrip` mounts 7 to 8% slower, because each tab now has a tab stop, an id and a panel link.

| Other work | Before | After | n |
| --- | --- | --- | --- |
| One update among 100 tasks on screen, median | 0.484 ms with text fields under one parent | 0.024 ms with `TaskSurface` rows, p95 0.034 | 40 samples of 50 updates |
| 100 streaming tasks, 25,000 events in 5 s: updates per task and frame, maximum | none | 1 | 24,945 |
| The same: time between frames, p95 | none | 16.7 ms at 60 Hz | 301 frames |
| `npm run build:tokens`, in one process, median and p95 | none | 96 and 193 ms | 30 |
| Main-thread time for one sidebar toggle, median | 51.5 ms | 47.5 ms | 30 pairs |
| for one tab switch | 10.8 ms | 11.7 ms | 30 pairs |
| for one menu that opens | 7.6 ms | 8.7 ms | 30 pairs |

**Late frames.** The goal is none. Three alternating runs under load gave 5.3 to 8.3% for the sidebar before and 1.8 to 11.7% after; 2.8 to 3.9% and 0.6 to 5.8% for tabs; 0 to 0.8% and 0 to 0.3% for menus. The load is the probable cause, because both sides have them. That is not proven, so the goal counts as **missed**.

## Memory

| | Before | After |
| --- | --- | --- |
| Rectangles kept after 10,000 view changes | 10,000 | 0 |
| Heap growth from change 100 to 10,000 | 1,205,676 B | 394,020 B. The goal of 200,000 B is **missed** |

A page with one plain `<input>` and none of our components grows by 365,724 B in the same loop, because the browser compiles code. From change 1,000 to 10,000 the growth is 60,952 B. This was a fast loop, not hours of use.

`npm run test:soak` starts, streams, stops and removes tasks for 60 s of real time. In the recorded run it made 1,396,500 cycles, and the heap grew by 3,056 B after garbage collection. The limit is 200,000 B.

## How to read this

The size commands above and the tests are in this repository. The harnesses for the time and memory tables are not. `npm run bench:mobile` measures the mobile controls, see [Tests](TESTING.md). For your own app, measure a production build on the slowest device that you support.
