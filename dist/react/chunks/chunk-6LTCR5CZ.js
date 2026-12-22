"use client";
import {
  useLongPress
} from "./chunk-53FOPQWU.js";
import {
  MobileTextField
} from "./chunk-LSEJKUBS.js";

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
function MobileVoiceConfirmationPanel({
  transcript = "",
  durationMs,
  error,
  submitting,
  onTranscriptChange,
  onConfirm,
  onReRecord,
  onCancel,
  onRetry,
  onTypeInstead
}) {
  const [draft, setDraft] = React.useState(transcript);
  const [typing, setTyping] = React.useState(false);
  const [prev, setPrev] = React.useState([transcript, error]);
  if (prev[0] !== transcript || prev[1] !== error) {
    setPrev([transcript, error]);
    if (prev[0] !== transcript) setDraft(transcript);
    if (prev[1] !== error) setTyping(false);
  }
  const input = React.useRef(null);
  const retry = React.useRef(null);
  const cancel = React.useRef(null);
  const problem = !typing && error;
  const seconds = Math.max(0, Math.floor((durationMs ?? 0) / 1e3));
  React.useLayoutEffect(() => {
    const target = submitting ? cancel : problem ? retry : input;
    target.current?.focus();
  }, [problem, submitting]);
  return /* @__PURE__ */ jsxs("div", { className: "ods-mobile-voice", "aria-busy": submitting, children: [
    problem ? /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("p", { role: "alert", children: Object.hasOwn(messages, problem) ? messages[problem] : messages["transcription-failed"] }),
      /* @__PURE__ */ jsx("button", { type: "button", disabled: submitting, ref: retry, onClick: onRetry ?? onReRecord, children: "Retry" }),
      /* @__PURE__ */ jsx("button", { type: "button", disabled: submitting, onClick: () => {
        setTyping(true);
        onTypeInstead?.();
      }, children: "Type instead" })
    ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      durationMs != null && /* @__PURE__ */ jsxs("time", { dateTime: `PT${seconds}S`, children: [
        Math.floor(seconds / 60),
        ":",
        String(seconds % 60).padStart(2, "0")
      ] }),
      /* @__PURE__ */ jsx(
        MobileTextField,
        {
          multiline: true,
          label: "Transcript",
          inputRef: input,
          value: draft,
          disabled: submitting,
          onValueChange: (next) => {
            setDraft(next);
            onTranscriptChange?.(next);
          },
          onSubmit: (text) => {
            if (text.trim()) onConfirm(text);
          }
        }
      ),
      /* @__PURE__ */ jsx("button", { type: "button", disabled: submitting, onClick: onReRecord, children: "Re-record" })
    ] }),
    /* @__PURE__ */ jsx("button", { type: "button", ref: cancel, onClick: onCancel, children: "Cancel" }),
    !problem && /* @__PURE__ */ jsx("button", { type: "button", disabled: submitting || !draft.trim(), onClick: () => onConfirm(draft), children: "Confirm" }),
    submitting && /* @__PURE__ */ jsx("span", { role: "status", children: "Submitting\u2026" })
  ] });
}
function MobileVoiceRecorder({
  holdDelayMs,
  cancelDistancePx = 64,
  onShortPress,
  onStart,
  onStop,
  onCancel,
  onConfirm,
  onStateChange
}) {
  const [state, setState] = React.useState("idle");
  const [result, setResult] = React.useState({ transcript: "" });
  const [error, setError] = React.useState();
  const [hint, setHint] = React.useState("");
  const sliding = React.useRef(false);
  const held = React.useRef(false);
  const container = React.useRef(null);
  const button = React.useRef(null);
  const session = React.useRef(null);
  const startTime = React.useRef(0);
  const started = React.useRef(void 0);
  const pendingAction = React.useRef(null);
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
  function fail(reason, signal) {
    if (signal.aborted) return;
    press.reset();
    session.current?.abort();
    pendingAction.current = null;
    const code = reason instanceof Error ? reason.name === "NotAllowedError" ? "permission-denied" : reason.message : reason;
    setError(typeof code === "string" && Object.hasOwn(messages, code) ? code : "transcription-failed");
    setState("error");
  }
  function start() {
    held.current = false;
    pendingAction.current = null;
    session.current?.abort();
    session.current = new AbortController();
    const { signal } = session.current;
    sliding.current = false;
    startTime.current = performance.now();
    setResult({ transcript: "" });
    setHint("");
    setError(void 0);
    setState("recording");
    try {
      started.current = Promise.resolve(onStart?.(signal)).catch((reason) => fail(reason, signal));
    } catch (reason) {
      fail(reason, signal);
    }
  }
  function cancel() {
    press.reset();
    held.current = false;
    pendingAction.current = null;
    session.current?.abort();
    setResult({ transcript: "" });
    setError(void 0);
    setState("canceled");
    setHint("Recording canceled.");
    callbacks.current.onCancel?.();
  }
  async function stop() {
    const signal = session.current?.signal;
    if (!signal || signal.aborted) return;
    press.reset();
    held.current = false;
    pendingAction.current = "stop";
    const durationMs = performance.now() - startTime.current;
    setState("submitting");
    try {
      await started.current;
      if (signal.aborted) return;
      if (!onStop) return fail("unavailable", signal);
      const next = await onStop(signal);
      if (signal.aborted) return;
      pendingAction.current = null;
      if (!next.transcript.trim()) return fail("no-speech", signal);
      setResult({ ...next, durationMs: next.durationMs ?? durationMs });
      setState("review");
    } catch (reason) {
      fail(reason, signal);
    }
  }
  async function confirm(text) {
    session.current?.abort();
    session.current = new AbortController();
    const { signal } = session.current;
    pendingAction.current = "confirm";
    setResult((previous) => ({ ...previous, transcript: text }));
    setState("submitting");
    try {
      const result2 = onConfirm?.(text, signal);
      if (result2 && typeof result2.then === "function") await result2;
      if (signal.aborted) return;
      pendingAction.current = "confirmed";
      setResult({ transcript: "" });
      setError(void 0);
      setHint("Confirmed.");
      setState("idle");
    } catch (reason) {
      fail(reason, signal);
    }
  }
  const press = useLongPress({
    disabled: reviewing,
    holdDelayMs,
    onCancel: cancel,
    onLongPress() {
      start();
      held.current = true;
    },
    onArm() {
      setState("arming");
      setHint("");
    },
    onMove(dx, dy) {
      sliding.current = dx <= -cancelDistancePx || dy <= -cancelDistancePx;
      setState(sliding.current ? "canceling" : "recording");
    },
    onRelease() {
      if (sliding.current) cancel();
      else void stop();
    },
    onShortPress() {
      setState("idle");
      setHint("Hold to record.");
      onShortPress?.();
    }
  });
  const interrupt = React.useCallback(cancel, [press.reset]);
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
    const watchWindow = recording && !held.current || state === "submitting" && pendingAction.current === "stop";
    if (watchWindow) {
      window.addEventListener("blur", interrupt);
      window.addEventListener("orientationchange", interrupt);
    }
    return () => {
      observer?.disconnect();
      window.removeEventListener("blur", interrupt);
      window.removeEventListener("orientationchange", interrupt);
    };
  }, [state, recording, interrupt]);
  React.useLayoutEffect(() => {
    if (state === "canceled" || state === "recording" || state === "idle" && hint) button.current?.focus({ preventScroll: true });
  }, [state, hint]);
  function toggle() {
    if (recording) void stop();
    else if (state !== "arming") start();
  }
  return /* @__PURE__ */ jsx("div", { ref: container, className: "ods-mobile-voice", "data-state": state, onKeyDown: (event) => {
    if (event.key !== "Escape" || event.nativeEvent.isComposing || state === "idle" || state === "canceled") return;
    event.preventDefault();
    cancel();
  }, children: reviewing ? /* @__PURE__ */ jsx(
    MobileVoiceConfirmationPanel,
    {
      ...result,
      error,
      submitting: state === "submitting",
      onRetry: start,
      onReRecord: start,
      onTypeInstead: () => {
        setError(void 0);
        setState("review");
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
        ...press.handlers,
        className: "ods-mobile-hold",
        onPointerDown: (event) => {
          if (!recording) press.handlers.onPointerDown(event);
        },
        onContextMenu: (event) => event.preventDefault(),
        onKeyDown: (event) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            if (!event.repeat) toggle();
          }
        },
        onClick: (event) => {
          if (!event.detail || recording && !held.current) toggle();
        },
        children: recording ? "Stop recording" : "Hold to record"
      }
    ),
    recording && /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("button", { type: "button", onClick: interrupt, children: "Cancel" }),
      /* @__PURE__ */ jsx("button", { type: "button", onClick: stop, children: "Done" })
    ] }),
    /* @__PURE__ */ jsx("span", { role: "status", children: state === "canceling" ? "Release to cancel." : recording ? "Recording\u2026" : hint })
  ] }) });
}

export {
  MobileVoiceConfirmationPanel,
  MobileVoiceRecorder
};
