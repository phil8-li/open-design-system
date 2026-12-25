# Open Design System Growth & Experimentation Log

Durable growth brain for the [Open Design System](https://phil8-li.github.io/open-design-system/) landing page (`site/`). Product and package runtime code (`src/`, `dist/`, `css/`, `js/`, `tokens/`, `figma/`) contains **zero** analytics or telemetry.

---

## 1. Funnel Math & Source of Truth

All marketing telemetry is cookieless, respects Do Not Track (`DNT`) and Global Privacy Control (`GPC`), uses zero cookies or browser storage, and runs only on the static landing pages (`site/index.html` and `site/compare/index.html`).

| Funnel Stage | Metric | Formula (Numerator / Denominator) | Source of Truth |
| --- | --- | --- | --- |
| Acquisition | Traffic by channel | Pageviews grouped by `source:<val>`, `utm_campaign`, `utm_content` | GoatCounter |
| Intent | 30s visible engagement rate | `engaged:30s / visits` | GoatCounter |
| Intent | Mid-page scroll rate | `scroll:50 / visits` | GoatCounter |
| Intent | Deep scroll rate | `scroll:90 / visits` | GoatCounter |
| Intent | Interactive workbench/token demo rate | `demo:interaction / visits` | GoatCounter |
| Activation (Primary) | Developer install/adopt rate | `(copy:install-commands + copy:clone-commands + download:tarball) / visits` | GoatCounter |
| Activation (Secondary) | Token/catalog exploration rate | `(copy:snippet + click:docs + click:compare + click:github-repo) / visits` | GoatCounter |
| Downstream Proof | GitHub adoption signals | Unique visitors, referring sites, stars, forks, tarball installs | GitHub Traffic & Insights |
| Search Visibility | Organic search performance | Queries, impressions, clicks, CTR, average position | Google Search Console (when connected) |

Tracked custom events in [`site/landing/track.js`](../site/landing/track.js):
- Attribution (once/pageview): `source:<utm_source|ref_host|direct>`, `campaign:<utm_campaign>`
- Primary activation: `copy:install-commands`, `copy:clone-commands`, `download:tarball`, `download:dmg`, `download:zip`
- Secondary exploration: `copy:snippet` (token swatch variables), `click:github-repo`, `click:releases`, `click:compare`, `click:docs` (`/ds/`, `/preview/`, `setup.md`, `llms.txt`, `llms-full.txt`, `index.md`)
- Intent & engagement (once/pageview): `demo:interaction`, `scroll:50`, `scroll:90`, `engaged:30s`

---

## 2. Standardized UTM Link Matrix

Base landing URL: `https://phil8-li.github.io/open-design-system/`

Conventions:
- `utm_source`: `x`, `linkedin`, `hn`, `reddit`, `ruanyifeng`, `github_readme`, `directory`
- `utm_medium`: `social`, `community`, `newsletter`, `referral`
- `utm_campaign`: `ods-launch-v1` (<= 24 chars; increment per major release or campaign)
- `utm_content`: `<post-id>` or `<hook-variant>` (e.g. `workbench-demo`, `207-routes`, `tokens-3tier`)

| Channel | Medium | Ready-to-Use URL |
| --- | --- | --- |
| X / Twitter | `social` | `https://phil8-li.github.io/open-design-system/?utm_source=x&utm_medium=social&utm_campaign=ods-launch-v1&utm_content=hook-variant` |
| LinkedIn | `social` | `https://phil8-li.github.io/open-design-system/?utm_source=linkedin&utm_medium=social&utm_campaign=ods-launch-v1&utm_content=hook-variant` |
| Hacker News | `community` | `https://phil8-li.github.io/open-design-system/?utm_source=hn&utm_medium=community&utm_campaign=ods-launch-v1&utm_content=show-hn` |
| Reddit | `community` | `https://phil8-li.github.io/open-design-system/?utm_source=reddit&utm_medium=community&utm_campaign=ods-launch-v1&utm_content=post-id` |
| Ruanyifeng Weekly | `newsletter` | `https://phil8-li.github.io/open-design-system/?utm_source=ruanyifeng&utm_medium=newsletter&utm_campaign=ods-launch-v1&utm_content=issue-id` |
| GitHub README | `referral` | `https://phil8-li.github.io/open-design-system/?utm_source=github_readme&utm_medium=referral&utm_campaign=ods-launch-v1&utm_content=hero-link` |
| OSS Directories | `referral` | `https://phil8-li.github.io/open-design-system/?utm_source=directory&utm_medium=referral&utm_campaign=ods-launch-v1&utm_content=listing-name` |

Note: `window.goatcounter.path` keeps only `utm_source`, `utm_medium`, `utm_campaign`, and `utm_content` in recorded paths. GoatCounter's **"ignore query strings"** setting must remain **OFF** so UTM parameters are preserved.

---

## 3. Hard Judgment Rules

1. **Boldness bar (>= 20% relative lift):** Target at least a `+20%` relative activation lift on the primary conversion metric (`(copy:install-commands + copy:clone-commands + download:tarball) / visits`) or distribution/organic clicks. Skip cosmetic micro-tweaks.
2. **One hypothesis per PR:** Every growth experiment ships in an isolated PR with a clear prediction so wins and regressions stay attributable.
3. **Honest sample-size gate:** Wait at least **7 full days AND >= 100 visits** (or **>= 30 conversion events**) before marking `KEEP` or `REVERT`. Below that threshold, label `EARLY SIGNAL` and focus on objective UX or friction fixes rather than chasing noise.
4. **Zero fabricated numbers:** Never invent metrics, extrapolate tiny samples, or report estimates as observed measurements.
5. **Non-negotiable product firewall:** Never add telemetry to library/CLI/React/CSS runtime code (`src/`, `dist/`, `css/`, `js/`, `tokens/`, `figma/`), never leak tracking scripts into `package.json#files`, and never break `scripts/check-site.mjs` (185 KiB raw / 45 KiB gz budget), `scripts/aeo-gen.mjs --check`, `scripts/aeo-audit.mjs`, or `npm test`.

---

## 4. Experiment Ledger

| ID | Date | Lane (A:Conversion / B:Dist-AEO) | Channel/UTM | Hypothesis | Predicted Lift | PR URL | Target Metric | Window | Baseline | Result | Delta | Prediction Accuracy | Verdict (KEEP / REVERT / INCONCLUSIVE / EARLY SIGNAL) | Distilled Rule |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| EXP-001 | 2026-12-24 | B:Dist-AEO | All (`source:*`, `campaign:*`) | Add deferred cookieless GoatCounter tracking (`site/landing/track.js`), multi-size `site/favicon.ico`, and generator-managed `site/llms-full.txt` to establish funnel baseline and single-file AI crawlability with zero first-view budget regression. | Baseline instrumentation + AI citation readiness | Pending PR | Funnel visibility & AEO audit pass | Phase 1 baseline | N/A (uninstrumented) | PENDING OWNER GOATCOUNTER CODE | N/A | N/A | EARLY SIGNAL (PENDING OWNER GOATCOUNTER CODE) | Baseline instrumentation must stay < 3 KB, load post-`load`, default to no-op when `GOATCOUNTER_SITE_CODE` is empty, and stay excluded from npm tarballs. |

---

## 5. Proven Rules, Do Not Repeat & Initial ICE-Ranked Experiment Queue

### Proven Rules
- None graduated yet. Rules move here only after passing the `>= 7 days` and `>= 100 visits` (or `>= 30 conversions`) gate with a `KEEP` verdict.

### Do Not Repeat
- Do not add tracking or analytics to runtime library exports (`src/`, `dist/`, `css/`, `js/`, `tokens/`, `figma/`) or alter `package.json#files`.
- Do not publish `docs/growth-learnings.md`, `scripts/track-smoke.mjs`, `scripts/aeo-gen.mjs`, `scripts/aeo-audit.mjs`, or `scripts/entity.json` to GitHub Pages.
- Do not run cosmetic micro-tweaks (minor padding/color nudges) with expected lift under 20%.
- Do not hand-edit generated files (`site/compare/index.html`, `site/llms.txt`, `site/llms-full.txt`, `site/sitemap.xml`) outside `scripts/aeo-gen.mjs`.

### Initial ICE-Ranked Experiment Queue (Top 5 Hypotheses Targeting >= 20% Lift)

Scores use 1-10 for Impact (I), Confidence (C), and Ease (E); `ICE = I * C * E`.

| Rank | Lane | Hypothesis | Target Metric | Predicted Lift | I | C | E | ICE |
| --- | --- | --- | --- | --- | :-: | :-: | :-: | :-: |
| 1 | A:Conversion | Add an inline 1-click "Copy React + CSS starter" code tab directly beside the hero `Install v0.1.0` CTA so developers see the 3-line import (`compiled-tailwind.css`, `react.css`, `Button`) before scrolling to `#start`. | `copy:install-commands / visits` | +25% to +40% | 9 | 8 | 8 | 576 |
| 2 | A:Conversion | Add a "Copy CSS variable" / "Use in Tailwind v4" mode toggle inside `#hero-workbench` with an instant copy CTA right below the live Light/Dark and Density switcher, turning high workbench engagement into activation. | `(copy:install-commands + copy:snippet) / visits` | +25% to +35% | 8 | 8 | 7 | 448 |
| 3 | B:Dist-AEO | Publish a concise "Install with coding agent" prompt snippet on `site/index.html` and `site/compare/index.html` linking directly to `setup.md` and `llms-full.txt`, optimizing for Cursor/Claude Code/Codex referral workflows. | `(click:docs + copy:install-commands) / visits` | +20% to +35% | 8 | 7 | 8 | 448 |
| 4 | A:Conversion | Surface a live 3-item "Try in `/ds/`" deep-link strip (Button 48 states, Color 81 roles, Motion 7 springs) directly beneath the hero spec bar with clear preview badges, reducing bounce before catalog exploration. | `(click:docs + engaged:30s) / visits` | +20% to +30% | 7 | 7 | 8 | 392 |
| 5 | B:Dist-AEO | Add structured comparison callouts on `/compare/` for "Migrating from shadcn/ui tokens" and "Using without Tailwind" backed by `scripts/entity.json`, capturing high-intent comparison search queries. | `click:compare` & organic CTR -> `copy:install-commands` | +20% to +30% | 7 | 7 | 7 | 343 |

---

## 6. Reusable Cross-Project Growth Playbook, Autonomous Weekly Cycle & Manual Owner Setup Checklist

### Reusable Cross-Project Growth Playbook
1. **Instrument before optimizing:** Measure acquisition (`source:*`, `campaign:*`), intent (`demo:interaction`, `scroll:50`, `engaged:30s`), and activation (`copy:install-commands`, `copy:clone-commands`, `download:*`) cleanly before shipping landing-page experiments.
2. **Preserve the zero-bloat, zero-cookie brand promise:** Keep tracking strictly < 3 KB, dynamically imported after `window` `load`, cookieless, DNT/GPC-compliant, and isolated from npm packages.
3. **Pair conversion (Lane A) with distribution/AEO (Lane B):** Conversion fixes compound only when paired with UTM-tracked launches, crisp social cards (`og.jpg`), `favicon.ico`, `compare/`, `setup.md`, and `llms-full.txt`.
4. **Ship one bold bet at a time:** Every PR tests one >= 20% hypothesis and records its honest verdict in the Experiment Ledger.

### Autonomous Weekly Cycle (7-Step Loop)
1. **Read log:** Load `docs/growth-learnings.md` to review active experiments, proven rules, and do-not-repeat constraints.
2. **Pull fresh exports (stop if missing):** Collect weekly GoatCounter exports, GitHub Traffic/Releases metrics, and Search Console data. If GoatCounter is not yet configured (`GOATCOUNTER_SITE_CODE === ""`) or exports are unavailable, stop and request owner setup/exports rather than guessing.
3. **Score Prediction Accuracy & update verdicts:** Compare observed deltas against predicted lift for any experiment meeting the `>= 7 days` AND `>= 100 visits` (or `>= 30 conversions`) gate; assign `KEEP`, `REVERT`, `INCONCLUSIVE`, or `EARLY SIGNAL` and promote durable lessons to Proven Rules or Do Not Repeat.
4. **Diagnose #1 funnel leak:** Identify the steepest drop-off across Acquisition -> Intent (`demo:interaction`, `scroll:50`, `engaged:30s`) -> Activation (`copy:install-commands` / `copy:clone-commands`) -> GitHub stars/installs.
5. **Rank top 3 ICE hypotheses:** Re-score the backlog against the #1 leak and select the highest-ICE hypothesis targeting `>= 20%` lift.
6. **Execute #1 as a draft PR:** Implement the single hypothesis, run `npm run typecheck`, `npm test`, `scripts/stage-pages.mjs`, `scripts/check-site.mjs`, `scripts/aeo-gen.mjs --check`, `scripts/aeo-audit.mjs`, and `scripts/track-smoke.mjs`, and log the PR in the Experiment Ledger.
7. **Output a numbers-first brief:** Report exact weekly funnel metrics, verdict updates, #1 leak diagnosis, and the drafted PR link.

### Manual Owner Setup Checklist
- [ ] **Enable GoatCounter:** Create a GoatCounter site, set `export const GOATCOUNTER_SITE_CODE = "<your-site-code>"` in [`site/landing/track.js`](../site/landing/track.js), and ensure GoatCounter's **"ignore query strings"** setting is turned **OFF** so `?utm_source`, `?utm_medium`, `?utm_campaign`, and `?utm_content` are recorded. Privacy note: first-party `track.js` sets zero cookies, reads/writes zero Web Storage, and stays 100% network-, storage-, listener-, and global-free while `GOATCOUNTER_SITE_CODE === ""`; once enabled, upstream `gc.zgo.at/count.js` sends standard GoatCounter cookieless telemetry (including referrer, screen width, query string, and checks `localStorage.skipgc` for owner opt-out), strictly on the marketing site and never in the product runtime.
- [ ] **Upload GitHub Social Preview:** In GitHub repository `Settings -> General -> Social preview`, upload [`site/landing/og.jpg`](../site/landing/og.jpg) (1200x630).
- [ ] **Connect Google Search Console:** Verify `https://phil8-li.github.io/open-design-system/` with your `google-site-verification` token and submit `https://phil8-li.github.io/open-design-system/sitemap.xml` (generated at [`site/sitemap.xml`](../site/sitemap.xml)).
