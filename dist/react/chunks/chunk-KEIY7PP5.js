"use client";

// src/lib/shared-ref.ts
import * as React from "react";
function useSharedRef(own, forwarded) {
  return React.useCallback(
    (node) => {
      own(node);
      if (typeof forwarded === "function") {
        const cleanup = forwarded(node);
        if (cleanup) return () => {
          own(null);
          cleanup();
        };
      } else if (forwarded) forwarded.current = node;
    },
    [own, forwarded]
  );
}

export {
  useSharedRef
};
