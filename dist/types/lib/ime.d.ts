import * as React from "react";
/**
 * Guards Enter / Escape shortcuts against active IME composition and Safari/WebKit's
 * compositionend-before-keydown ordering (where keydown fires right after compositionend
 * with isComposing === false).
 */
export declare function useImeGuard(): {
    onCompositionStart: () => void;
    onCompositionEnd: () => void;
    isComposingKeyDown: (event: React.KeyboardEvent, guardedKeys: readonly string[]) => boolean;
};
