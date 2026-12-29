import assert from "node:assert/strict"
import { fileURLToPath } from "node:url"
import test from "node:test"
import ts from "typescript"

test("the React entry exposes typed primitives to strict NodeNext consumers", () => {
  const fixture = fileURLToPath(new URL("./public-consumer.mts", import.meta.url))
  const options = {
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    target: ts.ScriptTarget.ES2023,
    strict: true,
    noEmit: true,
  }
  const host = ts.createCompilerHost(options)
  const readFile = host.readFile
  host.readFile = (name) => name === fixture ? `
    import { createElement, type ComponentProps, type JSX } from "react"
    import { AppMotionProvider, Button, NavSwapStaticProvider, TabStrip } from "@phil8-li/open-design-system/react"
    import { validateTree, type Registry, type RegistryIssue, type RegistryIssueCode, type RegistrySemanticIssue } from "@phil8-li/open-design-system/registry/validate"
    import { DocumentLink, type LinkedDocument } from "@phil8-li/open-design-system/react/document-link"
    import { ProposalBlock, type ProposalPart } from "@phil8-li/open-design-system/react/proposal-block"
    const documents: readonly LinkedDocument[] = [{ title: "Map", href: "#map" }]
    const parts: readonly ProposalPart[] = [{ kind: "table", columns: ["Item"], rows: [["Map"]] }]
    export const link = createElement(DocumentLink, { documents, header: true })
    export const proposal = createElement(ProposalBlock, {
      label: "List", state: "ready", parts, primary: { label: "Add", onSelect() {} }, onUndo() {},
    })
    // @ts-expect-error A to-do needs its completion state.
    const incomplete: ProposalPart = { kind: "todo", text: "Pack" }
    declare const registry: Registry
    const legacy: RegistryIssue[] = validateTree({}, registry)
    const limited: RegistryIssue[] = validateTree({}, registry, { maxNodes: 10 })
    const extended: (RegistryIssue | RegistrySemanticIssue)[] = validateTree({}, registry, { semantic: { previous: {} } })
    // @ts-expect-error Legacy exhaustive switches do not need to handle semantic codes.
    const duplicate: RegistryIssueCode = "ODS_SELECTION_DUPLICATE"
    // @ts-expect-error Opting in also opts in to the additional issue types.
    const strict: RegistryIssue[] = validateTree({}, registry, { semantic: true })
    declare const options: { maxDepth?: number; semantic?: boolean }
    // @ts-expect-error Make the opt-in explicit before assuming the legacy result type.
    const ambiguous: RegistryIssue[] = validateTree({}, registry, options)
    const button = createElement(Button, { variant: "ghost" }, "New note")
    export const wrapped = createElement(AppMotionProvider, {
      children: createElement(NavSwapStaticProvider, { nonce: 0, children: button }),
    })
    export type TabStripProps = ComponentProps<typeof TabStrip>
    const invalid: ComponentProps<typeof Button> = {
      // @ts-expect-error Variants come from the design system.
      variant: "unregistered",
    }
  ` : readFile(name)

  const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram([fixture], options, host))
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: (name) => name,
    getCurrentDirectory: () => process.cwd(),
    getNewLine: () => "\n",
  }))
})

test("mobile and liquid-glass entries expose strict NodeNext types", () => {
  const fixture = fileURLToPath(new URL("./public-mobile-consumer.mts", import.meta.url))
  const options = {
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    target: ts.ScriptTarget.ES2023,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
  }
  const host = ts.createCompilerHost(options)
  const readFile = host.readFile
  host.readFile = (name) => name === fixture ? `
    import { createElement, type ComponentProps, type JSX } from "react"
    import {
      DuoSplitView,
      FloatingTabBar,
      MobileHostProvider,
      MobileList,
      MobileListItem,
      MobileNavHeader,
      MobileSegmentedControl,
      MobileSheet,
      MobileTextField,
      MobileVoiceConfirmationPanel,
      MobileVoiceRecorder,
      getDevicePosture,
      useDevicePosture,
      useIsMobile,
      useMobileHost,
      useMobileViewport,
      type DevicePosture,
      type MobileChoice,
      type MobileHostConfig,
      type MobileNavigationHostMode,
      type MobileVoiceCaptureMode,
      type MobileVoiceError,
      type MobileVoiceGap,
      type MobileVoiceProgress,
      type MobileVoiceResult,
      type MobileVoiceRetryContext,
      type MobileVoiceSampleRange,
      type MobileVoiceState,
    } from "@phil8-li/open-design-system/react/mobile"
    import {
      LiquidGlassActionButton,
      LiquidGlassBar,
      LiquidGlassPill,
      type LiquidGlassBarProps,
    } from "@phil8-li/open-design-system/react/liquid-glass"
    import { FloatingTabBar as LeanTabBar, MobileSegmentedControl as LeanSegmented } from "@phil8-li/open-design-system/react/mobile-controls"
    import { MobileSheet as LeanSheet } from "@phil8-li/open-design-system/react/mobile-sheet"
    import { MobileList as LeanList, MobileListItem as LeanListItem } from "@phil8-li/open-design-system/react/mobile-list"
    import { MobileTextField as LeanTextField } from "@phil8-li/open-design-system/react/mobile-text-field"
    import { MobileVoiceRecorder as LeanVoice, useLongPress } from "@phil8-li/open-design-system/react/mobile-voice"
    import { MobileHostProvider as LeanHost, useMobileHost as useLeanHost } from "@phil8-li/open-design-system/react/mobile-host"
    import { getDevicePosture as getLeanPosture, useDevicePosture as useLeanPosture } from "@phil8-li/open-design-system/react/device-posture"

    const items: readonly MobileChoice[] = [{ value: "a", label: "All" }, { value: "b", label: "Saved", disabled: true }]
    const mode: MobileNavigationHostMode = "native-container"
    const hostConfig: MobileHostConfig = {
      mode,
      keyboardInset: 300,
      safeAreaInsets: { top: 44, bottom: 34 },
      onTitleChange: (title: string) => { void title },
      onBackAction: () => {},
    }
    const posture: DevicePosture = getDevicePosture()
    const voiceErr: MobileVoiceError = "permission-denied"
    const voiceState: MobileVoiceState = "review"
    const voiceResult: MobileVoiceResult = { transcript: "Hello", durationMs: 1200 }
    const captureMode: MobileVoiceCaptureMode = "toggle"
    const sampleRange: MobileVoiceSampleRange = { startSample: 0, endSample: 16000 }
    const voiceGap: MobileVoiceGap = { startSample: 16000, endSample: 32000, reason: "timeout", retryHint: "Retry segment 2" }
    const voiceProgress: MobileVoiceProgress = {
      recordingId: "rec-1",
      state: "recording",
      inputRange: sampleRange,
      confirmedRange: sampleRange,
      pendingTail: { startSample: 16000, endSample: 16000 },
      gaps: [voiceGap],
      segmentIndex: 1,
      elapsedMs: 1000,
      retryFromSample: 16000,
      partialText: "tail",
      finalText: "confirmed",
    }
    const glassProps: LiquidGlassBarProps = { refraction: true, role: "toolbar" }

    export const view = createElement(
      MobileHostProvider,
      hostConfig,
      createElement(DuoSplitView, {
        master: createElement("div", null, "Summary"),
        compactPane: "detail",
        children: [
          createElement(MobileNavHeader, { key: "h", title: "Notes", inlineHeading: false }),
          createElement(MobileSegmentedControl, { key: "s", label: "Filter", items, value: "a", onValueChange: () => {} }),
          createElement(MobileTextField, { key: "t", label: "Quick note", clearable: true, onSubmit: () => {} }),
          createElement(MobileList, {
            key: "l",
            label: "Notes",
            emptyMessage: "Empty",
            children: createElement(MobileListItem, { title: "Item", secondaryAction: { label: "Save", onClick: () => {} } }),
          }),
        ],
      }),
      createElement(FloatingTabBar, { label: "Primary", items, value: "a", onValueChange: () => {} }),
      createElement(MobileSheet, {
        open: false,
        onOpenChange: () => {},
        title: "Voice",
        defaultDetent: "medium",
        children: [
          createElement(MobileVoiceRecorder, {
            key: "r",
            captureMode,
            allowLock: true,
            maxDurationMs: 600000,
            progress: voiceProgress,
            onStop: () => voiceResult,
            onRetryTranscription: (_signal: AbortSignal, ctx?: MobileVoiceRetryContext) => ({
              transcript: voiceResult.transcript,
              durationMs: ctx?.durationMs,
            }),
          }),
          createElement(MobileVoiceConfirmationPanel, {
            key: "c",
            transcript: voiceResult.transcript,
            error: voiceErr,
            transcribing: false,
            progress: voiceProgress,
            resetKey: 1,
            onRetryTranscription: () => {},
            onConfirm: () => {},
            onReRecord: () => {},
            onCancel: () => {},
          }),
        ],
      }),
      createElement(LiquidGlassBar, glassProps, createElement(LiquidGlassPill, null, posture)),
      createElement(LiquidGlassActionButton, { "aria-label": "Voice" }, voiceState),
    )

    export const lean = {
      LeanTabBar, LeanSegmented, LeanSheet, LeanList, LeanListItem, LeanTextField, LeanVoice, LeanHost,
      useLongPress, useLeanHost, getLeanPosture, useLeanPosture, useDevicePosture, useIsMobile, useMobileHost, useMobileViewport,
    }
    // Backwards compatibility: FloatingTabBar must stay assignable to JSX.Element (non-null).
    export const legacyTabBarElement: JSX.Element = FloatingTabBar({ label: "Primary", items, value: "a", onValueChange: () => {} })

    const badHost: ComponentProps<typeof MobileHostProvider> = {
      // @ts-expect-error Only "browser" and "native-container" are valid host modes.
      mode: "embedded",
    }
    const badSheet: ComponentProps<typeof MobileSheet> = {
      open: true,
      onOpenChange: () => {},
      title: "Bad",
      children: null,
      // @ts-expect-error Detents are restricted to "medium" or "large".
      defaultDetent: "small",
    }
    const badVoice: ComponentProps<typeof MobileVoiceConfirmationPanel> = {
      onConfirm: () => {},
      onReRecord: () => {},
      onCancel: () => {},
      // @ts-expect-error Error codes come from MobileVoiceError.
      error: "network-timeout",
    }
    const badGlass: LiquidGlassBarProps = {
      // @ts-expect-error refraction is a boolean flag.
      refraction: "always",
    }
    void badHost; void badSheet; void badVoice; void badGlass
  ` : readFile(name)

  const diagnostics = ts.getPreEmitDiagnostics(ts.createProgram([fixture], options, host))
  assert.equal(diagnostics.length, 0, ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: (name) => name,
    getCurrentDirectory: () => process.cwd(),
    getNewLine: () => "\n",
  }))
})
