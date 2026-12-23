"use client";
import {
  useLongPress
} from "./chunk-53FOPQWU.js";
import {
  MobileTextField
} from "./chunk-2BSLMGDP.js";
import {
  useImeGuard
} from "./chunk-42VIIGBL.js";

// src/components/mobile/voice-recorder.tsx
import * as React from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var messages = {
  "permission-denied": "Microphone permission denied.",
  "no-speech": "No speech detected.",
  "too-short": "Recording too short.",
  "transcription-failed": "Could not transcribe the recording.",
  unavailable: "Recording unavailable."
};
function toFiniteSeconds(durationMs) {
  if (typeof durationMs !== "number" || !Number.isFinite(durationMs)) return null;
  return Math.max(0, Math.floor(durationMs / 1e3));
}
function formatSeconds(seconds) {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor(seconds % 3600 / 60);
  const secs = seconds % 60;
  const pad = (value) => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
}
function resolveErrorMessage(code) {
  return Object.hasOwn(messages, code) ? messages[code] : messages["transcription-failed"];
}
function computeProgressRatio(progress) {
  if (!progress) return void 0;
  if (typeof progress.ratio === "number" && Number.isFinite(progress.ratio)) {
    return Math.min(1, Math.max(0, progress.ratio));
  }
  if (progress.inputRange && progress.confirmedRange) {
    const total = progress.inputRange.endSample - progress.inputRange.startSample;
    const done = progress.confirmedRange.endSample - progress.confirmedRange.startSample;
    if (Number.isFinite(total) && total > 0 && Number.isFinite(done)) {
      return Math.min(1, Math.max(0, done / total));
    }
  }
  return void 0;
}
function computeProgressWarning(progress, elapsedMs, maxDurationMs) {
  if (progress?.warning) return progress.warning;
  const firstGap = progress?.gaps?.[0];
  if (firstGap) {
    const count = progress.gaps.length;
    return firstGap.retryHint || `${count} audio ${count === 1 ? "segment" : "segments"} need retry.`;
  }
  if (typeof maxDurationMs === "number" && Number.isFinite(maxDurationMs) && maxDurationMs > 0 && typeof elapsedMs === "number" && Number.isFinite(elapsedMs)) {
    if (elapsedMs >= maxDurationMs) return "Maximum duration reached.";
    if (elapsedMs >= maxDurationMs * 0.85) return `Approaching ${formatSeconds(Math.floor(maxDurationMs / 1e3))} limit.`;
  }
  return void 0;
}
function formatProgressMeta(progress, ratio) {
  const parts = [];
  if (ratio !== void 0) parts.push(`${Math.round(ratio * 100)}%`);
  if (typeof progress?.segmentIndex === "number" && Number.isFinite(progress.segmentIndex) && progress.segmentIndex >= 0) {
    if (typeof progress.totalSegments === "number" && Number.isFinite(progress.totalSegments) && progress.totalSegments > 0) {
      parts.push(`Segment ${Math.min(progress.segmentIndex + 1, progress.totalSegments)} of ${progress.totalSegments}`);
    } else if (progress.state === "completed") {
      parts.push(`${progress.segmentIndex} ${progress.segmentIndex === 1 ? "segment" : "segments"}`);
    } else {
      parts.push(`Segment ${progress.segmentIndex + 1}`);
    }
  }
  return parts.join(" \xB7 ");
}
function formatLivePreview(progress) {
  if (!progress) return "";
  return [progress.finalText?.trim(), progress.partialText?.trim()].filter(Boolean).join(" ");
}
function ConfirmationPanelBody({
  transcript = "",
  durationMs,
  error,
  submitting,
  transcribing,
  progress,
  resetKey,
  onTranscriptChange,
  onConfirm,
  onReRecord,
  onCancel,
  onRetry,
  onRetryTranscription,
  onTypeInstead,
  externalLiveRegions = false
}) {
  const [draft, setDraft] = React.useState(transcript);
  const [dirty, setDirty] = React.useState(false);
  const [typing, setTyping] = React.useState(false);
  const [prev, setPrev] = React.useState([
    transcript,
    error,
    resetKey
  ]);
  if (prev[0] !== transcript || prev[1] !== error || prev[2] !== resetKey) {
    const resetChanged = prev[2] !== resetKey;
    const transcriptChanged = prev[0] !== transcript;
    const errorChanged = prev[1] !== error;
    const hadError = prev[1] !== void 0;
    setPrev([transcript, error, resetKey]);
    if (resetChanged) {
      setDraft(transcript);
      setDirty(false);
      setTyping(false);
    } else {
      if (transcriptChanged && !dirty) setDraft(transcript);
      if (errorChanged && (!error || !hadError)) setTyping(false);
    }
  }
  const input = React.useRef(null);
  const retry = React.useRef(null);
  const cancel = React.useRef(null);
  const busy = Boolean(submitting || transcribing);
  const busyRef = React.useRef(busy);
  busyRef.current = busy;
  const actionToken = React.useRef(0);
  const activeToken = React.useRef(null);
  const asyncAction = React.useRef(false);
  const prevBusy = React.useRef(busy);
  const prevReset = React.useRef(resetKey);
  if (prevBusy.current && !busy || prevReset.current !== resetKey) {
    actionToken.current += 1;
    activeToken.current = null;
    asyncAction.current = false;
  }
  prevBusy.current = busy;
  prevReset.current = resetKey;
  function runGuarded(fn) {
    if (!fn || busyRef.current || activeToken.current !== null) return;
    const token = ++actionToken.current;
    activeToken.current = token;
    asyncAction.current = false;
    let res;
    try {
      res = fn();
    } catch (err) {
      if (activeToken.current === token) activeToken.current = null;
      throw err;
    }
    if (res && typeof res.then === "function") {
      asyncAction.current = true;
      const release = () => {
        if (activeToken.current === token) {
          activeToken.current = null;
          asyncAction.current = false;
        }
      };
      Promise.resolve(res).then(release, release);
    } else {
      queueMicrotask(() => {
        if (activeToken.current === token && !busyRef.current) {
          activeToken.current = null;
        }
      });
    }
  }
  const problem = !transcribing && !typing && error;
  const displayDurationMs = durationMs ?? progress?.elapsedMs;
  const seconds = toFiniteSeconds(displayDurationMs);
  const ratio = computeProgressRatio(progress);
  const progressMeta = formatProgressMeta(progress, ratio);
  const progressWarning = computeProgressWarning(progress, displayDurationMs);
  const livePreview = formatLivePreview(progress);
  const alertText = problem ? resolveErrorMessage(problem) : "";
  const statusText = transcribing ? progressMeta ? `Transcribing\u2026 ${progressMeta}` : "Transcribing\u2026" : submitting ? "Submitting\u2026" : "";
  React.useLayoutEffect(() => {
    const target = busy ? cancel : problem ? retry : input;
    target.current?.focus();
  }, [problem, busy]);
  const content = /* @__PURE__ */ jsxs(Fragment, { children: [
    !externalLiveRegions && /* @__PURE__ */ jsx("div", { className: problem ? "ods-mobile-live" : "ods-sr-only", "aria-live": "assertive", "aria-atomic": "true", children: problem && /* @__PURE__ */ jsx("p", { role: "alert", children: alertText }) }),
    transcribing ? /* @__PURE__ */ jsxs("div", { className: "ods-mobile-voice-progress", style: { display: "flex", flexDirection: "column", gap: 6, width: "100%" }, children: [
      seconds != null && /* @__PURE__ */ jsx("time", { dateTime: `PT${seconds}S`, children: formatSeconds(seconds) }),
      /* @__PURE__ */ jsx(
        "progress",
        {
          "aria-label": "Transcription progress",
          max: ratio !== void 0 ? 1 : void 0,
          value: ratio,
          style: { width: "100%" }
        }
      ),
      progressMeta && /* @__PURE__ */ jsx("small", { children: progressMeta }),
      progressWarning && /* @__PURE__ */ jsx("small", { children: progressWarning }),
      livePreview && /* @__PURE__ */ jsx("p", { className: "ods-mobile-voice-preview", children: livePreview })
    ] }) : problem ? /* @__PURE__ */ jsxs(Fragment, { children: [
      progressWarning && /* @__PURE__ */ jsx("small", { children: progressWarning }),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          disabled: busy,
          ref: retry,
          onClick: () => runGuarded(onRetryTranscription ?? onRetry ?? (() => {
            setDraft(transcript);
            setDirty(false);
            setTyping(false);
            onReRecord();
          })),
          children: "Retry"
        }
      ),
      /* @__PURE__ */ jsx("button", { type: "button", disabled: busy, onClick: () => {
        setTyping(true);
        onTypeInstead?.();
      }, children: "Type instead" }),
      onRetryTranscription && /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          disabled: busy,
          onClick: () => runGuarded(() => {
            setDraft(transcript);
            setDirty(false);
            setTyping(false);
            onReRecord();
          }),
          children: "Re-record"
        }
      )
    ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      seconds != null && /* @__PURE__ */ jsx("time", { dateTime: `PT${seconds}S`, children: formatSeconds(seconds) }),
      progressWarning && /* @__PURE__ */ jsx("small", { children: progressWarning }),
      /* @__PURE__ */ jsx(
        MobileTextField,
        {
          multiline: true,
          label: "Transcript",
          inputRef: input,
          value: draft,
          disabled: busy,
          onValueChange: (next) => {
            setDirty(true);
            if (!asyncAction.current && !busyRef.current) activeToken.current = null;
            setDraft(next);
            onTranscriptChange?.(next);
          },
          onSubmit: (text) => {
            if (text.trim()) runGuarded(() => onConfirm(text));
          }
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          disabled: busy,
          onClick: () => runGuarded(() => {
            setDraft(transcript);
            setDirty(false);
            setTyping(false);
            onReRecord();
          }),
          children: "Re-record"
        }
      )
    ] }),
    /* @__PURE__ */ jsx("button", { type: "button", ref: cancel, onClick: onCancel, children: "Cancel" }),
    !transcribing && !problem && /* @__PURE__ */ jsx("button", { type: "button", disabled: busy || !draft.trim(), onClick: () => runGuarded(() => onConfirm(draft)), children: "Confirm" }),
    !externalLiveRegions && /* @__PURE__ */ jsx("div", { className: statusText ? "ods-mobile-live" : "ods-sr-only", "aria-live": "polite", "aria-atomic": "true", children: statusText && /* @__PURE__ */ jsx("span", { role: "status", children: statusText }) })
  ] });
  if (externalLiveRegions) return content;
  return /* @__PURE__ */ jsx("div", { className: "ods-mobile-voice", "aria-busy": busy || void 0, children: content });
}
function MobileVoiceConfirmationPanel(props) {
  return /* @__PURE__ */ jsx(ConfirmationPanelBody, { ...props });
}
function MobileVoiceRecorder({
  holdDelayMs,
  cancelDistancePx = 64,
  captureMode = "hold",
  allowLock = false,
  maxDurationMs,
  progress,
  onShortPress,
  onStart,
  onStop,
  onRetryTranscription,
  onCancel,
  onConfirm,
  onStateChange
}) {
  const [state, setState] = React.useState("idle");
  const stateRef = React.useRef("idle");
  const [result, setResult] = React.useState({ transcript: "" });
  const [error, setError] = React.useState();
  const [hint, setHint] = React.useState("");
  const [transcribing, setTranscribing] = React.useState(false);
  const [locked, setLocked] = React.useState(false);
  const [elapsedMs, setElapsedMs] = React.useState(0);
  const [sessionKey, setSessionKey] = React.useState(0);
  const sliding = React.useRef(false);
  const held = React.useRef(false);
  const lockedRef = React.useRef(false);
  const container = React.useRef(null);
  const button = React.useRef(null);
  const session = React.useRef(null);
  const startTime = React.useRef(0);
  const started = React.useRef(void 0);
  const pendingAction = React.useRef(null);
  const hasCapturedAudio = React.useRef(false);
  const capturedDurationMs = React.useRef(void 0);
  const lastFailureStage = React.useRef(null);
  const lastConfirmText = React.useRef("");
  const ime = useImeGuard();
  const transition = React.useCallback((next) => {
    stateRef.current = next;
    setState(next);
  }, []);
  const recording = state === "recording" || state === "canceling";
  const reviewing = state === "review" || state === "error" || state === "submitting";
  const callbacks = React.useRef({ onStateChange, onCancel });
  React.useLayoutEffect(() => {
    callbacks.current = { onStateChange, onCancel };
  });
  React.useEffect(() => {
    callbacks.current.onStateChange?.(state);
  }, [state]);
  React.useLayoutEffect(() => () => session.current?.abort(), []);
  React.useEffect(() => {
    if (!recording) return;
    const tick = () => {
      const elapsed = performance.now() - startTime.current;
      if (Number.isFinite(elapsed)) setElapsedMs(Math.max(0, elapsed));
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [recording]);
  function fail(reason, signal, stage) {
    if (signal.aborted) return;
    press.reset();
    held.current = false;
    lockedRef.current = false;
    setLocked(false);
    session.current?.abort();
    pendingAction.current = null;
    setTranscribing(false);
    lastFailureStage.current = stage;
    const code = reason instanceof Error ? reason.name === "NotAllowedError" ? "permission-denied" : reason.message : reason;
    setError(typeof code === "string" && Object.hasOwn(messages, code) ? code : "transcription-failed");
    transition("error");
  }
  function start() {
    if (stateRef.current === "recording" || stateRef.current === "canceling" || pendingAction.current === "stop" || pendingAction.current === "retry-transcription" || pendingAction.current === "confirm") return;
    held.current = false;
    lockedRef.current = false;
    setLocked(false);
    pendingAction.current = null;
    hasCapturedAudio.current = false;
    capturedDurationMs.current = void 0;
    lastFailureStage.current = null;
    session.current?.abort();
    session.current = new AbortController();
    const { signal } = session.current;
    sliding.current = false;
    startTime.current = performance.now();
    setElapsedMs(0);
    setSessionKey((k) => k + 1);
    setTranscribing(false);
    setResult({ transcript: "" });
    setHint("");
    setError(void 0);
    transition("recording");
    try {
      started.current = Promise.resolve(onStart?.(signal)).catch((reason) => fail(reason, signal, "start"));
    } catch (reason) {
      fail(reason, signal, "start");
    }
  }
  function cancel() {
    press.reset();
    held.current = false;
    lockedRef.current = false;
    setLocked(false);
    pendingAction.current = null;
    hasCapturedAudio.current = false;
    capturedDurationMs.current = void 0;
    lastFailureStage.current = null;
    session.current?.abort();
    setSessionKey((k) => k + 1);
    setTranscribing(false);
    setResult({ transcript: "" });
    setError(void 0);
    transition("canceled");
    setHint("Recording canceled.");
    callbacks.current.onCancel?.();
  }
  function lockRecording() {
    if (stateRef.current !== "recording" && stateRef.current !== "canceling") return;
    if (lockedRef.current) return;
    press.reset();
    held.current = false;
    sliding.current = false;
    lockedRef.current = true;
    setLocked(true);
    transition("recording");
    setHint("Recording locked.");
  }
  async function stop() {
    if (pendingAction.current === "stop" || pendingAction.current === "retry-transcription" || pendingAction.current === "confirm") return;
    if (stateRef.current !== "recording" && stateRef.current !== "canceling") return;
    const signal = session.current?.signal;
    if (!signal || signal.aborted) return;
    press.reset();
    held.current = false;
    lockedRef.current = false;
    setLocked(false);
    pendingAction.current = "stop";
    const rawDuration = performance.now() - startTime.current;
    const durationMs = Number.isFinite(rawDuration) ? Math.max(0, rawDuration) : void 0;
    capturedDurationMs.current = durationMs;
    setTranscribing(true);
    transition("submitting");
    try {
      await started.current;
      if (signal.aborted) return;
      if (!onStop) return fail("unavailable", signal, "start");
      hasCapturedAudio.current = true;
      const next = await onStop(signal);
      if (signal.aborted) return;
      pendingAction.current = null;
      setTranscribing(false);
      const finalDuration = typeof next.durationMs === "number" && Number.isFinite(next.durationMs) ? next.durationMs : durationMs;
      capturedDurationMs.current = finalDuration;
      if (!next.transcript.trim()) {
        setResult((prev) => ({ ...prev, durationMs: finalDuration }));
        return fail("no-speech", signal, "stop");
      }
      setResult({ ...next, durationMs: finalDuration });
      transition("review");
    } catch (reason) {
      if (signal.aborted) return;
      setResult((prev) => ({ ...prev, durationMs: prev.durationMs ?? durationMs }));
      fail(reason, signal, "stop");
    }
  }
  async function retryTranscription() {
    if (!onRetryTranscription || !hasCapturedAudio.current || pendingAction.current === "stop" || pendingAction.current === "retry-transcription" || pendingAction.current === "confirm") return;
    if (stateRef.current !== "error") return;
    const prevError = error;
    session.current?.abort();
    session.current = new AbortController();
    const { signal } = session.current;
    pendingAction.current = "retry-transcription";
    setError(void 0);
    setTranscribing(true);
    transition("submitting");
    try {
      const next = await onRetryTranscription(signal, {
        durationMs: capturedDurationMs.current,
        retryFromSample: progress?.retryFromSample,
        error: prevError
      });
      if (signal.aborted) return;
      pendingAction.current = null;
      setTranscribing(false);
      const finalDuration = typeof next.durationMs === "number" && Number.isFinite(next.durationMs) ? next.durationMs : capturedDurationMs.current;
      capturedDurationMs.current = finalDuration;
      if (!next.transcript.trim()) {
        setResult((prev) => ({ ...prev, durationMs: finalDuration }));
        return fail("no-speech", signal, "stop");
      }
      setResult({ ...next, durationMs: finalDuration });
      transition("review");
    } catch (reason) {
      fail(reason, signal, "stop");
    }
  }
  async function confirm(text) {
    if (pendingAction.current === "confirm" || pendingAction.current === "stop" || pendingAction.current === "retry-transcription") return;
    if (stateRef.current !== "review" && stateRef.current !== "error") return;
    if (!text.trim()) return;
    session.current?.abort();
    session.current = new AbortController();
    const { signal } = session.current;
    pendingAction.current = "confirm";
    lastConfirmText.current = text;
    setTranscribing(false);
    setResult((previous) => ({ ...previous, transcript: text }));
    setError(void 0);
    transition("submitting");
    try {
      const res = onConfirm?.(text, signal);
      if (res && typeof res.then === "function") await res;
      if (signal.aborted) return;
      pendingAction.current = "confirmed";
      hasCapturedAudio.current = false;
      capturedDurationMs.current = void 0;
      lastFailureStage.current = null;
      setResult({ transcript: "" });
      setError(void 0);
      setHint("Confirmed.");
      transition("idle");
    } catch (reason) {
      fail(reason, signal, "confirm");
    }
  }
  const press = useLongPress({
    disabled: reviewing || captureMode === "toggle" || locked,
    holdDelayMs,
    onCancel: cancel,
    onLongPress() {
      start();
      held.current = true;
    },
    onArm() {
      transition("arming");
      setHint("");
    },
    onMove(dx, dy) {
      if (allowLock && !lockedRef.current && dy <= -cancelDistancePx && dx > -cancelDistancePx) {
        lockRecording();
        return;
      }
      sliding.current = dx <= -cancelDistancePx || !allowLock && dy <= -cancelDistancePx;
      transition(sliding.current ? "canceling" : "recording");
    },
    onRelease() {
      if (sliding.current) cancel();
      else void stop();
    },
    onShortPress() {
      transition("idle");
      setHint("Hold to record.");
      onShortPress?.();
    }
  });
  const interrupt = React.useCallback(cancel, [press.reset, transition]);
  React.useLayoutEffect(() => {
    if (state === "idle" || state === "canceled") return;
    const dialog = container.current?.closest("dialog");
    const onDialogClose = () => {
      if (!dialog || dialog.open) return;
      if (pendingAction.current === "confirm") {
        queueMicrotask(() => {
          if (!dialog.open && pendingAction.current === "confirm") interrupt();
        });
        return;
      }
      if (pendingAction.current === "confirmed") return;
      interrupt();
    };
    const observer = dialog && new MutationObserver(onDialogClose);
    if (dialog) observer?.observe(dialog, { attributeFilter: ["open"] });
    const watchWindow = recording && !held.current && !locked && captureMode === "hold";
    if (watchWindow) {
      window.addEventListener("blur", interrupt);
      window.addEventListener("orientationchange", interrupt);
    }
    return () => {
      observer?.disconnect();
      window.removeEventListener("blur", interrupt);
      window.removeEventListener("orientationchange", interrupt);
    };
  }, [state, recording, locked, captureMode, interrupt]);
  React.useLayoutEffect(() => {
    if (state === "canceled" || state === "recording" || state === "idle" && hint) button.current?.focus({ preventScroll: true });
  }, [state, hint]);
  function toggle() {
    if (pendingAction.current === "stop" || pendingAction.current === "retry-transcription" || pendingAction.current === "confirm") return;
    const current = stateRef.current;
    if (current !== state) return;
    if (current === "recording" || current === "canceling") void stop();
    else if (current === "idle" || current === "canceled") start();
  }
  const canRetryAudio = Boolean(
    onRetryTranscription && hasCapturedAudio.current && lastFailureStage.current === "stop" && (error === "transcription-failed" || error === "no-speech")
  );
  const retryHandler = lastFailureStage.current === "confirm" && lastConfirmText.current.trim() ? () => {
    void confirm(lastConfirmText.current);
  } : start;
  const displayedElapsedMs = typeof progress?.elapsedMs === "number" && Number.isFinite(progress.elapsedMs) ? progress.elapsedMs : elapsedMs;
  const liveSeconds = toFiniteSeconds(displayedElapsedMs) ?? 0;
  const maxSeconds = toFiniteSeconds(maxDurationMs);
  const ratio = computeProgressRatio(progress);
  const progressMeta = formatProgressMeta(progress, ratio);
  const recordingWarning = computeProgressWarning(progress, displayedElapsedMs, maxDurationMs);
  const livePreview = formatLivePreview(progress);
  const showRecorderAlert = state === "error" && Boolean(error);
  const recorderAlertText = showRecorderAlert && error ? resolveErrorMessage(error) : "";
  const liveStatusText = reviewing ? state === "submitting" ? transcribing ? progressMeta ? `Transcribing\u2026 ${progressMeta}` : "Transcribing\u2026" : "Submitting\u2026" : "" : state === "canceling" ? "Release to cancel." : recording ? locked ? "Recording locked." : "Recording\u2026" : hint;
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref: container,
      className: "ods-mobile-voice",
      "data-state": state,
      "data-locked": locked ? "true" : void 0,
      "aria-busy": state === "submitting" || void 0,
      onCompositionStart: ime.onCompositionStart,
      onCompositionEnd: ime.onCompositionEnd,
      onKeyDown: (event) => {
        if (ime.isComposingKeyDown(event, ["Escape"])) return;
        if (event.key !== "Escape" || stateRef.current === "idle" || stateRef.current === "canceled") return;
        event.preventDefault();
        cancel();
      },
      children: [
        /* @__PURE__ */ jsx("div", { className: showRecorderAlert ? "ods-mobile-live" : "ods-sr-only", "aria-live": "assertive", "aria-atomic": "true", children: showRecorderAlert && /* @__PURE__ */ jsx("p", { role: "alert", children: recorderAlertText }) }),
        reviewing ? /* @__PURE__ */ jsx(
          ConfirmationPanelBody,
          {
            ...result,
            error,
            submitting: state === "submitting",
            transcribing: state === "submitting" && transcribing,
            progress,
            resetKey: sessionKey,
            externalLiveRegions: true,
            onRetry: canRetryAudio ? void 0 : retryHandler,
            onRetryTranscription: canRetryAudio ? () => {
              void retryTranscription();
            } : void 0,
            onReRecord: start,
            onTypeInstead: () => {
              setError(void 0);
              transition("review");
            },
            onCancel: cancel,
            onConfirm: confirm
          }
        ) : /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              ref: button,
              ...captureMode === "hold" ? press.handlers : void 0,
              className: "ods-mobile-hold",
              onPointerDown: captureMode === "hold" ? ((event) => {
                if (!recording) press.handlers.onPointerDown(event);
              }) : void 0,
              onContextMenu: (event) => event.preventDefault(),
              onKeyDown: (event) => {
                if (event.key === " " || event.key === "Enter") {
                  event.preventDefault();
                  if (!event.repeat) toggle();
                }
              },
              onClick: (event) => {
                if (captureMode === "toggle" || !event.detail || recording && !held.current) toggle();
              },
              children: recording ? "Stop recording" : captureMode === "toggle" ? "Start recording" : "Hold to record"
            }
          ),
          recording && /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsxs("time", { className: "ods-mobile-voice-timer", dateTime: `PT${liveSeconds}S`, children: [
              formatSeconds(liveSeconds),
              maxSeconds != null ? ` / ${formatSeconds(maxSeconds)}` : ""
            ] }),
            typeof progress?.audioLevel === "number" && Number.isFinite(progress.audioLevel) && /* @__PURE__ */ jsx(
              "meter",
              {
                className: "ods-mobile-voice-level",
                min: 0,
                max: 1,
                value: Math.min(1, Math.max(0, progress.audioLevel)),
                "aria-label": "Audio level"
              }
            ),
            allowLock && captureMode === "hold" && !locked && /* @__PURE__ */ jsx("button", { type: "button", onClick: lockRecording, children: "Lock" }),
            /* @__PURE__ */ jsx("button", { type: "button", onClick: interrupt, children: "Cancel" }),
            /* @__PURE__ */ jsx("button", { type: "button", onClick: () => {
              void stop();
            }, children: "Done" }),
            recordingWarning && /* @__PURE__ */ jsx("small", { children: recordingWarning }),
            livePreview && /* @__PURE__ */ jsx("p", { className: "ods-mobile-voice-preview", children: livePreview })
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: liveStatusText ? "ods-mobile-live" : "ods-sr-only", "aria-live": "polite", "aria-atomic": "true", children: liveStatusText && /* @__PURE__ */ jsx("span", { role: "status", children: liveStatusText }) })
      ]
    }
  );
}

export {
  MobileVoiceConfirmationPanel,
  MobileVoiceRecorder
};
