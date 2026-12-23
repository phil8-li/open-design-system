"use client";
import {
  useMobileViewport
} from "./chunk-VIMKGHWB.js";
import {
  useImeGuard
} from "./chunk-42VIIGBL.js";

// src/components/mobile/text-field.tsx
import * as React from "react";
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
  const generated = React.useId();
  const fieldId = id ?? generated;
  const local = React.useRef(null);
  const ref = inputRef ?? local;
  const ime = useImeGuard();
  const [draft, setDraft] = React.useState(defaultValue);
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
  React.useEffect(() => {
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
  const attach = React.useCallback((el) => {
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
  MobileTextField
};
