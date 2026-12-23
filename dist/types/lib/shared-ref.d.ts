import * as React from "react";
/** Gives a node to a component's own callback and to the ref its caller passed. */
export declare function useSharedRef<T>(own: (node: T | null) => void, forwarded: React.Ref<T> | undefined): (node: T | null) => (() => void) | undefined;
