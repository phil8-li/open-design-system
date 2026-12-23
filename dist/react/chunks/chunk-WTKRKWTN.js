"use client";
import {
  useMobileViewport
} from "./chunk-VIMKGHWB.js";

// src/components/mobile/text-field.tsx
import * as React2 from "react";

// src/components/mobile/ime.ts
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

// src/components/mobile/text-field.tsx
import { jsx, jsxs } from "react/jsx-runtime";
function MobileTextField({
  id,
  label,
  hideLabel,
  value,
  defaultValue = "",
  multiline,
  rows,
  clearable,
  clearLabel = "Clear",
  hint,
  error,
  status,
  onValueChange,
  onSubmit,
  inputRef,
  ...props
}) {
  const generated = React2.useId();
  const fieldId = id ?? generated;
  const local = React2.useRef(null);
  const ref = inputRef ?? local;
  const ime = useImeGuard();
  const [draft, setDraft] = React2.useState(defaultValue);
  const { keyboardInset } = useMobileViewport();
  function keepVisible() {
    const el = ref.current;
    if (!el || keyboardInset <= 0) return;
    try {
      el.scrollIntoView({ block: "center", behavior: "instant" });
    } catch {
      el.scrollIntoView?.();
    }
  }
  React2.useEffect(() => {
    if (keyboardInset > 0 && ref.current && document.activeElement === ref.current) keepVisible();
  }, [keyboardInset]);
  function change(next) {
    if (value === void 0) setDraft(next);
    onValueChange?.(next);
  }
  const describedBy = [hint && `${fieldId}-hint`, error && `${fieldId}-error`, status && `${fieldId}-status`].filter(Boolean).join(" ");
  const field = {
    ...props,
    id: fieldId,
    value: value ?? draft,
    "aria-invalid": error ? true : void 0,
    "aria-describedby": describedBy || void 0,
    onFocus() {
      keepVisible();
    },
    onChange(event) {
      change(event.currentTarget.value);
    },
    onCompositionStart: ime.onCompositionStart,
    onCompositionEnd: ime.onCompositionEnd,
    onKeyDown(event) {
      if (ime.isComposingKeyDown(event, ["Enter"])) return;
      if (event.key !== "Enter" || !onSubmit || props.readOnly || event.repeat) return;
      if (multiline && !event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      onSubmit(event.currentTarget.value);
    }
  };
  const attach = React2.useCallback((el) => {
    ref.current = el;
  }, [ref]);
  return /* @__PURE__ */ jsxs("div", { className: "ods-mobile-field", children: [
    /* @__PURE__ */ jsx("label", { htmlFor: fieldId, className: hideLabel ? "ods-sr-only" : void 0, children: label }),
    /* @__PURE__ */ jsxs("div", { children: [
      multiline ? /* @__PURE__ */ jsx("textarea", { ...field, rows, ref: attach }) : /* @__PURE__ */ jsx("input", { ...field, ref: attach }),
      clearable && !props.disabled && !props.readOnly && field.value && /* @__PURE__ */ jsx("button", { type: "button", onClick: () => {
        change("");
        ref.current?.focus({ preventScroll: true });
      }, children: clearLabel })
    ] }),
    hint && /* @__PURE__ */ jsx("small", { id: `${fieldId}-hint`, children: hint }),
    /* @__PURE__ */ jsx("div", { className: error ? void 0 : "ods-sr-only", "aria-live": "assertive", "aria-atomic": "true", children: error && /* @__PURE__ */ jsx("div", { role: "alert", id: `${fieldId}-error`, children: error }) }),
    /* @__PURE__ */ jsx("div", { className: status ? void 0 : "ods-sr-only", "aria-live": "polite", "aria-atomic": "true", children: status && /* @__PURE__ */ jsx("div", { role: "status", id: `${fieldId}-status`, children: status }) })
  ] });
}

export {
  useImeGuard,
  MobileTextField
};
