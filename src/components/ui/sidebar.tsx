"use client";

import * as React from "react"
import { useDragActivation } from "../../lib/use-drag-activation.js";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { MotionValue } from "motion";

import { useLiquidGlassMaterial } from "../../lib/liquid-glass-material.js";
import {
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";

import { useIsMobile } from "../../hooks/use-mobile.js";
import { cn } from "../../lib/utils.js";
import { Button } from "./button.js";
import { Input } from "./input.js";
import { Separator } from "./separator.js";
import { Skeleton } from "./skeleton.js";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "./tooltip.js";
import { shouldIgnoreShortcut } from "../../lib/keyboard-shortcuts.js"
import { matchesRightPanelShortcut, runRightPanelToggle } from "../../lib/right-panel-shortcut.js";
import { registerAppCommand, runAppCommand } from "../../lib/app-commands.js";
import { useSharedRef } from "../../lib/shared-ref.js";
import { PanelLeftGlyph } from "../icons/panel-glyph.js";

import styles from "./sidebar.module.css";
import resizeStyles from "./panel-resize-handle.module.css";
import { beginPanelResize } from "./panel-resize-gesture.js";

const SIDEBAR_COOKIE_NAME = "sidebar_state";
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const SIDEBAR_WIDTH = "16rem";
const SIDEBAR_WIDTH_MOBILE = "18rem";
const SIDEBAR_WIDTH_ICON = "3rem";
// The collapsed rail keeps a stable 3rem content track while the outer width
// grows with the design-tuned panel padding. At the default 1rem per side this is
// the same 5rem resting width as before, but larger padding can no longer squeeze
// the rail into a negative content box.
const SIDEBAR_WIDTH_RAIL = "calc(3rem + var(--sidebar-pad-x, 2rem))";
const SIDEBAR_KEYBOARD_SHORTCUT = "b";
const SIDEBAR_GLASS_RADIUS = 18;

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

const noopSubscribe = () => () => {};
const getClientTrue = () => true;
const getServerFalse = () => false;
function useIsClient() {
  return React.useSyncExternalStore(noopSubscribe, getClientTrue, getServerFalse);
}

const loadLiquidGlassSurface = () => import("./liquid-glass-surface.js");
const LazyLiquidGlassSurface = /* @__PURE__ */ React.lazy(loadLiquidGlassSurface);
const loadSidebarMobileSheet = () => import("./sidebar-mobile-sheet.js");
const LazySidebarMobileSheet = /* @__PURE__ */ React.lazy(loadSidebarMobileSheet);

const SidebarGlassBackdrop = /* @__PURE__ */ React.memo(
  function SidebarGlassBackdrop({
    glassMaterial,
  }: {
    glassMaterial: ReturnType<typeof useLiquidGlassMaterial>;
  }) {
    return (
      <LazyLiquidGlassSurface
        className={styles.glassSurface}
        radius={SIDEBAR_GLASS_RADIUS}
        {...glassMaterial}
      />
    );
  }
);

function SidebarGlassSurface({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  // One owner for the material, shared with the chat composer, so the two
  // glass surfaces cannot disagree about what our glass is made of.
  const glassMaterial = useLiquidGlassMaterial();
  const isClient = useIsClient();
  const shellClass = className ? cn(styles.glassShell, className) : styles.glassShell;
  return (
    <div data-squircle="" className={shellClass}>
      <div className={styles.glassClip} aria-hidden>
        {isClient ? (
          <React.Suspense fallback={null}>
            <SidebarGlassBackdrop glassMaterial={glassMaterial} />
          </React.Suspense>
        ) : null}
      </div>
      <div className={styles.glassContent}>{children}</div>
    </div>
  );
}

// The spring that drives the offcanvas open/collapse slide. Kept in context so
// the app can tune it live (design controls). Defaults to a critically damped settle (no
// bounce) — the panel and the reflowing content read as clean, not springy.
export type SidebarCollapseSpring = {
  visualDuration?: number;
  bounce?: number;
};
// Critically damped so the panel, its layout gap, and the reflowing canvas settle
// once without the small width reversal that even a subtle bounce introduces.
const SIDEBAR_COLLAPSE_SPRING: SidebarCollapseSpring = {
  visualDuration: 0.3,
  bounce: 0,
};
// Where the spring is allowed to STOP. `visualDuration` does not end a spring —
// it only picks stiffness/damping. A visualDuration+bounce spring never sets
// Motion's `isResolvedFromDuration`, so there is no clock at all: termination is
// decided entirely by `restSpeed` AND `restDelta`, both of which must be
// satisfied on the same frame (node_modules/motion-dom/dist/es/animation/
// generators/spring.mjs — `Math.abs(currentVelocity) <= restSpeed &&
// Math.abs(target - current) <= restDelta`).
//
// Left implicit, `useSpring` inherits the thresholds `attachFollow` injects
// before spreading our options (motion-dom/dist/es/value/follow-value.mjs:
// restSpeed 0.01, restDelta 0.001), and the SPEED gate is the one that binds.
// Measured on the live app: a 0.3s visualDuration collapse ran 567ms, spent its
// last ~250ms creeping 3.6px, and then truncated a 0.125px residual in a single
// step 3–4x the previous frame's.
//
// Be clear about what that is and is not. It is NOT the "jumpy at the end" the
// panel was reported for: 0.125px is sub-device-pixel, the eye cannot resolve
// it, and tightening these thresholds actually makes the final step BIGGER
// (0.14px → 0.32px) because a threshold cut always truncates a geometric tail.
// That report was stutter — 9 of 26 moving frames arriving 33–50ms apart — and
// it is fixed in src/lib/canvas-insets.ts, not here. What this block buys is
// frames, not feel: the spring stops moving visibly at 383ms with 1.92px left,
// then stays alive 183ms longer, and every one of those frames used to re-run
// the shell's ResizeObserver. Do not come back here looking for perceived
// smoothness; there is none left to win at this scale.
//
// The conversion from progress to pixels: the panel travels between
// --sidebar-width-rail (56px) and --sidebar-width (~257px), so progress 1.0 is
// worth ~201px and half a device pixel at dpr 2 (0.25 CSS px) is progress
// 0.00124.
//
// restDelta 0.00124 — half a device pixel — is deliberately the gate that FIRES,
// so the size of the truncated residual is a declared number instead of whatever
// falls out of the speed threshold. The panel is drag-resizable, so the travel
// varies: at the narrowest width (144px) it is 144−56 = 88px and at the widest
// (384px) it is 328px, which puts 0.00124 between 0.11px and 0.41px — under one
// device pixel everywhere, which is the property being guaranteed. (Multiply by
// the WIDTH rather than the travel and you get 0.18px–0.47px; still under a
// device pixel, so the guarantee survives either way, but the panel travels
// width minus the rail and that is the number this bound is about.)
//
// restSpeed 0.02 is a floor, not a brake. Motion compares
// secondsToMilliseconds(velocity), so the unit here is progress per SECOND. The
// default spring is travelling 0.0195/s at the instant its residual reaches
// 0.00124, so 0.02 is the SMALLEST value that lets restDelta be the binding
// gate: lower and the creep comes back (0.014 → 550ms), higher buys nothing
// (0.025 and 0.03 both still finish at 517ms) and only makes it easier to clip a
// bounce. Net at defaults: 567ms → 517ms, 34 → 31 moving frames.
//
// For bounce > 0 (a user can lower damping in the design controls): because the two conditions
// are ANDed, arriving at zero distance is not enough to stop — the spring has to
// be slow there too. At bounce 0.10 (damping 0.90, the design-control floor) it passes
// through the target at 0.112/s (response 0.18), 0.067/s (0.3) and 0.025/s
// (0.8), all above 0.02, so a crossing can never terminate the animation and the
// overshoot always happens. The worst corner is the FAST one, not the slow one:
// overshoot fraction is a function of zeta alone, and response only decides
// whether restSpeed truncates the arc before its peak — so the slow corner is
// the mildest. Measured at bounce 0.10 over a 201px travel: response 0.18 and
// 0.3 both peak at 0.306px, response 0.8 peaks at 0.086px. All three still land
// on the target (final residual 0.000px). At bounce ≤ 0.08 the entire overshoot
// is 0.13px — rounding, not a bounce — and sits below restDelta by
// construction.
const SIDEBAR_COLLAPSE_REST = {
  restSpeed: 0.02,
  restDelta: 0.00124,
} as const;

type SidebarContextProps = {
  panelAvailable: boolean;
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  /** Effective visible panel; desktop width state remains separate for motion. */
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
  collapseSpring: SidebarCollapseSpring;
  // 0 (collapsed) → 1 (expanded), spring-driven. Single source of truth for the
  // whole morph: the container/gap WIDTH and both crossfade layers' OPACITY all
  // derive from this one value, so the width and the panel↔rail swap advance in
  // exact lockstep (no early-finishing fade seam). Lives here (not in Sidebar) so
  // AppSidebar's opacity layers read the same value that drives the width.
  progress: MotionValue<number>;
};

type SidebarActionsContextProps = {
  setOpen: (open: boolean) => void;
  setOpenMobile: (open: boolean) => void;
  setPanelOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  progress: MotionValue<number>;
};

const SidebarContext = React.createContext<SidebarContextProps | null>(null);
const SidebarActionsContext =
  React.createContext<SidebarActionsContextProps | null>(null);

function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }

  return context;
}

function useSidebarActions() {
  const context = React.useContext(SidebarActionsContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }

  return context;
}

// For the ONE case where a panel control legitimately renders with no panel in
// scope: the card reader is a sibling of the provider, not a descendant, so the
// header it shares with the in-shell views has no sidebar to speak for. Null
// means "there is no panel here" — the caller renders nothing — and every other
// call site keeps the throwing `useSidebar`, because outside the reader a
// missing provider really is a wiring bug.
function useOptionalSidebar() {
  return React.useContext(SidebarContext);
}

/**
 * True for exactly the one commit in which the panel's collapse state flips.
 *
 * The shared spring below still moves the panel and canvas together. This flag
 * only tells reorderable grids that this commit came from a panel state change,
 * so they must not start a competing drag/reorder projection. Navigation and
 * native commands intentionally snap BOTH edges; pointer toggles animate BOTH.
 * It does not pin the gap or choose the canvas's destination geometry.
 *
 * Zero the grid's layout TRANSITION for this commit, not its `layout` prop:
 * Motion also snapshots draggable elements. Subsequent drag interactions keep
 * their normal transition. The frame-sampling regression asserts the animated
 * toggle starts at its previous width, so a stale pin-and-reveal explanation
 * cannot be used to justify bringing the teleport back.
 *
 * Clears itself with a ref rather than a second state update, deliberately.
 * Re-arming through `setState` schedules another full render of the grid — 30
 * chips and their menus — into the first ~100ms of the spring, which is where
 * the frame budget is already tightest. The ref settles after the commit, so
 * the caller pays for exactly the one render the context change was going to
 * cost anyway, and the next render for any reason reads false.
 */
function useSidebarReflow() {
  const state = useOptionalSidebar()?.state;
  const settled = React.useRef(state);

  React.useEffect(() => {
    settled.current = state;
  });

  // Reading the ref in render is the whole mechanism, so the rule is off for one
  // line rather than worked around. The lint-clean shape — hold the previous
  // state in state and set it during render — cannot express this: React
  // re-invokes the component immediately and commits only the SECOND pass, by
  // which point previous === current and the flag is false. The commit that
  // moves the geometry is the one that has to see true, and only a ref survives
  // into it.
  // eslint-disable-next-line react-hooks/refs -- see above; the flipping commit must read true
  return settled.current !== state;
}

function SidebarProvider({
  defaultOpen = true,
  panelAvailable = true,
  navigationKey,
  open: openProp,
  onOpenChange: setOpenProp,
  collapseSpring = SIDEBAR_COLLAPSE_SPRING,
  compactBelow = 600,
  persistState = true,
  className,
  style,
  children,
  ref: forwardedRef,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean;
  panelAvailable?: boolean;
  navigationKey?: string | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  collapseSpring?: SidebarCollapseSpring;
  /** The panel becomes an overlay below this width of the provider, in CSS px.
   * 0 leaves only the window rule. */
  compactBelow?: number;
  /** Write the open state to the `sidebar_state` cookie. */
  persistState?: boolean;
}) {
  const wrapperRef = React.useRef<HTMLDivElement | null>(null);
  const setWrapper = React.useCallback((node: HTMLDivElement | null) => {
    wrapperRef.current = node;
  }, []);
  const ref = useSharedRef<HTMLDivElement>(setWrapper, forwardedRef);
  // The window rule alone decides on the server and in the first client render.
  // The provider's own width joins before the first paint. A docked panel never
  // makes the provider narrower, so the answer cannot flip back and forth.
  const [compact, setCompact] = React.useState(false);
  useIsomorphicLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || !(compactBelow > 0)) {
      setCompact(false);
      return;
    }
    const measure = () => {
      const width = wrapper.offsetWidth;
      // A hidden provider has no width to follow. Keep the last answer.
      if (width) setCompact(width < compactBelow);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, [compactBelow]);
  const isMobile = useIsMobile() || compact;
  const [openMobile, setOpenMobile] = React.useState(false);

  // This is the internal state of the sidebar.
  // We use openProp and setOpenProp for control from outside the component.
  const [_open, _setOpen] = React.useState(defaultOpen);
  const open = panelAvailable && (openProp ?? _open);
  const state = open ? "expanded" : "collapsed";
  const openRef = React.useRef(open);
  openRef.current = open;
  const setOpen = React.useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      if (!panelAvailable) return;
      const openState =
        typeof value === "function" ? value(openRef.current) : value;
      if (setOpenProp) {
        setOpenProp(openState);
      } else {
        _setOpen(openState);
      }

      // This sets the cookie to keep the sidebar state.
      if (persistState) {
        document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
      }
    },
    [setOpenProp, panelAvailable, persistState]
  );

  // Helper to toggle the sidebar.
  const toggleSidebar = React.useCallback(() => {
    if (!panelAvailable) return;
    return isMobile ? setOpenMobile((prev) => !prev) : setOpen((prev) => !prev);
  }, [isMobile, setOpen, panelAvailable]);

  const collapseTarget = useMotionValue(state === "expanded" ? 1 : 0);
  // The rest thresholds are geometry (half a device pixel of panel width), not
  // taste, so they ride along with whatever spring design controls hand in rather than
  // living in `SidebarCollapseSpring` — that keeps the two-field prop contract
  // documented in src/app/ds/sections/left-panel.tsx and
  // docs/figma-conversion/left-panel-state-matrix.md true, and it means the
  // reduced-motion override upstream can't accidentally drop them. Spread AFTER
  // `collapseSpring` so no caller can widen the stopping distance.
  //
  // The memo is a convenience, NOT load-bearing — do not cite it as evidence
  // that a motion-value hook needs a stable options object. `useFollowValue`
  // (framer-motion 12.42.2) keys its insertion effect on
  // `[value, JSON.stringify(options)]`, so a structurally identical fresh
  // literal re-attaches nothing. All this saves is an allocation.
  const springConfig = React.useMemo(
    () => ({ ...collapseSpring, ...SIDEBAR_COLLAPSE_REST }),
    [collapseSpring]
  );
  const progress = useSpring(collapseTarget, springConfig);
  const snapNextDesktopToggleRef = React.useRef(false);
  const previousNavigation = React.useRef({ navigationKey, panelAvailable });

  React.useLayoutEffect(() => {
    const target = state === "expanded" ? 1 : 0;
    const routeChanged =
      previousNavigation.current.navigationKey !== navigationKey ||
      previousNavigation.current.panelAvailable !== panelAvailable;
    previousNavigation.current = { navigationKey, panelAvailable };
    collapseTarget.set(target);
    // Navigation replaces a destination; only an explicit panel toggle morphs.
    // Jump the shared value before paint so both edges land on the same frame.
    if (routeChanged || snapNextDesktopToggleRef.current) {
      snapNextDesktopToggleRef.current = false;
      progress.jump(target);
    }
  }, [state, collapseTarget, progress, navigationKey, panelAvailable]);

  // One implementation for both the web shortcut and the native Mac View menu.
  // The claim is made once per mount: a provider that re-renders must not move
  // in front of one that opened above it.
  const commandRef = React.useRef({ isMobile, panelAvailable, toggleSidebar });
  useIsomorphicLayoutEffect(() => {
    commandRef.current = { isMobile, panelAvailable, toggleSidebar };
  });
  React.useEffect(
    () =>
      registerAppCommand(
        "toggle-sidebar",
        () => {
          const { isMobile, toggleSidebar } = commandRef.current;
          if (!isMobile) snapNextDesktopToggleRef.current = true;
          toggleSidebar();
        },
        () => commandRef.current.panelAvailable
      ),
    []
  );

  // Adds a keyboard shortcut to toggle the sidebar — and, from the same
  // listener, the right panel's ⌥⌘. .
  //
  // The right panel does not bind its own: ESC-01 in
  // `tests/dom-runtime/right-panel-escape.tsx` holds it to adding NO global key
  // binding, after an Escape handler of its own once swept the pane away
  // mid-edit. So the two panel chords share the shell's one listener, and the
  // right panel only answers (`lib/right-panel-shortcut.ts` owns the stack that
  // decides WHICH panel — a card reader over a page takes the press).
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreShortcut(event)) return;
      if (matchesRightPanelShortcut(event)) {
        if (runRightPanelToggle()) event.preventDefault();
        return;
      }
      if (
        event.key === SIDEBAR_KEYBOARD_SHORTCUT &&
        event.altKey &&
        !event.shiftKey &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        runAppCommand("toggle-sidebar");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const actionsValue = React.useMemo<SidebarActionsContextProps>(
    () => ({
      setOpen,
      setOpenMobile,
      setPanelOpen: isMobile ? setOpenMobile : setOpen,
      toggleSidebar,
      progress,
    }),
    [setOpen, isMobile, toggleSidebar, progress]
  );

  const contextValue = React.useMemo<SidebarContextProps>(
    () => ({
      panelAvailable,
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      panelOpen: panelAvailable && (isMobile ? openMobile : open),
      setPanelOpen: actionsValue.setPanelOpen,
      toggleSidebar,
      collapseSpring,
      progress,
    }),
    [
      panelAvailable,
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      actionsValue.setPanelOpen,
      toggleSidebar,
      collapseSpring,
      progress,
    ]
  );

  const wrapperBase =
    "group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar";

  return (
    <SidebarActionsContext.Provider value={actionsValue}>
      <SidebarContext.Provider value={contextValue}>
        <div
          ref={ref}
          data-slot="sidebar-wrapper"
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH,
              "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
              // The collapsed rail's OUTER width — exposed so the rail layer can pin
              // itself to the collapsed geometry and not drift as the container morphs.
              "--sidebar-width-rail": SIDEBAR_WIDTH_RAIL,
              ...style,
            } as React.CSSProperties
          }
          className={className ? cn(wrapperBase, className) : wrapperBase}
          {...props}
        >
          {children}
        </div>
      </SidebarContext.Provider>
    </SidebarActionsContext.Provider>
  );
}

function Sidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  className,
  style,
  children,
  edgeOverlay,
  mobileTitle = "Sidebar",
  mobileDescription = "Displays the mobile sidebar.",
  dir,
  ...props
}: React.ComponentProps<"div"> & {
  side?: "left" | "right";
  variant?: "sidebar" | "floating" | "inset" | "panel";
  collapsible?: "offcanvas" | "icon" | "none";
  /** Stays outside the moving content clip for controls that must remain
   * reachable when an off-canvas panel has collapsed to zero width. */
  edgeOverlay?: React.ReactNode;
  /** Accessible name and description of the overlay form. */
  mobileTitle?: string;
  mobileDescription?: string;
}) {
  const {
    isMobile,
    state,
    openMobile,
    setOpenMobile,
    progress,
    panelAvailable,
  } = useSidebar();

  // Offcanvas open/collapse is spring-driven instead of a CSS tween: a single
  // 0→1 progress springs (config from context / design controls), and the gap width +
  // container WIDTH derive from it via calc() against the live --sidebar-width.
  // The panel no longer translates off-canvas — its left edge stays anchored and
  // its width morphs between the full panel and a narrow rail IN PLACE, so
  // expanded/collapsed read as two states of the same object. Keeping the width
  // in the CSS var means drag-to-resize still tracks the cursor untouched. Only
  // the left side is motion-driven (the one this app uses); right-side offcanvas
  // keeps the original CSS transition.
  const useMotionCollapse = collapsible === "offcanvas" && side === "left";
  // ONE PACE. The gap holds the content canvas's LAYOUT width and the container
  // holds the panel's painted width, and both read the SAME spring through the
  // same calc — so the canvas's left edge and the panel's right edge are the
  // same number on every frame, by construction. There is no second timeline to
  // fall out of step with, and nothing between the two edges for anything to
  // show through.
  //
  // This was pinned for three days (`gapWidth = state === "expanded" ? ... : ...`,
  // ac971f54) to buy back layout cost: the canvas would lay out ONCE at the
  // geometry it would hold at the end, and only the panel would spring across
  // it. The cost it bought is real — profiled in the Mac shell over 6 runs, a
  // springing gap ran p90 33.4ms with 21% of frames over 24ms, and ablation put
  // all of it on the canvas re-laying-out and re-rastering ~2034x3506 CSS px per
  // frame. But the thing it bought that with cannot be paid for: pinning does
  // not remove the 201px the canvas has to travel, it collapses it into ONE
  // frame at gesture start. Measured on the running build, both directions, the
  // canvas and every word on it teleported the full 201px and re-wrapped
  // (a heading box went 116/603 → 317/402) on the first frame, then the panel
  // spent ~700ms catching up to where the text already was.
  //
  // No amount of covering fixes that, which is what three passes at a reveal
  // strip proved: a strip can hide the empty band between the two edges, but the
  // jump it is covering for is the content itself, and the content is what the
  // eye is reading. Cadence is a texture problem; a teleport is a continuity
  // problem, and continuity wins. If the cadence needs buying back again it has
  // to be bought somewhere that does not move the content — containment, or
  // cheaper paint — not by desynchronising the two edges.
  //
  // Where it would have to be bought, measured rather than guessed. In Chrome
  // for Testing at 1440x900 dsf2 the continuous morph holds a 16.7ms median —
  // the page's idle rAF floor — with a tail of 20-36% of frames over 24ms. An
  // interleaved A/B (n~300 per arm, alternating so warmup and thermal drift hit
  // both) puts essentially all of that tail on ONE thing: the content canvas's
  // own rounded clip being re-solved every frame on a box whose width is
  // changing. Flatten `.workspace-canvas-surface`'s radius and the tail falls
  // 36% -> 5%, p90 43.2ms -> 19.2ms, i.e. back to the floor. The radius is the
  // card, so that is not a fix, it is the price list.
  //
  // What does NOT buy it back, also measured, so nobody re-runs it: `overflow:
  // clip` instead of `hidden` (17% vs 20%), adding `will-change: width` (18%),
  // `contain: layout paint` on the surface, and dropping the card's box-shadow
  // while keeping the radius (no change — it is the clip, not the shadow). All
  // sit inside run-to-run noise.
  //
  // The p90 33.4ms / 21% figure above and the ~4.7x Mac/browser ratio are
  // HISTORICAL observations from different hosts, not a current multiplier or
  // a before/after comparison. That agent environment could not launch the Mac
  // app. A current performance claim needs the current shell, fixture and frame
  // measurements; retaining these incident numbers is not such a measurement.
  //
  // Clamped to [0,1] because the gap must stay monotonic: the panel's own spring
  // may overshoot and that bounce should read on the PANEL, never widen the
  // canvas past its real width and reflow the content grid an extra time.
  const gapProgress = useTransform(progress, (p) =>
    p < 0 ? 0 : p > 1 ? 1 : p
  );
  const gapWidth = useMotionTemplate`calc(var(--sidebar-width-rail) + (var(--sidebar-width) - var(--sidebar-width-rail)) * ${gapProgress})`;
  const containerWidth = useMotionTemplate`calc(var(--sidebar-width-rail) + (var(--sidebar-width) - var(--sidebar-width-rail)) * ${progress})`;
  const gapRef = React.useRef<HTMLDivElement | null>(null);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    if (!useMotionCollapse || isMobile) return;
    if (gapRef.current) gapRef.current.style.width = gapWidth.get();
    if (containerRef.current) containerRef.current.style.width = containerWidth.get();
    const unsubGap = gapWidth.on("change", (v) => {
      if (gapRef.current) gapRef.current.style.width = v;
    });
    const unsubContainer = containerWidth.on("change", (v) => {
      if (containerRef.current) containerRef.current.style.width = v;
    });
    return () => {
      unsubGap();
      unsubContainer();
    };
  }, [useMotionCollapse, collapsible, isMobile, gapWidth, containerWidth]);

  React.useEffect(() => {
    if (isMobile || openMobile) void loadSidebarMobileSheet();
  }, [isMobile, openMobile]);

  const renderMobileFloating = React.useCallback(
    (content: React.ReactNode) => (
      <SidebarGlassSurface className={styles.mobileGlassShell}>
        {content}
      </SidebarGlassSurface>
    ),
    []
  );

  if (collapsible === "none") {
    const noneBase =
      "flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground";
    return (
      <div
        data-slot="sidebar"
        className={className ? cn(noneBase, className) : noneBase}
        style={style}
        {...props}
      >
        {children}
      </div>
    );
  }

  if (isMobile) {
    return (
      <React.Suspense fallback={null}>
        <LazySidebarMobileSheet
          open={panelAvailable && openMobile}
          onOpenChange={setOpenMobile}
          dir={dir}
          side={side}
          variant={variant}
          width={SIDEBAR_WIDTH_MOBILE}
          sheetTitle={mobileTitle}
          sheetDescription={mobileDescription}
          className={className}
          style={style}
          renderFloating={renderMobileFloating}
          {...props}
        >
          {children}
        </LazySidebarMobileSheet>
      </React.Suspense>
    );
  }

  const gapClass = `relative w-(--sidebar-width) bg-transparent${
    !useMotionCollapse
      ? " transition-[width] duration-300 ease-[var(--ease-emphasized)] group-data-[collapsible=offcanvas]:w-0"
      : ""
  } group-data-[side=right]:rotate-180 ${
    variant === "floating" || variant === "inset"
      ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
      : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)"
  }`;
  const containerBase = `absolute inset-y-0 z-[120] hidden w-(--sidebar-width) md:flex ${
    variant === "panel" ? "h-full" : "h-svh"
  }${
    !useMotionCollapse
      ? " transition-[left,right,width] duration-300 ease-[var(--ease-emphasized)] data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)] data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)]"
      : ""
  } ${
    variant === "floating" || variant === "inset"
      ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]"
      : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-r group-data-[side=right]:border-l"
  }`;

  return (
    <div
      className="group peer relative hidden text-sidebar-foreground md:block"
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-variant={variant}
      data-side={side}
      data-slot="sidebar"
      style={
        variant === "panel"
          ? ({ "--sidebar-width-rail": "0px" } as React.CSSProperties)
          : undefined
      }
    >
      {/* This is what handles the sidebar gap on desktop */}
      <div
        ref={gapRef}
        data-slot="sidebar-gap"
        className={gapClass}
        style={useMotionCollapse ? { width: gapWidth.get() } : undefined}
      />
      <div
        ref={containerRef}
        data-slot="sidebar-container"
        data-side={side}
        className={className ? cn(containerBase, className) : containerBase}
        style={
          useMotionCollapse
            ? { ...style, width: containerWidth.get(), left: 0 }
            : style
        }
        {...props}
      >
        <div
          data-slot="sidebar-viewport"
          className={useMotionCollapse ? "size-full overflow-hidden" : "size-full"}
        >
          <div
            data-sidebar="sidebar"
            data-slot="sidebar-inner"
            className={`flex h-full flex-col ${
              useMotionCollapse ? "w-(--sidebar-width) shrink-0" : "w-full"
            }${variant !== "floating" ? " bg-sidebar" : ""}`}
          >
            {variant === "floating" ? (
              <SidebarGlassSurface className="size-full rounded-[var(--sidebar-radius,var(--radius-2xl))]">
                {children}
              </SidebarGlassSurface>
            ) : (
              children
            )}
          </div>
        </div>
        {edgeOverlay}
      </div>
    </div>
  );
}

const SIDEBAR_TRIGGER_CLASS =
  "bg-transparent hover:bg-transparent focus-visible:bg-transparent active:bg-transparent aria-expanded:bg-transparent focus-visible:border-[var(--sidebar-tool-outline)] focus-visible:ring-2 focus-visible:ring-[var(--sidebar-tool-outline)]";
const SIDEBAR_RAIL_CLASS =
  "absolute inset-y-0 z-20 hidden w-4 transition-[background-color,transform] duration-200 ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] after:transition-colors after:duration-200 hover:after:bg-sidebar-border sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2 in-data-[side=left]:cursor-w-resize in-data-[side=right]:cursor-e-resize [[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar [[data-side=left][data-collapsible=offcanvas]_&]:-right-2 [[data-side=right][data-collapsible=offcanvas]_&]:-left-2";

function SidebarTrigger({
  className,
  onClick,
  label = "Toggle sidebar",
  ...props
}: React.ComponentProps<typeof Button> & { label?: string }) {
  const { panelAvailable, panelOpen, toggleSidebar } = useSidebar();

  if (!panelAvailable) return null;

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-sm"
      iconTone="chrome"
      data-auto-tone={props.iconTone ? "off" : "on"}
      className={className ? cn(SIDEBAR_TRIGGER_CLASS, className) : SIDEBAR_TRIGGER_CLASS}
      onClick={(event) => {
        onClick?.(event);
        toggleSidebar();
      }}
      {...props}
    >
      <PanelLeftGlyph open={panelOpen} />
      <span className="sr-only">{label}</span>
    </Button>
  );
}

function SidebarRail({
  className,
  label = "Toggle sidebar",
  ...props
}: React.ComponentProps<"button"> & { label?: string }) {
  const { toggleSidebar } = useSidebarActions();

  return (
    <button
      data-sidebar="rail"
      data-slot="sidebar-rail"
      aria-label={label}
      tabIndex={-1}
      onClick={toggleSidebar}
      title={label}
      className={className ? cn(SIDEBAR_RAIL_CLASS, className) : SIDEBAR_RAIL_CLASS}
      {...props}
    />
  );
}

// --sidebar-width in px, whatever unit it was written in.
//
// A custom property's computed value is NOT resolved to absolute units — it is
// the token stream after var() substitution — so `getComputedStyle` hands back
// the literal "16rem" of SIDEBAR_WIDTH, and a bare parseFloat reads that as 16
// and clamps the very first resize to `min`. The app never sees it because
// project-shell writes `${sidebar.width}px`, but the default is the default and
// a resize that only works on one mounting is a trap for the next one.
const sidebarWidthPx = (wrapper: HTMLElement) => {
  const raw = getComputedStyle(wrapper)
    .getPropertyValue("--sidebar-width")
    .trim();
  const value = parseFloat(raw);
  if (Number.isNaN(value)) return 256;
  if (!raw.endsWith("rem")) return value;
  const rootSize = parseFloat(
    getComputedStyle(document.documentElement).fontSize
  );
  return value * (Number.isNaN(rootSize) ? 16 : rootSize);
};

// Drag the sidebar's right edge to resize it; a click without a drag toggles
// the sidebar (same affordance the rail used to give). During a drag we write
// --sidebar-width straight onto the wrapper element so the resize tracks the
// cursor at 60fps without re-rendering React on every frame; the final value is
// committed to state on release for persistence.
function SidebarResizeHandle({
  min,
  max,
  onCommit,
  className,
  ...props
}: Omit<React.ComponentProps<"button">, "onPointerDown"> & {
  min: number;
  max: number;
  onCommit: (width: number) => void;
}) {
  const { state, isMobile, toggleSidebar } = useSidebar();
  const ref = React.useRef<HTMLButtonElement>(null);
  // Mirrors --sidebar-width purely so the separator can REPORT its value. The
  // var on the wrapper stays the source of truth — the drag writes there at
  // 60fps without a React commit — and this only has to be right at the moment
  // a screen reader reads it, so it is seeded on mount and refreshed whenever
  // this handle changes the width itself.
  const [reportedWidth, setReportedWidth] = React.useState<number | null>(null);
  React.useEffect(() => {
    const wrapper = ref.current?.closest<HTMLElement>(
      '[data-slot="sidebar-wrapper"]'
    );
    if (!wrapper) return;
    setReportedWidth(sidebarWidthPx(wrapper));
  }, [state]);

  const activateResize = useDragActivation()
  const touchPress = React.useRef(false)
  const endDrag = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => endDrag.current?.(), []);

  if (isMobile) return null;

  const expanded = state === "expanded";

  const handlePointerDown = (press: React.PointerEvent<HTMLButtonElement>) => {
    touchPress.current = press.pointerType === "touch"
    activateResize(press, (event, target) => {
      touchPress.current = false
      if (event.button !== 0 || endDrag.current) return;
      if (event.pointerType !== "touch") event.preventDefault();

      const wrapper = target.closest<HTMLElement>(
        '[data-slot="sidebar-wrapper"]'
      );
      if (!wrapper) return;

      const startX = event.clientX;
      const startWidth = sidebarWidthPx(wrapper);
      let latest = startWidth;
      let moved = false;

      const onMove = (moveEvent: PointerEvent) => {
        const delta = moveEvent.clientX - startX;
        if (Math.abs(delta) > 4) moved = true;
        if (!expanded) return;
        latest = Math.min(max, Math.max(min, startWidth + delta));
        wrapper.style.setProperty("--sidebar-width", `${latest}px`);
      };

      endDrag.current = beginPanelResize({ pointerId: event.pointerId, currentTarget: target }, onMove, (released) => {
        endDrag.current = null;
        if (!moved && released) {
          toggleSidebar();
        } else if (moved && expanded) {
          setReportedWidth(latest);
          onCommit(latest);
        } else if (moved && released) {
          toggleSidebar();
        }
      });
    });
  };

  // The width, reachable without a pointer. The collapse this handle also
  // performs already has a keyboard route (the b16 trigger), but the WIDTH had
  // none — drag was the only way to set it. Window-splitter keys: arrows point
  // the way the panel grows (right widens, since the panel is on the left),
  // Home/End jump to the clamps, and Enter/Space does what a click without a
  // drag does. From collapsed there is no width to change, so every key that
  // would resize expands instead — the same answer the drag gives.
  const RESIZE_STEP = 16;
  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleSidebar();
      return;
    }
    const wrapper = event.currentTarget.closest<HTMLElement>(
      '[data-slot="sidebar-wrapper"]'
    );
    if (!wrapper) return;
    const current = sidebarWidthPx(wrapper);
    const next =
      event.key === "ArrowRight"
        ? current + RESIZE_STEP
        : event.key === "ArrowLeft"
          ? current - RESIZE_STEP
          : event.key === "End"
            ? max
            : event.key === "Home"
              ? min
              : null;
    if (next === null) return;
    event.preventDefault();
    if (!expanded) {
      toggleSidebar();
      return;
    }
    const clamped = Math.min(max, Math.max(min, next));
    wrapper.style.setProperty("--sidebar-width", `${clamped}px`);
    setReportedWidth(clamped);
    onCommit(clamped);
  };

  return (
    <button
      ref={ref}
      data-sidebar="resize-handle"
      data-slot="sidebar-resize-handle"
      data-panel-edge="right"
      // Only a separator while there is a width to separate. Collapsed, the one
      // thing it does is expand, so it stays a plain button and does not claim a
      // value it has not got.
      {...(expanded
        ? {
            role: "separator" as const,
            "aria-orientation": "vertical" as const,
            "aria-label": "Resize sidebar",
            ...(reportedWidth !== null
              ? {
                  "aria-valuenow": Math.round(reportedWidth),
                  "aria-valuemin": min,
                  "aria-valuemax": max,
                }
              : {}),
          }
        : { "aria-label": "Expand sidebar" })}
      onPointerDown={handlePointerDown}
      onClick={() => { const tap = touchPress.current; touchPress.current = false; if (tap) toggleSidebar() }}
      onKeyDown={handleKeyDown}
      title={
        expanded
          ? "Drag to resize · arrow keys to nudge · click to collapse"
          : "Expand sidebar"
      }
      className={
        className
          ? cn(
              "absolute inset-y-0 right-0 z-30 hidden w-2.5 outline-none sm:block",
              resizeStyles.handle,
              expanded ? "cursor-col-resize" : "cursor-e-resize",
              className
            )
          : `absolute inset-y-0 right-0 z-30 hidden w-2.5 outline-none sm:block${
              resizeStyles.handle ? ` ${resizeStyles.handle}` : ""
            } ${expanded ? "cursor-col-resize" : "cursor-e-resize"}`
      }
      {...props}
    />
  );
}

const SIDEBAR_INSET_CLASS =
  "relative flex w-full flex-1 flex-col bg-background md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-2xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2";
const SIDEBAR_INPUT_CLASS = "h-8 w-full bg-input/50 shadow-none";
const SIDEBAR_HEADER_CLASS =
  "flex flex-col gap-2 p-2 [--radius:var(--nav-radius-item)]";
const SIDEBAR_FOOTER_CLASS = "flex flex-col gap-2 p-2";
const SIDEBAR_SEPARATOR_CLASS = "mx-2 w-auto bg-sidebar-border";
const SIDEBAR_CONTENT_CLASS =
  "no-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-auto [--radius:var(--nav-radius-item)] group-data-[collapsible=icon]:overflow-hidden";
const SIDEBAR_GROUP_CLASS = "relative flex w-full min-w-0 flex-col p-2";
const SIDEBAR_GROUP_LABEL_CLASS =
  "flex h-8 shrink-0 items-center rounded-[var(--nav-radius-item)] px-3 text-xs font-medium text-sidebar-muted-foreground ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-200 ease-linear group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0";
const SIDEBAR_GROUP_ACTION_CLASS =
  "absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-[var(--nav-radius-item)] p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-current";
const SIDEBAR_GROUP_CONTENT_CLASS = "w-full text-sm";
const SIDEBAR_MENU_CLASS = "flex w-full min-w-0 flex-col gap-0.5";
const SIDEBAR_MENU_ITEM_CLASS = styles.menuItem
  ? `group/menu-item relative ${styles.menuItem}`
  : "group/menu-item relative";
const SIDEBAR_MENU_ACTION_BASE =
  "absolute top-1.5 right-1 flex aspect-square w-5 items-center justify-center rounded-[var(--nav-radius-item)] p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-hover-foreground peer-data-[size=default]/menu-button:top-2 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 after:absolute after:-inset-2 hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-current";
const SIDEBAR_MENU_ACTION_HOVER = `${SIDEBAR_MENU_ACTION_BASE} group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 md:opacity-0`;
const SIDEBAR_MENU_BADGE_CLASS =
  "pointer-events-none absolute right-1 flex h-5 min-w-5 items-center justify-center rounded-[var(--nav-radius-item)] px-1 text-xs font-medium text-sidebar-foreground tabular-nums select-none group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-hover-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 peer-data-active/menu-button:text-sidebar-accent-foreground";
const SIDEBAR_MENU_SKELETON_CLASS =
  "flex h-8 items-center gap-2 rounded-[var(--nav-radius-item)] px-2";
const SIDEBAR_MENU_SUB_CLASS =
  "mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-3 py-0.5 group-data-[collapsible=icon]:hidden";
const SIDEBAR_MENU_SUB_ITEM_CLASS = "group/menu-sub-item relative";
const SIDEBAR_MENU_SUB_BUTTON_CLASS =
  "flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-[var(--nav-radius-item)] px-3 text-sidebar-foreground ring-sidebar-ring outline-hidden group-data-[collapsible=icon]:hidden hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:ring-2 active:bg-sidebar-hover active:text-sidebar-hover-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-sm data-[size=sm]:text-xs data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-active:hover:bg-sidebar-accent data-active:hover:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-current";

function SidebarInset({ className, ...props }: React.ComponentProps<"main">) {
  return (
    <main
      data-slot="sidebar-inset"
      className={className ? cn(SIDEBAR_INSET_CLASS, className) : SIDEBAR_INSET_CLASS}
      {...props}
    />
  );
}

function SidebarInput({
  className,
  ...props
}: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="sidebar-input"
      data-sidebar="input"
      className={className ? cn(SIDEBAR_INPUT_CLASS, className) : SIDEBAR_INPUT_CLASS}
      {...props}
    />
  );
}

function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={className ? cn(SIDEBAR_HEADER_CLASS, className) : SIDEBAR_HEADER_CLASS}
      {...props}
    />
  );
}

function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      className={className ? cn(SIDEBAR_FOOTER_CLASS, className) : SIDEBAR_FOOTER_CLASS}
      {...props}
    />
  );
}

function SidebarSeparator({
  className,
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="sidebar-separator"
      data-sidebar="separator"
      className={className ? cn(SIDEBAR_SEPARATOR_CLASS, className) : SIDEBAR_SEPARATOR_CLASS}
      {...props}
    />
  );
}

function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      className={className ? cn(SIDEBAR_CONTENT_CLASS, className) : SIDEBAR_CONTENT_CLASS}
      {...props}
    />
  );
}

function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      className={className ? cn(SIDEBAR_GROUP_CLASS, className) : SIDEBAR_GROUP_CLASS}
      {...props}
    />
  );
}

function SidebarGroupLabel({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "div";

  return (
    <Comp
      data-slot="sidebar-group-label"
      data-sidebar="group-label"
      className={
        className ? cn(SIDEBAR_GROUP_LABEL_CLASS, className) : SIDEBAR_GROUP_LABEL_CLASS
      }
      {...props}
    />
  );
}

function SidebarGroupAction({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="sidebar-group-action"
      data-sidebar="group-action"
      className={
        className ? cn(SIDEBAR_GROUP_ACTION_CLASS, className) : SIDEBAR_GROUP_ACTION_CLASS
      }
      {...props}
    />
  );
}

function SidebarGroupContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group-content"
      data-sidebar="group-content"
      className={
        className ? cn(SIDEBAR_GROUP_CONTENT_CLASS, className) : SIDEBAR_GROUP_CONTENT_CLASS
      }
      {...props}
    />
  );
}

function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={className ? cn(SIDEBAR_MENU_CLASS, className) : SIDEBAR_MENU_CLASS}
      {...props}
    />
  );
}

function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={
        className ? cn(SIDEBAR_MENU_ITEM_CLASS, className) : SIDEBAR_MENU_ITEM_CLASS
      }
      {...props}
    />
  );
}

const sidebarMenuButtonVariants = /* @__PURE__ */ cva(
  "peer/menu-button group/menu-button flex w-full items-center gap-2 overflow-hidden rounded-[var(--nav-radius-item)] px-3 py-2 text-left text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-hover hover:text-sidebar-hover-foreground focus-visible:ring-2 active:bg-sidebar-hover active:text-sidebar-hover-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-open:hover:bg-sidebar-hover data-open:hover:text-sidebar-hover-foreground data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground data-active:hover:bg-sidebar-accent data-active:hover:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-current [&>span:last-child]:truncate",
  {
    variants: {
      variant: {
        default: "hover:bg-sidebar-hover hover:text-sidebar-hover-foreground",
        outline:
          "bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-hover hover:text-sidebar-hover-foreground hover:shadow-[0_0_0_1px_var(--sidebar-hover)]",
      },
      size: {
        default: "h-9 text-sm",
        sm: "h-8 text-xs",
        lg: "h-14 px-3 text-sm group-data-[collapsible=icon]:p-0!",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

const sidebarMenuButtonCache = /* @__PURE__ */ new Map<string, string>();
const MAX_SIDEBAR_MENU_BUTTON_CACHE = 32;

function getSidebarMenuButtonBaseClass(
  variant: VariantProps<typeof sidebarMenuButtonVariants>["variant"],
  size: VariantProps<typeof sidebarMenuButtonVariants>["size"]
) {
  const key = `${variant === null ? "\x01" : (variant ?? "default")}\0${
    size === null ? "\x01" : (size ?? "default")
  }`;
  let cached = sidebarMenuButtonCache.get(key);
  if (cached === undefined) {
    cached = cn(sidebarMenuButtonVariants({ variant, size }));
    if (sidebarMenuButtonCache.size < MAX_SIDEBAR_MENU_BUTTON_CACHE) {
      sidebarMenuButtonCache.set(key, cached);
    }
  }
  return cached;
}

function SidebarMenuButtonTooltip({
  tooltip,
  children,
}: {
  tooltip: string | React.ComponentProps<typeof TooltipContent>;
  children: React.ReactElement;
}) {
  const { isMobile, state } = useSidebar();
  const tooltipProps = typeof tooltip === "string" ? { children: tooltip } : tooltip;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side="right"
        align="center"
        hidden={state !== "collapsed" || isMobile}
        {...tooltipProps}
      />
    </Tooltip>
  );
}

function SidebarMenuButton({
  asChild = false,
  isActive = false,
  variant = "default",
  size = "default",
  tooltip,
  className,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  isActive?: boolean;
  tooltip?: string | React.ComponentProps<typeof TooltipContent>;
} & VariantProps<typeof sidebarMenuButtonVariants>) {
  const Comp = asChild ? Slot.Root : "button";
  // Subscribe only to stable actions context to preserve the missing-provider
  // throw without re-rendering every menu item when `open`/`state` toggles.
  useSidebarActions();

  const baseClass = getSidebarMenuButtonBaseClass(variant, size);
  const button = (
    <Comp
      data-slot="sidebar-menu-button"
      data-sidebar="menu-button"
      data-size={size}
      data-active={isActive}
      className={className ? cn(baseClass, className) : baseClass}
      {...props}
    />
  );

  if (!tooltip) {
    return button;
  }

  return (
    <SidebarMenuButtonTooltip tooltip={tooltip}>{button}</SidebarMenuButtonTooltip>
  );
}

function SidebarMenuAction({
  className,
  asChild = false,
  showOnHover = false,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  showOnHover?: boolean;
}) {
  const Comp = asChild ? Slot.Root : "button";
  const baseClass = showOnHover ? SIDEBAR_MENU_ACTION_HOVER : SIDEBAR_MENU_ACTION_BASE;

  return (
    <Comp
      data-slot="sidebar-menu-action"
      data-sidebar="menu-action"
      className={className ? cn(baseClass, className) : baseClass}
      {...props}
    />
  );
}

function SidebarMenuBadge({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-menu-badge"
      data-sidebar="menu-badge"
      className={
        className ? cn(SIDEBAR_MENU_BADGE_CLASS, className) : SIDEBAR_MENU_BADGE_CLASS
      }
      {...props}
    />
  );
}

function SidebarMenuSkeleton({
  className,
  showIcon = false,
  ...props
}: React.ComponentProps<"div"> & {
  showIcon?: boolean;
}) {
  // Random width between 50 to 90%.
  const [width] = React.useState(() => {
    return `${Math.floor(Math.random() * 40) + 50}%`;
  });

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      data-sidebar="menu-skeleton"
      className={
        className ? cn(SIDEBAR_MENU_SKELETON_CLASS, className) : SIDEBAR_MENU_SKELETON_CLASS
      }
      {...props}
    >
      {showIcon && (
        <Skeleton
          shape="surface"
          className="size-4"
          data-sidebar="menu-skeleton-icon"
        />
      )}
      <Skeleton
        className="h-4 max-w-(--skeleton-width) flex-1"
        data-sidebar="menu-skeleton-text"
        style={
          {
            "--skeleton-width": width,
          } as React.CSSProperties
        }
      />
    </div>
  );
}

function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      data-sidebar="menu-sub"
      className={
        className ? cn(SIDEBAR_MENU_SUB_CLASS, className) : SIDEBAR_MENU_SUB_CLASS
      }
      {...props}
    />
  );
}

function SidebarMenuSubItem({
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      className={
        className ? cn(SIDEBAR_MENU_SUB_ITEM_CLASS, className) : SIDEBAR_MENU_SUB_ITEM_CLASS
      }
      {...props}
    />
  );
}

function SidebarMenuSubButton({
  asChild = false,
  size = "md",
  isActive = false,
  className,
  ...props
}: React.ComponentProps<"a"> & {
  asChild?: boolean;
  size?: "sm" | "md";
  isActive?: boolean;
}) {
  const Comp = asChild ? Slot.Root : "a";

  return (
    <Comp
      data-slot="sidebar-menu-sub-button"
      data-sidebar="menu-sub-button"
      data-size={size}
      data-active={isActive}
      className={
        className
          ? cn(SIDEBAR_MENU_SUB_BUTTON_CLASS, className)
          : SIDEBAR_MENU_SUB_BUTTON_CLASS
      }
      {...props}
    />
  );
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarResizeHandle,
  SidebarSeparator,
  SidebarTrigger,
  useOptionalSidebar,
  useSidebar,
  useSidebarReflow,
};
