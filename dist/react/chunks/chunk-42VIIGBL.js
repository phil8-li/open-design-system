"use client";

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

export {
  useImeGuard
};
