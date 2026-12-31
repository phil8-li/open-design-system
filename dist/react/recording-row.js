"use client";
"use client";

// src/components/ui/recording-row.tsx
import * as React2 from "react";
import { ArrowUp } from "@phil8-li/open-icon-library/react";
import { ICON_STROKE } from "@phil8-li/open-design-system/tokens";

// src/lib/ime.ts
import * as React from "react";
function useImeGuard() {
  const composing = React.useRef(false);
  const justEnded = React.useRef(false);
  const timer = React.useRef(null);
  const clearTimer = React.useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);
  React.useLayoutEffect(() => clearTimer, [clearTimer]);
  const onCompositionStart = React.useCallback(() => {
    clearTimer();
    composing.current = true;
    justEnded.current = false;
  }, [clearTimer]);
  const onCompositionEnd = React.useCallback(() => {
    composing.current = false;
    justEnded.current = true;
    clearTimer();
    if (typeof window !== "undefined") {
      timer.current = window.setTimeout(() => {
        timer.current = null;
        justEnded.current = false;
      }, 16);
    }
  }, [clearTimer]);
  const isComposingKeyDown = React.useCallback(
    (event, guardedKeys) => {
      const nativeComposing = Boolean(event.nativeEvent?.isComposing) || event.keyCode === 229 || event.key === "Process";
      if (composing.current || nativeComposing) {
        if (justEnded.current) {
          justEnded.current = false;
          clearTimer();
        }
        return true;
      }
      if (justEnded.current) {
        justEnded.current = false;
        clearTimer();
        if (guardedKeys.includes(event.key)) return true;
      }
      return false;
    },
    [clearTimer]
  );
  return { onCompositionStart, onCompositionEnd, isComposingKeyDown };
}

// src/lib/pattern-tokens.ts
var recordingTokens = {
  "rowMin": 44,
  "cardPadding": 6,
  "textInset": 14,
  "target": 44,
  "circle": 36,
  "discardIcon": 24,
  "discardStroke": 1.5,
  "stopSize": 12,
  "stopRadius": 3,
  "barWidth": 3,
  "barStep": 6,
  "barMax": 17,
  "waveInset": 16,
  "silenceOpacity": 0.65,
  "enterMs": 150,
  "levelHz": 20
};

// src/lib/waveform.ts
function waveformBar(sample) {
  const level = Math.max(0, Math.min(1, sample || 0));
  return {
    height: recordingTokens.barWidth + (recordingTokens.barMax - recordingTokens.barWidth) * level,
    opacity: level ? 1 : recordingTokens.silenceOpacity
  };
}
function waveformGeometry(width) {
  const span = Math.max(0, width - recordingTokens.barWidth);
  const gaps = Math.round(span / recordingTokens.barStep);
  return { count: gaps + 1, step: gaps ? span / gaps : recordingTokens.barStep };
}
var RecordingSession = class {
  pending;
  async finish(read, commit, fail) {
    if (this.pending !== void 0) return;
    const request = this.pending = new AbortController();
    let text;
    try {
      text = await read(request.signal);
    } catch {
      this.pending = null;
      if (!request.signal.aborted) fail();
      return;
    }
    this.pending = null;
    if (!request.signal.aborted) commit(text);
  }
  cancel() {
    this.pending?.abort();
    this.pending = null;
  }
};

// src/components/ui/recording-row.tsx
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var labels = {
  discard: "Discard recording",
  stop: "Stop recording",
  send: "Send message",
  stopStreaming: "Stop response",
  retry: "Try again",
  dismiss: "Dismiss",
  started: "Recording started.",
  stopped: "Recording stopped.",
  discarded: "Recording discarded.",
  error: "Recording was interrupted."
};
function RecordingText({ value, partial, ...props }) {
  return /* @__PURE__ */ jsxs("div", { className: "ods-recording-text", children: [
    /* @__PURE__ */ jsx("textarea", { rows: 1, ...props, value, readOnly: !!partial || props.readOnly }),
    /* @__PURE__ */ jsxs("div", { "aria-hidden": "true", children: [
      value,
      /* @__PURE__ */ jsx("span", { children: partial }),
      "\u200B"
    ] })
  ] });
}
function Control({ label, onClick, disabled, kind, sendIcon }) {
  return /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      className: "ods-recording-control",
      "data-kind": kind,
      title: label,
      "aria-label": label,
      disabled,
      onClick,
      children: /* @__PURE__ */ jsx("span", { "aria-hidden": "true", children: kind === "stop" ? /* @__PURE__ */ jsx("i", {}) : kind === "send" ? sendIcon ?? /* @__PURE__ */ jsx(ArrowUp, { strokeWidth: ICON_STROKE }) : /* @__PURE__ */ jsx("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: recordingTokens.discardStroke, strokeLinecap: "round", children: /* @__PURE__ */ jsx("path", { d: "M6 6l12 12M18 6 6 18" }) }) })
    }
  );
}
function RecordingStopButton({ label = labels.stopStreaming, ...props }) {
  return /* @__PURE__ */ jsx(Control, { kind: "stop", label, ...props });
}
function Wave({ recording, subscribe }) {
  const ref = React2.useRef(null);
  const receive = React2.useRef(() => {
  });
  React2.useLayoutEffect(() => {
    const strip = ref.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let cursor = Number(strip.style.getPropertyValue("--cursor")), step = 0;
    let bars = Array.from(strip.children);
    let slide;
    function paint(bar, sample) {
      const { height, opacity } = waveformBar(sample);
      bar.style.setProperty("--level", String((height - recordingTokens.barWidth) / (recordingTokens.barMax - recordingTokens.barWidth)));
      bar.style.opacity = String(opacity);
    }
    const still = [0, 0.3, 0.6, 1, 0.4, 0.2];
    function reset() {
      slide?.cancel();
      bars.forEach((bar, i) => paint(bar, recording && motion.matches ? still[i % still.length] : 0));
    }
    function resize(width) {
      if (width < recordingTokens.barWidth && bars.length) return;
      const geometry = waveformGeometry(width);
      if (step === geometry.step && bars.length === geometry.count) return;
      step = geometry.step;
      if (bars.length === geometry.count) {
        strip.style.setProperty("--step", `${step}px`);
        return;
      }
      const kept = bars.slice(cursor).concat(bars.slice(0, cursor)).slice(-geometry.count);
      cursor = 0;
      strip.style.cssText = `--count:${geometry.count};--step:${step}px;--cursor:0`;
      bars = Array.from({ length: geometry.count }, (_, i) => {
        const previous = kept[i + kept.length - geometry.count];
        const bar = previous ?? document.createElement("i");
        bar.style.setProperty("--slot", String(i));
        if (!previous) {
          bar.appendChild(document.createElement("b"));
          paint(bar, 0);
        }
        return bar;
      });
      strip.replaceChildren(...bars);
      if (motion.matches) reset();
    }
    const observer = new ResizeObserver(([entry]) => resize(entry.contentRect.width));
    resize(strip.offsetWidth);
    reset();
    observer.observe(strip);
    motion.addEventListener("change", reset);
    receive.current = (sample) => {
      if (motion.matches) return;
      paint(bars[cursor], sample);
      cursor = (cursor + 1) % bars.length;
      strip.style.setProperty("--cursor", String(cursor));
      slide?.cancel();
      slide = strip.animate([{ transform: `translateX(${step}px)` }, { transform: "none" }], 1e3 / recordingTokens.levelHz);
    };
    return () => {
      motion.removeEventListener("change", reset);
      observer.disconnect();
      slide?.cancel();
    };
  }, [recording]);
  React2.useLayoutEffect(() => {
    if (!recording || !subscribe) return;
    let active = true;
    const off = subscribe((level) => {
      if (active) receive.current(level);
    });
    return () => {
      active = false;
      off();
    };
  }, [recording, subscribe]);
  return /* @__PURE__ */ jsx("div", { className: "ods-recording-wave", "aria-hidden": "true", dir: "ltr", children: /* @__PURE__ */ jsx("div", { ref }) });
}
function RecordingRow(props) {
  const { state, mode = "chat", fieldRef, onFinish, onStop, onSend, onStopStreaming } = props;
  const words = { ...labels, ...props.labels };
  const [phase, setPhase] = React2.useState(state);
  const [notice, announce] = React2.useState("");
  const session = React2.useRef(new RecordingSession());
  const draft = React2.useRef({ value: "", start: 0, end: 0, direction: "none" });
  const { onCompositionStart, onCompositionEnd, isComposingKeyDown } = useImeGuard();
  const active = phase !== "idle" && phase !== "streaming";
  const error = phase === "error";
  const message = props.error || words.error;
  React2.useLayoutEffect(() => {
    if (state !== "finishing") {
      session.current.cancel();
      session.current = new RecordingSession();
    }
    setPhase(state);
  }, [state]);
  React2.useLayoutEffect(() => () => session.current.cancel(), []);
  React2.useLayoutEffect(() => {
    const field = fieldRef?.current;
    if (active && field) {
      draft.current = { value: field.value, start: field.selectionStart, end: field.selectionEnd, direction: field.selectionDirection };
    }
  }, [active, fieldRef]);
  React2.useEffect(() => {
    if (phase === "recording") announce(words.started);
    if (phase === "finishing") announce(words.stopped);
    if (error) announce(message);
  }, [phase, message, words.started, words.stopped, error]);
  function leave() {
    session.current.cancel();
    setPhase("idle");
    fieldRef?.current?.focus({ preventScroll: true });
  }
  function discard() {
    leave();
    announce(words.discarded);
    const { value, start, end, direction } = draft.current;
    props.onDiscard(value);
    queueMicrotask(() => fieldRef?.current?.setSelectionRange(start, end, direction));
  }
  function escape(event) {
    if (event.key === "Escape" && !event.defaultPrevented && !isComposingKeyDown(event, ["Escape"])) {
      event.preventDefault();
      discard();
    }
  }
  React2.useLayoutEffect(() => {
    const field = fieldRef?.current;
    if (!active || !field) return;
    const key = (event) => {
      if (!event.isComposing) escape(event);
    };
    field.addEventListener("keydown", key);
    field.addEventListener("compositionstart", onCompositionStart);
    field.addEventListener("compositionend", onCompositionEnd);
    return () => {
      field.removeEventListener("keydown", key);
      field.removeEventListener("compositionstart", onCompositionStart);
      field.removeEventListener("compositionend", onCompositionEnd);
    };
  });
  function finish(commit) {
    setPhase("finishing");
    fieldRef?.current?.focus({ preventScroll: true });
    void session.current.finish(onFinish, (text) => {
      setPhase("idle");
      commit(text);
    }, () => setPhase("error"));
  }
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx("span", { className: "ods-recording-notice", role: "status", "aria-live": "polite", children: notice }),
    phase !== "idle" && /* @__PURE__ */ jsx(
      "div",
      {
        className: "ods-recording-row",
        "data-state": phase,
        "data-mode": mode,
        onKeyDown: active ? escape : void 0,
        onCompositionStart,
        onCompositionEnd,
        children: !active ? /* @__PURE__ */ jsx(
          RecordingStopButton,
          {
            label: words.stopStreaming,
            disabled: !onStopStreaming,
            onClick: () => {
              setPhase("idle");
              onStopStreaming?.();
            }
          }
        ) : /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx(Control, { kind: "discard", label: words.discard, onClick: discard }),
          error ? /* @__PURE__ */ jsxs("div", { className: "ods-recording-error", children: [
            /* @__PURE__ */ jsx("span", { dir: "auto", children: message }),
            /* @__PURE__ */ jsx("button", { type: "button", onClick: () => {
              session.current = new RecordingSession();
              setPhase(state === "recording" ? state : "starting");
              fieldRef?.current?.focus({ preventScroll: true });
              props.onRetry();
            }, children: words.retry }),
            /* @__PURE__ */ jsx("button", { type: "button", onClick: () => {
              leave();
              props.onDismiss();
            }, children: words.dismiss })
          ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx(Wave, { recording: phase === "recording", subscribe: props.subscribe }),
            /* @__PURE__ */ jsx(RecordingStopButton, { label: words.stop, disabled: phase !== "recording", onClick: () => finish(onStop) })
          ] }),
          mode === "chat" && /* @__PURE__ */ jsx(
            Control,
            {
              kind: "send",
              sendIcon: props.sendIcon,
              label: words.send,
              disabled: !onSend || phase !== "recording",
              onClick: () => onSend && finish(onSend)
            }
          )
        ] })
      }
    )
  ] });
}
export {
  RecordingRow,
  RecordingSession,
  RecordingStopButton,
  RecordingText,
  waveformBar,
  waveformGeometry
};
